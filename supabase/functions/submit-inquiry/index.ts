
import { createClient } from "npm:@supabase/supabase-js@2.56.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    let body: Record<string, unknown>;

    try {
      body = await req.json();
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json({ error: "Invalid request body." }, 400);
      }
    } catch {
      return json({ error: "Invalid JSON." }, 400);
    }

    const name = String(body.name ?? "").trim();
    const country = String(body.country ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const products = String(body.products ?? "").trim();
    const project_details = String(body.project_details ?? "").trim();

    if (!name || !country || !email || !products) {
      return json({ error: "Please complete all required fields." }, 400);
    }

    if (
      name.length > 120 ||
      country.length > 100 ||
      email.length > 254 ||
      products.length > 500 ||
      project_details.length > 4000
    ) {
      return json({ error: "One or more fields are too long." }, 400);
    }

    if (
      !/^[^\s@%_\\]+@[^\s@%_\\]+\.[^\s@%_\\]+$/.test(email)
    ) {
      return json({ error: "Please enter a valid email address." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !serviceKey) {
      return json({ error: "Server configuration is incomplete." }, 500);
    }

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // 1. Find existing customer by email
    const { data: existing, error: lookupError } = await admin
      .from("customers")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    if (lookupError) throw lookupError;

    let customerId = existing?.id;

    // 2. Create customer only if email does not exist
    if (!customerId) {
      const { data, error } = await admin
        .from("customers")
        .insert({
          name,
          country,
          email,
        })
        .select("id")
        .single();

      if (error) {
        // Another request may have created the same email simultaneously.
        if (error.code === "23505") {
          const { data: duplicate, error: retryError } = await admin
            .from("customers")
            .select("id")
            .ilike("email", email)
            .maybeSingle();

          if (retryError || !duplicate) {
            throw retryError ?? error;
          }

          customerId = duplicate.id;
        } else {
          throw error;
        }
      } else {
        customerId = data.id;
      }
    }

    // 3. Always create a new inquiry
    const { data: inquiry, error: inquiryError } = await admin
      .from("customer_inquiries")
      .insert({
        customer_id: customerId,
        products,
        project_details: project_details || null,
        status: "new",
        source: "website",
      })
      .select("id")
      .single();

    if (inquiryError) throw inquiryError;

    return json({
      success: true,
      inquiry_id: inquiry.id,
    });
  } catch (error) {
    console.error("submit-inquiry failed", error);

    return json({
      error: "Unable to submit inquiry right now.",
    }, 500);
  }
});
