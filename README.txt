# ZEVORA Products Redesign Package

This package replaces the public product catalogue and product detail implementation.

## Files
- `products.html` — product catalogue, search, category filter.
- `product.html` — detail page loaded by `product.html?id=<UUID>`.
- `assets/css/site.css` — complete replacement stylesheet.
- `assets/js/site.js` — Supabase client, published-product query, catalogue rendering, image gallery, inquiry preselection, mobile navigation, and existing inquiry form submission.

## Install
1. Back up the current four files.
2. Replace the repository files with the matching files in this package:
   - `products.html`
   - `product.html`
   - `assets/css/site.css`
   - `assets/js/site.js`
3. Keep the existing `index.html`, `about.html`, and other site pages.
4. Commit and push to GitHub Pages.
5. Test:
   - `https://zevoracn.github.io/zevora-cnsourcing/products.html`
   - `https://zevoracn.github.io/zevora-cnsourcing/product.html?id=073c7bbd-381f-4bd8-ae53-6cc061f559d2`

## Supabase data fields used
The implementation uses the existing `public.products` columns:
`id, name, category, description, specifications, materials, available_options, images, is_published, created_at`.

Only records with `is_published = true` are shown. The public SELECT policy must allow `anon` to read published rows. The current project policy was checked and is:
`is_published = true` for `anon, authenticated`.

## Important
- No price, rating, reviews, cart, stock, checkout, or order placement UI is included.
- The green Materials / Specifications / Available Options panel on the right side of the detail page is fixed at 300px high; overflowing content scrolls vertically inside the panel. This remains 300px on mobile.
- The detail page is an informational product page. Its CTA stores the product name in `sessionStorage` and links to `index.html#contact`.
- `site.js` preserves the existing `submit-inquiry` Edge Function workflow and form ID `inquiry-form`, plus the `products` field prefill.
- Do not replace the Supabase publishable key with a service-role or secret key.
- If newly published products still do not appear, check that the admin saved `is_published = true`, that the row has a valid category/name, and inspect the browser console/network response for the exact REST error.
