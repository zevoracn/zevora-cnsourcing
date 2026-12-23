import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   1. SUPABASE CONFIGURATION
======================================== */

const URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";
const KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";

const sb = createClient(URL, KEY);
const $ = selector => document.querySelector(selector);

const STORAGE_BUCKET = "product-images";
const MAX_IMAGE_SIZE = 6 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
];

/* ========================================
   2. DATABASE MODULE CONFIGURATION
======================================== */

const tables = {

  customers: {
    title: "Customers",
    cols: ["name", "country", "email", "company_name", "whatsapp", "phone"],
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
      ["notes", "Notes", "textarea"],
      ["memo", "Memo", "textarea"]
    ]
  },

  products: {
    title: "Products",
    cols: ["name", "category", "is_published", "created_at"],
    fields: [
      ["name", "Product name", "text", 1],
      ["slug", "Slug (optional)", "text"],
      ["category", "Category", "select", 1, [
        "Bags & Backpacks",
        "Camping Gear",
        "Outdoor Furniture",
        "Outdoor Apparel & Accessories",
        "Outdoor Tools & Equipment",
        "Travel & Outdoor Lifestyle",
        "Other"
      ]],
      ["description", "Description", "textarea"],
      ["specifications", "Specifications", "textarea"],
      ["materials", "Materials", "text"],
      ["available_options", "Available options", "textarea"],
      ["images", "Product Images", "images"],
      ["is_published", "Published", "checkbox"]
    ]
  },

  suppliers: {
    title: "Suppliers",
    cols: ["name", "country", "contact_name", "email", "status"],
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
      ["supplier_id", "Supplier", "supplier_select", 1],
      ["product_id", "Product", "product_select"],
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
    cols: ["quote_no", "customer_id", "status", "currency", "valid_until"],
    fields: [
      ["customer_id", "Customer", "customer_select", 1],
      ["inquiry_id", "Inquiry", "inquiry_select"],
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
      ["quotation_id", "Quotation", "quotation_select", 1],
      ["product_id", "Product", "product_select"],
      ["description", "Description", "textarea", 1],
      ["quantity", "Quantity", "number", 1],
      ["unit_price", "Customer unit price", "number", 1],
      ["supplier_cost", "Internal supplier cost", "number"]
    ]
  },

  orders: {
    title: "Orders",
    cols: [
      "order_no",
      "customer_id",
      "status",
      "currency",
      "total_amount"
    ],
    fields: [
      ["order_no", "Order number", "text", 1],
      ["customer_id", "Customer", "customer_select", 1],
      ["quotation_id", "Quotation", "quotation_select"],
      ["status", "Status", "select", 1, [
        "pending",
        "confirmed",
        "production",
        "inspection",
        "shipped",
        "completed",
        "cancelled"
      ]],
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
  if (el) el.textContent = message || "";
}

function showError(message) {
  alert(message || "Something went wrong.");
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

function format(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);

  return String(value).slice(0, 150);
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

function getMainArea() {
  let area =
    $("#view-content") ||
    $("#main-content") ||
    $("#page-content") ||
    $("#content");

  if (area) return area;

  const app = $("#app");

  if (!app) {
    throw new Error("Cannot find the admin application container (#app).");
  }

  area = document.createElement("main");
  area.id = "admin-generated-content";
  area.style.padding = "24px";
  app.appendChild(area);

  return area;
}

function showPageTitle(title) {
  const heading =
    $("#page-title") ||
    $("#view-title") ||
    $("#content-title");

  if (heading) heading.textContent = title;
}

function dateValue(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return format(value);
  }

  return date.toLocaleDateString();
}

/* ========================================
   5. ADMIN BUTTON & TABLE CSS
======================================== */

function injectAdminStyles() {
  if ($("#zevora-admin-action-styles")) return;

  const style = document.createElement("style");
  style.id = "zevora-admin-action-styles";

  style.textContent = `
    .zevora-toolbar {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:14px;
      flex-wrap:wrap;
      margin-bottom:22px;
    }

    .zevora-toolbar h2 {
      color:#294a36;
      font-size:21px;
      font-weight:750;
      letter-spacing:-.35px;
    }

    .zevora-toolbar p {
      color:#819087;
      font-size:13px;
    }

    .zevora-toolbar-actions {
      display:flex;
      align-items:center;
      gap:9px;
      flex-wrap:wrap;
    }

    .z-btn {
      display:inline-flex;
      align-items:center;
      justify-content:center;
      gap:7px;
      min-height:38px;
      padding:9px 15px;
      border:1px solid transparent;
      border-radius:9px;
      font-family:inherit;
      font-size:12px;
      font-weight:700;
      line-height:1;
      white-space:nowrap;
      cursor:pointer;
      transition:background .18s ease,
        border-color .18s ease,
        color .18s ease,
        box-shadow .18s ease,
        transform .18s ease;
    }

    .z-btn:hover {
      transform:translateY(-1px);
    }

    .z-btn:active {
      transform:translateY(0);
    }

    .z-btn:focus-visible {
      outline:3px solid rgba(71,125,91,.2);
      outline-offset:2px;
    }

    .z-btn:disabled {
      opacity:.55;
      cursor:not-allowed;
      transform:none;
    }

    .z-btn-refresh {
      color:#526b5a;
      background:#f1f5f1;
      border-color:#e2eae3;
    }

    .z-btn-refresh:hover {
      color:#315d40;
      background:#e7efe8;
      border-color:#cbdccd;
    }

    .z-btn-add {
      color:#fff;
      background:#477d5b;
      border-color:#477d5b;
      box-shadow:0 3px 8px rgba(55,105,70,.12);
    }

    .z-btn-add:hover {
      background:#356847;
      border-color:#356847;
      box-shadow:0 5px 12px rgba(55,105,70,.18);
    }

    .z-btn-edit {
      min-height:31px;
      padding:7px 11px;
      color:#39734c;
      background:#edf6ee;
      border-color:#dfecdf;
    }

    .z-btn-edit:hover {
      color:#fff;
      background:#477d5b;
      border-color:#477d5b;
    }

    .z-btn-delete {
      min-height:31px;
      padding:7px 11px;
      color:#b75b50;
      background:#fff1ef;
      border-color:#f5e1de;
    }

    .z-btn-delete:hover {
      color:#fff;
      background:#c65e53;
      border-color:#c65e53;
    }

    .z-btn-icon {
      display:inline-block;
      font-size:15px;
      line-height:1;
    }

    .zevora-table-wrap {
      width:100%;
      overflow-x:auto;
      border:1px solid #e8eee9;
      border-radius:12px;
      background:#fff;
    }

    .zevora-table {
      width:100%;
      min-width:650px;
      border-collapse:separate;
      border-spacing:0;
    }

    .zevora-table thead th {
      padding:13px 14px;
      color:#65776b;
      background:#f5f8f5;
      border-bottom:1px solid #e5ebe6;
      font-size:11px;
      font-weight:750;
      letter-spacing:.45px;
      text-align:left;
      text-transform:uppercase;
      white-space:nowrap;
    }

    .zevora-table tbody td {
      padding:13px 14px;
      color:#405347;
      border-bottom:1px solid #edf1ed;
      font-size:13px;
      vertical-align:middle;
    }

    .zevora-table tbody tr:last-child td {
      border-bottom:0;
    }

    .zevora-table tbody tr {
      transition:background .15s ease;
    }

    .zevora-table tbody tr:hover {
      background:#f8fbf8;
    }

    .zevora-table .z-actions-cell {
      text-align:right;
      white-space:nowrap;
    }

    .zevora-row-actions {
      display:inline-flex;
      align-items:center;
      justify-content:flex-end;
      gap:7px;
    }

    .zevora-empty-state {
      padding:42px 20px;
      color:#829087;
      text-align:center;
      background:#fafcfa;
      border:1px dashed #dce7de;
      border-radius:12px;
    }

    @media(max-width:600px) {
      .zevora-toolbar {
        align-items:flex-start;
      }

      .zevora-toolbar-actions {
        width:100%;
      }

      .zevora-toolbar-actions .z-btn {
        flex:1;
      }

      .zevora-table tbody td {
        padding:11px 10px;
      }

      .zevora-row-actions {
        gap:5px;
      }

      .z-btn-edit,
      .z-btn-delete {
        padding:7px 9px;
      }
    }
  `;

  document.head.appendChild(style);
}

/* ========================================
   5B. EDITOR MODAL CSS
======================================== */

function injectModalStyles() {
  if ($("#zevora-modal-styles")) return;

  const style = document.createElement("style");
  style.id = "zevora-modal-styles";

  style.textContent = `
    .zevora-modal {
      position:fixed;
      inset:0;
      z-index:9999;
      display:flex;
      align-items:center;
      justify-content:center;
      padding:20px;
      background:rgba(25,42,31,.56);
      backdrop-filter:blur(4px);
      overflow-y:auto;
      animation:zModalFade .2s ease;
    }

    .zevora-modal-card {
      position:relative;
      width:min(650px,100%);
      max-height:calc(100vh - 40px);
      display:flex;
      flex-direction:column;
      overflow:hidden;
      background:#fff;
      border-radius:18px;
      box-shadow:0 22px 70px rgba(20,40,25,.2);
      animation:zModalUp .22s ease;
    }

    .zevora-modal-header {
      flex:0 0 auto;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:15px;
      padding:20px 24px;
      background:#fff;
      border-bottom:1px solid #edf1ed;
    }

    .zevora-modal-header h2 {
      margin:0;
      color:#294a36;
      font-size:20px;
      font-weight:750;
    }

    .zevora-modal-body {
      padding:22px 24px;
      overflow-y:auto;
      overscroll-behavior:contain;
    }

    .zevora-modal-footer {
      flex:0 0 auto;
      display:flex;
      justify-content:flex-end;
      gap:10px;
      padding:15px 24px;
      background:#fff;
      border-top:1px solid #edf1ed;
    }

    .z-modal-close {
      width:36px;
      height:36px;
      flex:0 0 36px;
      display:grid;
      place-items:center;
      padding:0;
      border:1px solid #e5ebe5;
      border-radius:50%;
      background:#f5f8f5;
      color:#607265;
      font-size:20px;
      cursor:pointer;
      transition:all .2s ease;
    }

    .z-modal-close:hover {
      color:#fff;
      background:#477d5b;
      border-color:#477d5b;
      transform:rotate(90deg);
    }

    .z-modal-cancel {
      min-height:39px;
      padding:9px 18px;
      border:1px solid #dfe8df;
      border-radius:9px;
      background:#f5f8f5;
      color:#526b5a;
      font-weight:700;
      cursor:pointer;
    }

    .z-modal-save {
      min-height:39px;
      padding:9px 22px;
      border:1px solid #477d5b;
      border-radius:9px;
      background:#477d5b;
      color:#fff;
      font-weight:700;
      cursor:pointer;
    }

    .z-modal-save:hover {
      background:#356847;
    }

    .z-modal-cancel:hover {
      background:#eaf1ea;
    }

    .z-modal-save:disabled,
    .z-modal-cancel:disabled {
      opacity:.55;
      cursor:not-allowed;
    }

    .zevora-modal input:not([type="checkbox"]):not([type="file"]),
    .zevora-modal textarea,
    .zevora-modal select {
      min-height:40px;
      padding:10px 12px;
      border:1px solid #dce6dd;
      border-radius:8px;
      background:#fff;
      color:#304d3c;
      font:inherit;
      font-size:13px;
    }

    .zevora-modal textarea {
      min-height:90px;
      resize:vertical;
    }

    .zevora-modal input:focus,
    .zevora-modal textarea:focus,
    .zevora-modal select:focus {
      outline:none;
      border-color:#6c9b78;
      box-shadow:0 0 0 3px rgba(71,125,91,.12);
    }

    .zevora-modal [data-quote-info] {
      padding:12px;
      margin-bottom:16px;
      background:#edf6ed;
      border-radius:10px;
      color:#45654d;
      font-size:13px;
    }

    @keyframes zModalFade {
      from { opacity:0; }
      to { opacity:1; }
    }

    @keyframes zModalUp {
      from {
        opacity:0;
        transform:translateY(12px);
      }
      to {
        opacity:1;
        transform:translateY(0);
      }
    }

    @media(max-width:600px) {
      .zevora-modal {
        align-items:flex-end;
        padding:0;
      }

      .zevora-modal-card {
        width:100%;
        max-height:92vh;
        border-radius:20px 20px 0 0;
      }

      .zevora-modal-header {
        padding:17px 18px;
      }

      .zevora-modal-body {
        padding:18px;
      }

      .zevora-modal-footer {
        padding:13px 18px;
      }

      .z-modal-cancel,
      .z-modal-save {
        flex:1;
      }
    }

    @media(prefers-reduced-motion:reduce) {
      .zevora-modal,
      .zevora-modal-card {
        animation:none;
      }
    }
  `;

  document.head.appendChild(style);
}

/* ========================================
   6. IMAGE UPLOAD CSS
======================================== */

function injectImageStyles() {
  if ($("#zevora-image-styles")) return;

  const style = document.createElement("style");
  style.id = "zevora-image-styles";

  style.textContent = `
    .image-upload-section {
      margin:22px 0;
    }

    .image-upload-heading {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:10px;
      margin-bottom:12px;
    }

    .image-upload-heading strong {
      color:#304d3c;
      font-size:14px;
    }

    .image-upload-heading span {
      color:#829386;
      font-size:11px;
    }

    .image-dropzone {
      padding:30px 16px;
      border:2px dashed #a9cbb3;
      border-radius:16px;
      background:#f1f8f2;
      text-align:center;
      transition:.2s ease;
    }

    .image-dropzone.drag-active {
      border-color:#477d5b;
      background:#e3f2e6;
    }

    .upload-icon {
      width:48px;
      height:48px;
      display:grid;
      place-items:center;
      margin:0 auto 12px;
      border-radius:50%;
      background:#dcefe1;
      color:#397b56;
      font-size:27px;
      font-weight:700;
    }

    .image-dropzone strong {
      display:block;
      color:#355d43;
      font-size:15px;
    }

    .image-dropzone p {
      margin:7px 0 15px;
      color:#809285;
      font-size:12px;
    }

    .upload-button {
      display:inline-block;
      padding:11px 23px;
      border-radius:9px;
      background:#477d5b;
      color:#fff !important;
      font-size:12px;
      font-weight:700;
      cursor:pointer;
    }

    .upload-button:hover {
      background:#356847;
    }

    .image-dropzone small {
      display:block;
      margin-top:14px;
      color:#89988c;
      font-size:10px;
    }

    .image-preview-list {
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(125px,1fr));
      gap:12px;
      margin-top:16px;
    }

    .image-preview-card {
      overflow:hidden;
      border:1px solid #e2eae3;
      border-radius:12px;
      background:#fff;
    }

    .image-preview-card img {
      display:block;
      width:100%;
      height:115px;
      object-fit:cover;
      background:#f5f7f4;
    }

    .image-order {
      display:block;
      padding:7px 8px;
      color:#63806b;
      font-size:9px;
      font-weight:800;
    }

    .image-actions {
      display:flex;
      gap:5px;
      padding:0 7px 8px;
    }

    .image-actions button {
      flex:1;
      min-width:0;
      padding:6px 4px;
      border:0;
      border-radius:6px;
      background:#edf4ee;
      color:#477d5b;
      font-weight:800;
      cursor:pointer;
    }

    .image-actions button:disabled {
      opacity:.3;
      cursor:not-allowed;
    }

    .image-actions button.image-remove {
      background:#f9eae5;
      color:#b65d43;
    }

    .image-upload-status {
      margin-top:10px;
      color:#477d5b;
      font-size:12px;
    }

    @media(max-width:520px) {
      .image-preview-list {
        grid-template-columns:repeat(2,minmax(0,1fr));
      }
    }
  `;

  document.head.appendChild(style);
}

/* ========================================
   7. PRODUCT IMAGE STORAGE
======================================== */

async function uploadProductImages(files, onProgress) {
  if (!user) {
    throw new Error("Please sign in before uploading images.");
  }

  const uploadedUrls = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error(`${file.name}: Unsupported image format.`);
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error(`${file.name}: Image exceeds the 6 MB limit.`);
    }

    const safeName = file.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]/g, "-");

    const filePath =
      `products/${user.id}/${crypto.randomUUID()}-${safeName}`;

    onProgress?.(
      `Uploading ${i + 1} of ${files.length}: ${file.name}`
    );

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
        `Unable to generate URL for ${file.name}.`
      );
    }

    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}
/* ========================================
   8. AUTHENTICATION
======================================== */

async function boot() {
  const app = $("#app");
  const loginPanel = $("#login-panel");

  if (app) app.hidden = true;
  if (loginPanel) loginPanel.hidden = false;

  if (
    !URL ||
    !KEY ||
    KEY === "YOUR_SUPABASE_PUBLISHABLE_KEY"
  ) {
    showLoginMessage(
      "Please check your Supabase Publishable Key in admin.js."
    );
    return;
  }

  try {
    const { data, error } = await sb.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      user = data.session.user;
      await showApp();
    }
  } catch (error) {
    console.error("Authentication initialization failed:", error);

    showLoginMessage(
      error.message || "Unable to initialize login."
    );
  }
}

/* ========================================
   9. LOGIN
======================================== */

const loginForm = $("#login-form");

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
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
      await showApp();

    } catch (error) {
      console.error("Login error:", error);

      showLoginMessage(
        error.message || "Login failed."
      );

    } finally {
      setButtonLoading(button, false, originalText);
    }
  });
}

/* ========================================
   10. ROLE VERIFICATION
======================================== */

async function showApp() {
  if (!user) return false;

  // Hide the legacy Inquiries admin navigation.
  document.querySelectorAll(
    '[data-view="customer_inquiries"]'
  ).forEach(item => {
    item.hidden = true;
    item.style.display = "none";
  });

  try {
    const { data: profile, error } = await sb
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Unable to read user profile: ${error.message}`
      );
    }

    if (!profile) {
      throw new Error(
        "Your account has no user_profiles record. Please check the admin profile setup."
      );
    }

    if (!["admin", "staff"].includes(profile.role)) {
      throw new Error(
        `Your account role is "${profile.role}", which does not have admin access.`
      );
    }

    if ($("#login-panel")) {
      $("#login-panel").hidden = true;
    }

    if ($("#app")) {
      $("#app").hidden = false;
    }

    const emailElement = $("#user-email");

    if (emailElement) {
      emailElement.textContent = user.email || "";
    }

    showLoginMessage("");

    await render();

    return true;

  } catch (error) {
    console.error("Role verification failed:", error);

    if ($("#app")) {
      $("#app").hidden = true;
    }

    if ($("#login-panel")) {
      $("#login-panel").hidden = false;
    }

    showLoginMessage(
      error.message || "Unable to verify permissions."
    );

    return false;
  }
}

/* ========================================
   11. SIGN OUT
======================================== */

const signOutButton = $("#sign-out");

if (signOutButton) {
  signOutButton.addEventListener("click", async () => {
    const { error } = await sb.auth.signOut();

    if (error) {
      showError(error.message);
      return;
    }

    user = null;

    if ($("#app")) {
      $("#app").hidden = true;
    }

    if ($("#login-panel")) {
      $("#login-panel").hidden = false;
    }

    showLoginMessage("");
  });
}

/* ========================================
   12. SIDEBAR NAVIGATION
======================================== */

const sideNav = $("#side-nav");

if (sideNav) {
  sideNav.addEventListener("click", event => {
    const button = event.target.closest("[data-view]");

    if (!button) return;

    const view = button.dataset.view;

    if (view !== "dashboard" && !tables[view]) {
      return;
    }

    current = view;

    document.querySelectorAll("[data-view]").forEach(item => {
      item.classList.toggle(
        "active",
        item === button
      );
    });

    render();
  });
}

/* ========================================
   13. DASHBOARD
======================================== */

async function renderDashboard(area) {
  showPageTitle("Dashboard");

  const moduleNames = Object.keys(tables);

  area.innerHTML = `
    <div class="notice">
      Welcome to your ZEVORA operations workspace.
      Customer records and supplier costs are restricted to authorized staff.
    </div>

    <div class="stats" id="admin-stats">
      <div class="stat">Loading statistics...</div>
    </div>

    <div class="panel" style="margin-top:18px;padding:20px">

      <h2>Workspace modules</h2>

      <p>
        Manage customer relationships, products,
        supplier records, quotations and orders.
      </p>

      <div class="module-grid" style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
        gap:12px;
        margin-top:20px;
      ">

        ${moduleNames.map(key => `
          <button
            type="button"
            class="module-link"
            data-open-module="${key}"
            style="
              padding:16px;
              border:1px solid #dce7df;
              border-radius:12px;
              background:#fff;
              text-align:left;
              cursor:pointer;
            "
          >
            <strong>${esc(tables[key].title)}</strong>

            <div style="
              font-size:12px;
              color:#718078;
              margin-top:6px;
            ">
              Open module →
            </div>
          </button>
        `).join("")}

      </div>
    </div>
  `;

  area.querySelectorAll("[data-open-module]").forEach(button => {
    button.addEventListener("click", () => {
      current = button.dataset.openModule;

      document.querySelectorAll("[data-view]").forEach(item => {
        item.classList.toggle(
          "active",
          item.dataset.view === current
        );
      });

      render();
    });
  });

  const statsArea = $("#admin-stats");

  const results = await Promise.all(
    moduleNames.map(async key => {
      const { count, error } = await sb
        .from(key)
        .select("*", {
          count: "exact",
          head: true
        });

      return {
        key,
        count: error ? "—" : count ?? 0
      };
    })
  );

  if (!statsArea) return;

  statsArea.innerHTML = results.map(item => `
    <div class="stat">

      <div style="
        font-size:13px;
        color:#718078;
      ">
        ${esc(tables[item.key].title)}
      </div>

      <strong style="font-size:26px">
        ${esc(item.count)}
      </strong>

    </div>
  `).join("");
}

/* ========================================
   14. TABLE DATA LOADING
======================================== */

async function loadRows(tableName) {
  const { data, error } = await sb
    .from(tableName)
    .select("*");

  if (error) throw error;

  return data || [];
}

/* ========================================
   15. TABLE RENDERING
======================================== */

async function renderTable(area, tableName) {
  const config = tables[tableName];

  showPageTitle(config.title);
  injectAdminStyles();

  area.innerHTML = `
    <div class="panel" style="padding:22px">

      <div class="zevora-toolbar">

        <div>
          <h2 style="margin:0">
            ${esc(config.title)}
          </h2>

          <p style="margin:6px 0 0">
            Manage ${esc(config.title.toLowerCase())}.
          </p>
        </div>

        <div class="zevora-toolbar-actions">

          <button
            type="button"
            id="refresh-records"
            class="z-btn z-btn-refresh"
          >
            <span class="z-btn-icon">↻</span>
            Refresh
          </button>

          <button
            type="button"
            id="add-record"
            class="z-btn z-btn-add"
          >
            <span class="z-btn-icon">＋</span>
            ${tableName === "customers" ? "Add Customer" : "Add New"}
          </button>

        </div>

      </div>

      <div id="records-table">
        <div class="zevora-empty-state">
          Loading records...
        </div>
      </div>

    </div>
  `;

  const refreshButton = area.querySelector("#refresh-records");

  refreshButton?.addEventListener("click", async () => {
    refreshButton.disabled = true;

    refreshButton.innerHTML =
      '<span class="z-btn-icon">↻</span> Refreshing...';

    try {
      await render();
    } finally {
      // The page may have been rebuilt by render().
      // No need to restore the old button.
    }
  });

  const addButton = area.querySelector("#add-record");

  if (addButton) {
    addButton.addEventListener("click", event => {
      event.preventDefault();
      openEditor(null, config);
    });
  }

  try {
    currentRows = await loadRows(tableName);

    drawRows(config, currentRows);

  } catch (error) {
    console.error(
      `Unable to load ${tableName}:`,
      error
    );

    const target = $("#records-table");

    if (target) {
      target.innerHTML = `
        <div class="zevora-empty-state" style="color:#b42318">
          Unable to load records: ${esc(error.message)}
        </div>
      `;
    }
  }
}

/* ========================================
   16. DRAW TABLE ROWS
======================================== */

function drawRows(config, rows) {
  const target = $("#records-table");

  if (!target) return;

  if (!rows.length) {
    target.innerHTML = `
      <div class="zevora-empty-state">

        <div style="font-size:26px;margin-bottom:8px">
          ◇
        </div>

        <strong>No records found</strong>

        <p style="font-size:12px;margin:7px 0 0">
          Click the button above to create your first record.
        </p>

      </div>
    `;

    return;
  }

  const columns = config.cols.filter(key =>
    rows.some(row =>
      Object.prototype.hasOwnProperty.call(row, key)
    )
  );

  target.innerHTML = `
    <div class="zevora-table-wrap">

      <table class="zevora-table">

        <thead>
          <tr>

            ${columns.map(key => `
              <th>${esc(fieldLabel(key))}</th>
            `).join("")}

            <th style="text-align:right">
              Actions
            </th>

          </tr>
        </thead>

        <tbody>

          ${rows.map(row => `
            <tr>

              ${columns.map(key => `
                <td style="
                  max-width:260px;
                  overflow-wrap:anywhere;
                ">
                  ${esc(
                    key === "created_at" || key === "valid_until"
                      ? dateValue(row[key])
                      : format(row[key])
                  )}
                </td>
              `).join("")}

              <td class="z-actions-cell">

                <div class="zevora-row-actions">

                  <button
                    type="button"
                    class="z-btn z-btn-edit"
                    data-edit="${esc(row.id)}"
                    title="Edit record"
                  >
                    <span class="z-btn-icon">✎</span>
                    Edit
                  </button>

                  <button
                    type="button"
                    class="z-btn z-btn-delete"
                    data-delete="${esc(row.id)}"
                    title="Delete record"
                  >
                    <span class="z-btn-icon">×</span>
                    Delete
                  </button>

                </div>

              </td>

            </tr>
          `).join("")}

        </tbody>

      </table>

    </div>
  `;

  target.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      const row = rows.find(
        item => String(item.id) === button.dataset.edit
      );

      if (row) {
        openEditor(row, config);
      }
    });
  });

  target.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      const row = rows.find(
        item => String(item.id) === button.dataset.delete
      );

      if (row) {
        removeRow(row);
      }
    });
  });
}

/* ========================================
   17. FOREIGN KEY DROPDOWNS
======================================== */

async function loadCustomers() {
  const { data, error } = await sb
    .from("customers")
    .select("id,name,email")
    .order("name", {
      ascending: true
    });

  if (error) throw error;

  return data || [];
}

async function loadForeignOptions(type) {
  let query;

  if (type === "customer_select") {
    const rows = await loadCustomers();

    return rows.map(row => ({
      id: row.id,
      label:
        `${row.name || "Unnamed customer"}` +
        `${row.email ? " — " + row.email : ""}`
    }));
  }

  if (type === "supplier_select") {
    query = sb
      .from("suppliers")
      .select("id,name")
      .order("name");

  } else if (type === "product_select") {
    query = sb
      .from("products")
      .select("id,name")
      .order("name");

  } else if (type === "inquiry_select") {
    query = sb
      .from("customer_inquiries")
      .select("id,products,created_at")
      .order("created_at", {
        ascending: false
      });

  } else if (type === "quotation_select") {
    query = sb
      .from("quotations")
      .select("id,quote_no")
      .order("created_at", {
        ascending: false
      });

  } else {
    return [];
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data || []).map(row => {
    let label = "";

    if (type === "supplier_select") {
      label = row.name || "Unnamed supplier";

    } else if (type === "product_select") {
      label = row.name || "Unnamed product";

    } else if (type === "inquiry_select") {
      label = row.products || "Inquiry";

      if (row.created_at) {
        label += ` — ${dateValue(row.created_at)}`;
      }

    } else if (type === "quotation_select") {
      label = row.quote_no || "Quotation";
    }

    return {
      id: row.id,
      label
    };
  });
}

/* ========================================
   18. FORM FIELD GENERATOR
======================================== */

function createField(field, value) {
  const [key, label, type, required, options] = field;

  const safeValue = value ?? "";

  let control = "";

  if (type === "images") {
    let images = [];

    if (Array.isArray(safeValue)) {
      images = safeValue;

    } else if (
      typeof safeValue === "string" &&
      safeValue.trim()
    ) {
      try {
        const parsed = JSON.parse(safeValue);

        images = Array.isArray(parsed)
          ? parsed
          : safeValue
              .split(/\n|,/)
              .map(item => item.trim())
              .filter(Boolean);

      } catch {
        images = safeValue
          .split(/\n|,/)
          .map(item => item.trim())
          .filter(Boolean);
      }
    }

    control = `
      <input
        type="hidden"
        name="${esc(key)}"
        value="${esc(JSON.stringify(images))}"
      >
    `;

  } else if (type === "textarea") {
    control = `
      <textarea
        name="${esc(key)}"
        rows="4"
        ${required ? "required" : ""}
        style="width:100%;box-sizing:border-box"
      >${esc(safeValue)}</textarea>
    `;

  } else if (type === "select") {
    control = `
      <select
        name="${esc(key)}"
        ${required ? "required" : ""}
        style="width:100%;box-sizing:border-box"
      >

        <option value="">
          Select ${esc(label)}
        </option>

        ${(options || []).map(option => `
          <option
            value="${esc(option)}"
            ${String(safeValue) === option ? "selected" : ""}
          >
            ${esc(option)}
          </option>
        `).join("")}

      </select>
    `;

  } else if (type === "checkbox") {
    control = `
      <label style="
        display:flex;
        align-items:center;
        gap:8px;
      ">
        <input
          type="checkbox"
          name="${esc(key)}"
          ${safeValue ? "checked" : ""}
        >

        <span>${esc(label)}</span>
      </label>
    `;

  } else if ([
    "customer_select",
    "supplier_select",
    "product_select",
    "inquiry_select",
    "quotation_select"
  ].includes(type)) {

    control = `
      <select
        name="${esc(key)}"
        ${required ? "required" : ""}
        data-foreign-select="${esc(type)}"
        data-current-value="${esc(safeValue)}"
        style="width:100%;box-sizing:border-box"
      >
        <option value="">Loading...</option>
      </select>
    `;

  } else {
    control = `
      <input
        type="${esc(type)}"
        name="${esc(key)}"
        value="${esc(safeValue)}"
        ${required ? "required" : ""}
        ${type === "number" ? 'step="any"' : ""}
        style="width:100%;box-sizing:border-box"
      >
    `;
  }

  return `
    <label style="
      display:block;
      margin-bottom:14px;
      font-size:13px;
      font-weight:600;
    ">

      <span style="
        display:block;
        margin-bottom:6px;
      ">
        ${esc(label)}
        ${required ? '<span style="color:#c33">*</span>' : ""}
      </span>

      ${control}

    </label>
  `;
}

/* ========================================
   19. POPULATE FOREIGN KEY SELECTS
======================================== */

async function populateForeignSelects(modal) {
  const selects = modal.querySelectorAll(
    "[data-foreign-select]"
  );

  for (const select of selects) {
    const type = select.dataset.foreignSelect;
    const currentValue = select.dataset.currentValue || "";

    try {
      const options = await loadForeignOptions(type);

      select.innerHTML = `
        <option value="">
          Select ${esc(
            fieldLabel(type.replace("_select", ""))
          )}
        </option>

        ${options.map(option => `
          <option
            value="${esc(option.id)}"
            ${
              String(option.id) === String(currentValue)
                ? "selected"
                : ""
            }
          >
            ${esc(option.label)}
          </option>
        `).join("")}
      `;

      if (
        currentValue &&
        !options.some(
          option => String(option.id) === String(currentValue)
        )
      ) {
        select.insertAdjacentHTML(
          "beforeend",
          `
            <option
              value="${esc(currentValue)}"
              selected
            >
              Existing linked record
            </option>
          `
        );
      }

    } catch (error) {
      console.error(
        `Unable to load ${type}:`,
        error
      );

      select.innerHTML = `
        <option value="">
          Unable to load options
        </option>
      `;

      select.disabled = true;
    }
  }
}

/* ========================================
   20. PRODUCT IMAGE MANAGER
======================================== */

function setupProductImageManager(modal, row) {
  const imageField = modal.querySelector('[name="images"]');
  const fileInput = modal.querySelector("#product-image-files");
  const dropzone = modal.querySelector("#image-dropzone");
  const preview = modal.querySelector("#image-preview-list");
  const status = modal.querySelector("#image-upload-status");

  if (
    !imageField ||
    !fileInput ||
    !dropzone ||
    !preview ||
    !status
  ) {
    throw new Error("Product image manager could not be initialized.");
  }

  let imageItems = [];

  try {
    const parsed = JSON.parse(imageField.value || "[]");

    imageItems = (Array.isArray(parsed) ? parsed : [])
      .filter(url =>
        typeof url === "string" && url.trim()
      )
      .map(url => ({
        url,
        file: null,
        local: false
      }));

  } catch {
    imageItems = [];
  }

  function syncImageField() {
    imageField.value = JSON.stringify(
      imageItems.map(item => item.url)
    );
  }

  function renderImages() {
    preview.innerHTML = imageItems.map((item, index) => `
      <div class="image-preview-card">

        <img
          src="${esc(item.url)}"
          alt="Product image ${index + 1}"
        >

        <span class="image-order">
          ${index === 0 ? "MAIN IMAGE" : `IMAGE ${index + 1}`}
          ${item.local ? " · NOT UPLOADED" : ""}
        </span>

        <div class="image-actions">

          <button
            type="button"
            data-up="${index}"
            ${index === 0 ? "disabled" : ""}
            title="Move left"
          >
            ↑
          </button>

          <button
            type="button"
            data-down="${index}"
            ${index === imageItems.length - 1 ? "disabled" : ""}
            title="Move right"
          >
            ↓
          </button>

          <button
            type="button"
            data-remove="${index}"
            class="image-remove"
            title="Remove image"
          >
            ×
          </button>

        </div>
      </div>
    `).join("");

    syncImageField();
  }

  function addFiles(files) {
    for (const file of Array.from(files || [])) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        showError(
          `${file.name}: Unsupported image format.`
        );

        continue;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        showError(
          `${file.name}: Image exceeds the 6 MB limit.`
        );

        continue;
      }

      const duplicate = imageItems.some(item =>
        item.file &&
        item.file.name === file.name &&
        item.file.size === file.size
      );

      if (duplicate) continue;

      imageItems.push({
        url: URL.createObjectURL(file),
        file,
        local: true
      });
    }

    renderImages();
  }

  fileInput.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = "";
  });

  dropzone.addEventListener("dragover", event => {
    event.preventDefault();

    dropzone.classList.add("drag-active");
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("drag-active");
  });

  dropzone.addEventListener("drop", event => {
    event.preventDefault();

    dropzone.classList.remove("drag-active");

    addFiles(event.dataTransfer.files);
  });

  preview.addEventListener("click", event => {
    const up = event.target.closest("[data-up]");
    const down = event.target.closest("[data-down]");
    const remove = event.target.closest("[data-remove]");

    if (up) {
      const i = Number(up.dataset.up);

      if (i > 0) {
        [
          imageItems[i - 1],
          imageItems[i]
        ] = [
          imageItems[i],
          imageItems[i - 1]
        ];
      }
    }

    if (down) {
      const i = Number(down.dataset.down);

      if (i < imageItems.length - 1) {
        [
          imageItems[i + 1],
          imageItems[i]
        ] = [
          imageItems[i],
          imageItems[i + 1]
        ];
      }
    }

    if (remove) {
      const i = Number(remove.dataset.remove);
      const item = imageItems[i];

      if (item?.local) {
        URL.revokeObjectURL(item.url);
      }

      imageItems.splice(i, 1);
    }

    renderImages();
  });

  renderImages();

  return {
    async upload() {
      const pendingItems = imageItems.filter(
        item => item.local && item.file
      );

      if (!pendingItems.length) {
        syncImageField();
        return;
      }

      const files = pendingItems.map(item => item.file);

      const uploadedUrls = await uploadProductImages(
        files,
        message => {
          status.textContent = message;
        }
      );

      let uploadIndex = 0;

      imageItems = imageItems.map(item => {
        if (!item.local) return item;

        URL.revokeObjectURL(item.url);

        return {
          url: uploadedUrls[uploadIndex++],
          file: null,
          local: false
        };
      });

      renderImages();

      status.textContent =
        "All images uploaded successfully.";
    },

    cleanup() {
      imageItems.forEach(item => {
        if (item.local) {
          URL.revokeObjectURL(item.url);
        }
      });
    }
  };
}
/* ========================================
   21. EDITOR MODAL
======================================== */

async function openEditor(row, config) {
  const tableName = current;

  // Prevent multiple editor modals.
  if ($("#admin-editor-modal")) return;

  injectAdminStyles();
  injectModalStyles();
  injectImageStyles();

  const modal = document.createElement("div");

  modal.id = "admin-editor-modal";
  modal.className = "zevora-modal";
  modal.setAttribute("role", "presentation");

  const previousOverflow = document.body.style.overflow;
  const previousFocus = document.activeElement;

  const quoteInfo = tableName === "quotations"
    ? `
      <div data-quote-info>
        ${
          row
            ? `Quote Number: <strong>${esc(row.quote_no || "—")}</strong>`
            : "Quote number will be generated automatically after saving."
        }
      </div>
    `
    : "";

  const productImageSection = tableName === "products"
    ? `
      <div class="image-upload-section">

        <div class="image-upload-heading">
          <strong>Product Images</strong>
          <span>Multiple images supported</span>
        </div>

        <div id="image-dropzone" class="image-dropzone">

          <div class="upload-icon">↑</div>

          <strong>Upload Product Images</strong>

          <p>Drag and drop images here</p>

          <label
            for="product-image-files"
            class="upload-button"
          >
            Choose Images
          </label>

          <small>
            JPG · PNG · WEBP · GIF · AVIF · Maximum 6 MB per image
          </small>

          <input
            type="file"
            id="product-image-files"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            hidden
          >

        </div>

        <div
          id="image-preview-list"
          class="image-preview-list"
        ></div>

        <div
          id="image-upload-status"
          class="image-upload-status"
        ></div>

      </div>
    `
    : "";

  modal.innerHTML = `
    <div
      class="zevora-modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-title"
    >

      <div class="zevora-modal-header">

        <h2 id="editor-title">
          ${row ? "Edit" : "Add"} ${esc(config.title)}
        </h2>

        <button
          type="button"
          id="close-editor"
          class="z-modal-close"
          aria-label="Close"
        >
          ×
        </button>

      </div>

      <form id="record-form">

        <div class="zevora-modal-body">

          ${quoteInfo}

          ${config.fields.map(field =>
            createField(field, row?.[field[0]])
          ).join("")}

          ${productImageSection}

        </div>

        <div class="zevora-modal-footer">

          <button
            type="button"
            id="cancel-editor"
            class="z-modal-cancel"
          >
            Cancel
          </button>

          <button
            type="submit"
            id="save-record"
            class="z-modal-save"
          >
            Save
          </button>

        </div>

      </form>

    </div>
  `;

  document.body.appendChild(modal);

  document.body.style.overflow = "hidden";

  let imageManager = null;
  let closed = false;

  if (tableName === "products") {
    imageManager = setupProductImageManager(modal, row);
  }

  const closeButton = modal.querySelector("#close-editor");
  const cancelButton = modal.querySelector("#cancel-editor");
  const recordForm = modal.querySelector("#record-form");

  function getFocusableElements() {
    return Array.from(
      modal.querySelectorAll(`
        a[href],
        button:not([disabled]),
        input:not([disabled]):not([type="hidden"]),
        select:not([disabled]),
        textarea:not([disabled]),
        [tabindex]:not([tabindex="-1"])
      `)
    ).filter(element => {
      return element.offsetParent !== null;
    });
  }

  function handleKeydown(event) {
    if (closed) return;

    if (event.key === "Escape") {
      event.preventDefault();

      if (!isSaving) {
        close();
      }

      return;
    }

    if (event.key !== "Tab") return;

    const focusable = getFocusableElements();

    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey) {
      if (
        document.activeElement === first ||
        !modal.contains(document.activeElement)
      ) {
        event.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function close() {
    if (closed) return;

    closed = true;

    document.removeEventListener(
      "keydown",
      handleKeydown
    );

    imageManager?.cleanup();

    modal.remove();

    document.body.style.overflow = previousOverflow;

    if (
      previousFocus &&
      typeof previousFocus.focus === "function" &&
      document.contains(previousFocus)
    ) {
      previousFocus.focus();
    }
  }

  closeButton.addEventListener("click", close);
  cancelButton.addEventListener("click", close);

  modal.addEventListener("click", event => {
    if (event.target === modal && !isSaving) {
      close();
    }
  });

  document.addEventListener(
    "keydown",
    handleKeydown
  );

  // Populate foreign-key dropdowns after the modal is in the DOM.
  await populateForeignSelects(modal);

  if (closed || !document.body.contains(modal)) {
    return;
  }

  // Focus the first available form control.
  const firstInput = getFocusableElements()[0];

  if (firstInput) {
    firstInput.focus();
  }

  recordForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSaving || closed) return;

    isSaving = true;

    const saveButton = modal.querySelector("#save-record");
    const cancelButton = modal.querySelector("#cancel-editor");
    const closeButton = modal.querySelector("#close-editor");

    const originalText = saveButton?.textContent || "Save";

    setButtonLoading(
      saveButton,
      true,
      originalText
    );

    if (cancelButton) cancelButton.disabled = true;
    if (closeButton) closeButton.disabled = true;

    try {
      const formData = new FormData(recordForm);
      const obj = {};

      for (const field of config.fields) {
        const [key, label, type] = field;

        if (type === "checkbox") {
          obj[key] = formData.has(key);
          continue;
        }

        let value = formData.get(key);

        if (value === null || value === "") {
          obj[key] = null;
          continue;
        }

        if (type === "number") {
          value = Number(value);

          if (!Number.isFinite(value)) {
            throw new Error(
              `${label} must be a valid number.`
            );
          }
        }

        if (type === "images") {
          try {
            const parsed = JSON.parse(value);

            obj[key] = Array.isArray(parsed)
              ? parsed
              : [];

          } catch {
            obj[key] = [];
          }

        } else {
          obj[key] = value;
        }
      }

      /* ----------------------------------------
         PRODUCT IMAGE UPLOAD
      ---------------------------------------- */

      if (tableName === "products" && imageManager) {
        await imageManager.upload();

        obj.images = JSON.parse(
          recordForm.querySelector('[name="images"]').value || "[]"
        );
      }

      /* ----------------------------------------
         QUOTATIONS: AUTOMATIC QUOTE NUMBER
      ---------------------------------------- */

      if (tableName === "quotations") {
        if (row) {
          const { error } = await sb
            .from("quotations")
            .update(obj)
            .eq("id", row.id);

          if (error) throw error;

          close();

          await render();

          alert("Quotation updated successfully.");

          return;
        }

        const { data: savedRecord, error } = await sb
          .from("quotations")
          .insert(obj)
          .select("*")
          .single();

        if (error) throw error;

        if (!savedRecord?.quote_no) {
          throw new Error(
            "Quotation was saved, but the generated quote number was not returned. Please refresh the quotation list."
          );
        }

        close();

        await render();

        alert(
          `Quotation created successfully!\n\nQuote Number: ${savedRecord.quote_no}`
        );

        return;
      }

      /* ----------------------------------------
         OTHER MODULES: NORMAL SAVE
      ---------------------------------------- */

      let result;

      if (row) {
        result = await sb
          .from(tableName)
          .update(obj)
          .eq("id", row.id);

      } else {
        result = await sb
          .from(tableName)
          .insert(obj);
      }

      if (result.error) {
        throw result.error;
      }

      close();

      await render();

      alert(
        row
          ? "Record updated successfully."
          : "Record created successfully."
      );

    } catch (error) {
      console.error("Save error:", error);

      showError(
        error.message || "Unable to save record."
      );

    } finally {
      isSaving = false;

      if (!closed && document.body.contains(modal)) {
        setButtonLoading(
          saveButton,
          false,
          originalText
        );

        if (cancelButton) {
          cancelButton.disabled = false;
        }

        if (closeButton) {
          closeButton.disabled = false;
        }
      }
    }
  });
}

/* ========================================
   22. DELETE RECORD
======================================== */

async function removeRow(row) {
  if (!row?.id) {
    showError("Record ID is missing.");
    return;
  }

  const confirmed = confirm(
    "Are you sure you want to delete this record? This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    const { error } = await sb
      .from(current)
      .delete()
      .eq("id", row.id);

    if (error) throw error;

    await render();

    alert("Record deleted successfully.");

  } catch (error) {
    console.error("Delete error:", error);

    showError(
      error.message || "Unable to delete record."
    );
  }
}

/* ========================================
   23. MAIN RENDER FUNCTION
======================================== */

async function render() {
  const area = getMainArea();

  try {
    if (current === "dashboard") {
      await renderDashboard(area);
      return;
    }

    if (tables[current]) {
      await renderTable(area, current);
      return;
    }

    current = "dashboard";

    await renderDashboard(area);

  } catch (error) {
    console.error("Render error:", error);

    area.innerHTML = `
      <div class="notice" style="color:#b42318">
        Unable to display this page: ${esc(error.message)}
      </div>
    `;
  }
}

/* ========================================
   24. AUTH STATE
======================================== */

sb.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    user = null;

    if ($("#app")) {
      $("#app").hidden = true;
    }

    if ($("#login-panel")) {
      $("#login-panel").hidden = false;
    }

    showLoginMessage("");
  }

  if (event === "SIGNED_IN" && session?.user) {
    user = session.user;
  }
});

/* ========================================
   25. START APPLICATION
======================================== */

boot();
