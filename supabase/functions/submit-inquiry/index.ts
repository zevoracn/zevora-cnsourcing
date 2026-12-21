import { createClient } from "npm:@supabase/supabase-js@2.56.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const country = String(body.country ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const products = String(body.products ?? "").trim();
    const project_details = String(body.project_details ?? "").trim();

    if (!name || !country || !email || !products) return json({ error: "Please complete all required fields." }, 400);
    if (name.length > 120 || country.length > 100 || email.length > 254 || products.length > 500 || project_details.length > 4000) {
      return json({ error: "One or more fields are too long." }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Server configuration is incomplete." }, 500);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: existing, error: lookupError } = await admin
      .from("customers").select("id").ilike("email", email).maybeSingle();
    if (lookupError) throw lookupError;

    let customerId = existing?.id;
    if (customerId) {
      const { error } = await admin.from("customers").update({ name, country, updated_at: new Date().toISOString() }).eq("id", customerId);
      if (error) throw error;
    } else {
      const { data, error } = await admin.from("customers")
        .insert({ name, country, email }).select("id").single();
      if (error) throw error;
      customerId = data.id;
    }

    const { data: inquiry, error: inquiryError } = await admin.from("customer_inquiries")
      .insert({ customer_id: customerId, products, project_details: project_details || null, status: "new", source: "website" })
      .select("id").single();
    if (inquiryError) throw inquiryError;

    return json({ success: true, inquiry_id: inquiry.id });
  } catch (error) {
    console.error("submit-inquiry failed", error);
    return json({ error: "Unable to submit inquiry right now." }, 500);
  }
});
