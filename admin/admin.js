```javascript
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   1. SUPABASE CONFIGURATION
======================================== */

const URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";

// Public Publishable Key only.
// NEVER use the Service Role Key here.
const KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";

const sb = createClient(URL, KEY);
const $ = (selector) => document.querySelector(selector);


/* ========================================
   2. DATABASE MODULE CONFIGURATION
======================================== */

const tables = {
  customers: {
    title: "Customers",
    cols: [
      "name", "country", "email",
      "company_name", "whatsapp", "phone"
    ],
    fields: [
      ["name", "Name", "text", 1],
      ["country", "Country", "text", 1],
      ["email", "Email", "email", 1],
      ["company_name", "Company name", "text"],
      ["whatsapp", "WhatsApp", "text"],
      ["wechat", "WeChat", "text"],
      ["phone", "Phone", "text"],
      ["address", "Address", "textarea"],
      ["website", "Website", "url"],
      ["notes", "Notes", "textarea"]
    ]
  },

  customer_inquiries: {
    title: "Inquiries",
    cols: [
      "created_at",
      "customer_name",
      "customer_email",
      "products",
      "status",
      "source"
    ],
    fields: [
      ["customer_id", "Customer", "customer_select", 1],
      ["products", "Products", "text", 1],
      ["project_details", "Project details", "textarea"],
      ["status", "Status", "select", 1,
        ["new", "reviewing", "quoted", "won", "lost"]
      ],
      ["source", "Source", "text"]
    ]
  },

  products: {
    title: "Products",
    cols: [
      "name", "category", "is_published", "created_at"
    ],
    fields: [
      ["name", "Product name", "text", 1],
      ["slug", "Slug (optional)", "text"],
      [
        "category",
        "Category",
        "select",
        1,
        [
          "Bags & Backpacks",
          "Camping Gear",
          "Outdoor Furniture",
          "Outdoor Apparel & Accessories",
          "Outdoor Tools & Equipment",
          "Travel & Outdoor Lifestyle",
          "Other"
        ]
      ],
      ["description", "Description", "textarea"],
      ["specifications", "Specifications", "textarea"],
      ["materials", "Materials", "text"],
      ["available_options", "Available options", "textarea"],
      ["images", "Product Images", "textarea"],
      ["is_published", "Published", "checkbox"]
    ]
  },

  suppliers: {
    title: "Suppliers",
    cols: [
      "name", "country", "contact_name", "email", "status"
    ],
    fields: [
      ["name", "Supplier / factory", "text", 1],
      ["country", "Country", "text"],
      ["contact_name", "Contact name", "text"],
      ["email", "Email", "email"],
      ["phone", "Phone", "text"],
      ["whatsapp", "WhatsApp", "text"],
      ["wechat", "WeChat", "text"],
      ["address", "Address", "textarea"],
      ["website", "Website", "url"],
      ["notes", "Notes", "textarea"],
      ["status", "Status", "select", 0,
        ["active", "inactive", "potential"]
      ]
    ]
  },

  supplier_products: {
    title: "Supplier Products",
    cols: [
      "supplier_id",
      "product_id",
      "supplier_product_name",
      "unit_cost",
      "currency",
      "moq",
      "lead_time_days"
    ],
    fields: [
      ["supplier_id", "Supplier ID (UUID)", "text", 1],
      ["product_id", "Product ID (UUID)", "text"],
      ["supplier_sku", "Supplier SKU", "text"],
      ["supplier_product_name", "Supplier product name", "text", 1],
      ["unit_cost", "Supplier unit cost", "number"],
      ["currency", "Currency", "text"],
      ["moq", "MOQ", "number"],
      ["lead_time_days", "Lead time (days)", "number"],
      ["notes", "Notes", "textarea"]
    ]
  },

  quotations: {
    title: "Quotations",
    cols: [
      "quote_no", "customer_id", "status", "currency", "valid_until"
    ],
    fields: [
      // quote_no is generated automatically by the database.
      ["customer_id", "Customer", "customer_select", 1],
      ["inquiry_id", "Inquiry ID (UUID)", "text"],
      ["status", "Status", "select", 1,
        ["draft", "sent", "accepted", "rejected", "expired"]
      ],
      ["currency", "Currency", "text"],
      ["valid_until", "Valid until", "date"],
      ["notes", "Notes", "textarea"]
    ]
  },

  quotation_items: {
    title: "Quotation Items",
    cols: [
      "quotation_id",
      "product_id",
      "description",
      "quantity",
      "unit_price",
      "supplier_cost"
    ],
    fields: [
      ["quotation_id", "Quotation ID (UUID)", "text", 1],
      ["product_id", "Product ID (UUID)", "text"],
      ["description", "Description", "textarea", 1],
      ["quantity", "Quantity", "number", 1],
      ["unit_price", "Customer unit price", "number", 1],
      ["supplier_cost", "Internal supplier cost", "number"]
    ]
  },

  orders: {
    title: "Orders",
    cols: [
      "order_no", "customer_id", "status", "currency", "total_amount"
    ],
    fields: [
      ["order_no", "Order number", "text", 1],
      ["customer_id", "Customer", "customer_select", 1],
      ["quotation_id", "Quotation ID (UUID)", "text"],
      ["status", "Status", "select", 1,
        [
          "pending",
          "confirmed",
          "production",
          "inspection",
          "shipped",
          "completed",
          "cancelled"
        ]
      ],
      ["currency", "Currency", "text"],
      ["total_amount", "Total amount", "number"],
      ["expected_ship_date", "Expected ship date", "date"],
      ["tracking_no", "Tracking number", "text"],
      ["notes", "Notes", "textarea"]
    ]
  }
};


/* ========================================
   3. GLOBAL STATE
======================================== */

let current = "dashboard";
let user = null;
let currentRows = [];
let isSaving = false;


/* ========================================
   4. COMMON HELPERS
======================================== */

function showLoginMessage(message) {
  const el = $("#login-message");
  if (el) el.textContent = message;
}

function showError(message) {
  alert(message || "Something went wrong.");
}

function format(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  return String(value).slice(0, 150);
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function fieldLabel(key) {
  return key
    .replaceAll("_", " ")
    .replace(/\b\w/g, char => char.toUpperCase());
}

function setButtonLoading(button, loading, originalText) {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading ? "Saving..." : originalText;
}


/* ========================================
   5. PRODUCT IMAGE UPLOAD
======================================== */

const STORAGE_BUCKET = "product-images";
const MAX_IMAGE_SIZE = 6 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
];

async function uploadProductImages(files) {
  if (!user) {
    throw new Error("Please sign in before uploading images.");
  }

  const uploadedUrls = [];

  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error(
        `${file.name}: Unsupported image format. Use JPG, PNG, WEBP, GIF or AVIF.`
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error(
        `${file.name}: Image exceeds the 6 MB limit.`
      );
    }

    const safeName = file.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]/g, "-");

    const filePath =
      `products/${user.id}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await sb.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false
      });

    if (error) {
      throw new Error(
        `Upload failed for ${file.name}: ${error.message}`
      );
    }

    const { data } = sb.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    if (!data?.publicUrl) {
      throw new Error(
        `Unable to generate image URL for ${file.name}.`
      );
    }

    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}


/* ========================================
   6. AUTHENTICATION INITIALIZATION
======================================== */

async function boot() {
  $("#app").hidden = true;
  $("#login-panel").hidden = false;

  if (!URL || KEY.startsWith("YOUR_")) {
    showLoginMessage(
      "Please configure your Supabase Publishable Key in admin.js."
    );
    return;
  }

  try {
    const { data, error } = await sb.auth.getSession();

    if (error) throw error;

    if (data.session) {
      user = data.session.user;
      await showApp();
    }
  } catch (error) {
    console.error("Authentication error:", error);
    showLoginMessage("Unable to initialize login. Please refresh.");
  }
}


/* ========================================
   7. LOGIN
======================================== */

$("#login-form").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.currentTarget.querySelector(
    'button[type="submit"], button:not([type])'
  );

  const originalText = button?.textContent || "Sign in";

  setButtonLoading(button, true, originalText);
  showLoginMessage("");

  const form = new FormData(event.currentTarget);

  try {
    const { data, error } = await sb.auth.signInWithPassword({
      email: form.get("email"),
      password: form.get("password")
    });

    if (error) throw error;

    user = data.user;

    const allowed = await showApp();

    if (!allowed) return;

  } catch (error) {
    console.error("Login error:", error);
    showLoginMessage(error.message || "Login failed.");
  } finally {
    setButtonLoading(button, false, originalText);
  }
});


/* ========================================
   8. ROLE VERIFICATION AND APP DISPLAY
======================================== */

async function showApp() {
  if (!user) return false;

  try {
    const { data: profile, error } = await sb
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (!profile || !["admin", "staff"].includes(profile.role)) {
      await sb.auth.signOut();
      user = null;

      $("#app").hidden = true;
      $("#login-panel").hidden = false;

      showLoginMessage(
        "You do not have permission to access the admin workspace."
      );

      return false;
    }

    $("#login-panel").hidden = true;
    $("#app").hidden = false;

    $("#user-email").textContent = user.email || "";

    await render();

    return true;

  } catch (error) {
    console.error("Role verification failed:", error);

    await sb.auth.signOut();
    user = null;

    $("#app").hidden = true;
    $("#login-panel").hidden = false;

    showLoginMessage(
      "Unable to verify account permissions. Please try again."
    );

    return false;
  }
}


/* ========================================
   9. SIGN OUT
======================================== */

$("#sign-out").addEventListener("click", async () => {
  const { error } = await sb.auth.signOut();

  if (error) {
    showError(error.message);
    return;
  }

  user = null;

  $("#app").hidden = true;
  $("#login-panel").hidden = false;

  showLoginMessage("");
});


/* ========================================
   10. SIDEBAR NAVIGATION
======================================== */

$("#side-nav").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");

  if (!button) return;

  const view = button.dataset.view;

  if (view !== "dashboard" && !tables[view]) return;

  current = view;

  document.querySelectorAll("[data-view]").forEach(item => {
    item.classList.toggle("active", item === button);
  });

  render();
});


/* ========================================
   11. DASHBOARD
======================================== */

async function renderDashboard(area) {
  area.innerHTML = `
    <div class="notice">
      Welcome to your ZEVORA operations workspace.
      Customer records and supplier costs are restricted to authorized staff.
    </div>

    <div class="stats" id="stats">
      <div class="stat">Loading statistics...</div>
    </div>

    <div class="panel" style="margin-top:18px">
      <h2>Workspace modules</h2>
      <p>
        Manage customer relationships, inquiries, products,
        supplier records, quotations and orders from
