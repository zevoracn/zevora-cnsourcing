-- ZEVORA business schema. Additive only: no DROP statements.
create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('admin','staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null,
  email text not null,
  company_name text,
  whatsapp text,
  wechat text,
  phone text,
  address text,
  website text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists customers_email_lower_uidx on public.customers (lower(email));

create table if not exists public.customer_inquiries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  products text not null,
  project_details text,
  status text not null default 'new' check (status in ('new','reviewing','quoted','won','lost')),
  source text not null default 'website',
  created_at timestamptz not null default now()
);
create index if not exists inquiries_customer_id_idx on public.customer_inquiries(customer_id);
create index if not exists inquiries_created_at_idx on public.customer_inquiries(created_at desc);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null,
  description text,
  specifications text,
  materials text,
  available_options text,
  images text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_published_idx on public.products(is_published, created_at desc);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text,
  contact_name text,
  email text,
  whatsapp text,
  wechat text,
  phone text,
  address text,
  website text,
  notes text,
  status text not null default 'potential' check (status in ('active','inactive','potential')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.supplier_products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  supplier_sku text,
  supplier_product_name text,
  unit_cost numeric(12,2),
  currency text not null default 'USD',
  moq integer,
  lead_time_days integer,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  quote_no text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  inquiry_id uuid references public.customer_inquiries(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected','expired')),
  currency text not null default 'USD',
  valid_until date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  description text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null default 0,
  supplier_cost numeric(12,2),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  quotation_id uuid references public.quotations(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','confirmed','production','inspection','shipped','completed','cancelled')),
  currency text not null default 'USD',
  total_amount numeric(12,2),
  expected_ship_date date,
  tracking_no text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS on every business table.
alter table public.user_profiles enable row level security;
alter table public.customers enable row level security;
alter table public.customer_inquiries enable row level security;
alter table public.products enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_products enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.orders enable row level security;

-- Internal staff access. Public visitors only receive published product rows.
drop policy if exists "staff read own profile" on public.user_profiles;
create policy "staff read own profile" on public.user_profiles for select to authenticated using (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['customers','customer_inquiries','suppliers','supplier_products','quotations','quotation_items','orders'] loop
    execute format('drop policy if exists %I on public.%I', t || '_staff_all', t);
    execute format('create policy %I on public.%I for all to authenticated using (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in (''admin'',''staff''))) with check (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in (''admin'',''staff'')))', t || '_staff_all', t);
  end loop;
end $$;

drop policy if exists "products public published read" on public.products;
create policy "products public published read" on public.products for select to anon, authenticated using (is_published = true);
drop policy if exists "products staff manage" on public.products;
create policy "products staff manage" on public.products for all to authenticated using (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in ('admin','staff'))) with check (exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in ('admin','staff')));

-- Grant Data API table access; RLS above still controls row visibility.
grant select on public.products to anon, authenticated;
grant select, insert, update, delete on public.user_profiles, public.customers, public.customer_inquiries,
  public.products, public.suppliers, public.supplier_products, public.quotations,
  public.quotation_items, public.orders to authenticated;

-- No anonymous INSERT policy exists for customer or inquiry tables.
-- Public inquiries are written only by the server-side Edge Function using its secret key.


-- Public product images. Public can read; only signed-in ZEVORA staff can upload/manage.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product images public read" on storage.objects;
create policy "product images public read" on storage.objects
for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "product images staff upload" on storage.objects;
create policy "product images staff upload" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in ('admin','staff'))
);

drop policy if exists "product images staff update" on storage.objects;
create policy "product images staff update" on storage.objects
for update to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in ('admin','staff'))
)
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in ('admin','staff'))
);

drop policy if exists "product images staff delete" on storage.objects;
create policy "product images staff delete" on storage.objects
for delete to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_profiles p where p.id = (select auth.uid()) and p.role in ('admin','staff'))
);
