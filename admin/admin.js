
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   1. SUPABASE CONFIGURATION
======================================== */

const SUPABASE_URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";
const KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";

const sb = createClient(SUPABASE_URL, KEY);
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
    cols: [
      "customer_no",
      "name",
      "country",
      "email",
      "company_name",
      "whatsapp"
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
      ["notes", "Notes", "textarea"],
      ["memo", "Memo", "textarea"]
    ]
  },

  products: {
    title: "Products",
    cols: [
      "product_code",
      "name",
      "category",
      "is_published",
      "created_at"
    ],
    labels: {
      product_code: "Product ID",
      name: "Product Name",
      category: "Category",
      is_published: "Published",
      created_at: "Upload Date"
    },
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
    cols: [
      "supplier_no",
      "name",
      "country",
      "contact_name",
      "email",
      "status"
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
      ["status", "Status", "select", 1, [
        "potential",
        "active",
        "inactive"
      ]]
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
  },

  documents: {
    title: "Documents",

    cols: [
      "document_no",
      "document_title",
      "customer_name",
      "document_date",
      "currency",
      "total",
      "status"
    ],

    labels: {
      document_no: "Document No.",
      document_title: "Document",
      customer_name: "Customer",
      document_date: "Date",
      currency: "Currency",
      total: "Total",
      status: "Status"
    },

    fields: [
      ["document_type", "Document Type", "select", 1, [
        "QUO",
        "PI",
        "CI",
        "PL"
      ]],
      ["document_title", "Document Title", "text", 1],
      ["customer_id", "Customer", "customer_select"],
      ["customer_name", "Buyer / Customer Name", "text", 1],
      ["document_date", "Document Date", "date", 1],
      ["valid_until", "Valid Until", "date"],
      ["due_date", "Due Date", "date"],
      ["currency", "Currency", "select", 1, [
        "USD",
        "EUR",
        "GBP",
        "AUD",
        "CAD",
        "CNY"
      ]],
      ["status", "Status", "select", 1, [
        "Draft",
        "Sent",
        "Confirmed",
        "Paid",
        "Cancelled"
      ]],
      ["subtotal", "Subtotal", "number"],
      ["discount", "Discount", "number"],
      ["shipping", "Shipping", "number"],
      ["other_charges", "Other Charges", "number"],
      ["total", "Total", "number"],
      ["payment_terms", "Payment Terms", "textarea"],
      ["incoterms", "Incoterms", "text"],
      ["port_of_loading", "Port of Loading", "text"],
      ["destination", "Destination", "text"],
      ["seller_info", "Seller Information (JSON)", "json"],
      ["buyer_info", "Buyer Information (JSON)", "json"],
      ["shipping_info", "Shipping Information (JSON)", "json"],
      ["items", "Product Items (JSON)", "json"],
      ["extra_data", "Additional Information (JSON)", "json"],
      ["remarks", "Remarks", "textarea"]
    ]
  }
};

/* ========================================
   3. GLOBAL STATE
======================================== */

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

  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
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
   FIXED HEADER + SCROLLABLE FORM BODY
======================================== */

function injectModalStyles() {
  if (document.getElementById("zevora-modal-styles")) return;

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
      background:rgba(20,35,28,.48);
      overflow:hidden;
    }

    .zevora-modal-card {
      width:min(720px,100%);
      height:min(860px,calc(100dvh - 40px));
      max-height:calc(100vh - 40px);
      max-height:calc(100dvh - 40px);
      min-height:0;
      display:flex;
      flex-direction:column;
      background:#fff;
      border-radius:20px;
      overflow:hidden;
      box-shadow:0 20px 60px rgba(0,0,0,.18);
      margin:auto;
    }

    .zevora-modal-header {
      flex:0 0 auto;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:16px;
      padding:22px 26px;
      border-bottom:1px solid #e8eee8;
      background:#fff;
    }

    .zevora-modal-header h2 {
      margin:0;
      font-size:21px;
      font-weight:700;
      color:#254536;
    }

    .zevora-modal-card form {
      flex:1 1 auto;
      min-height:0;
      height:0;
      display:flex;
      flex-direction:column;
      overflow:hidden;
    }

    .zevora-modal-body {
      flex:1 1 0;
      min-height:0;
      height:0;
      overflow-y:auto;
      overflow-x:hidden;
      overscroll-behavior-y:contain;
      -webkit-overflow-scrolling:touch;
      touch-action:pan-y;
      padding:24px 26px;
    }

    .zevora-modal-footer {
      flex:0 0 auto;
      display:flex;
      justify-content:flex-end;
      align-items:center;
      gap:12px;
      padding:18px 26px;
      border-top:1px solid #e8eee8;
      background:#fff;
    }

    .z-modal-close,
    .z-modal-cancel,
    .z-modal-save {
      border:0;
      border-radius:10px;
      padding:11px 20px;
      font-size:14px;
      font-weight:600;
      cursor:pointer;
    }

    .z-modal-close {
      padding:6px 10px;
      background:transparent;
      color:#64746a;
      font-size:22px;
    }

    .z-modal-cancel {
      background:#edf2ed;
      color:#40594a;
    }

    .z-modal-save {
      background:#315d46;
      color:#fff;
    }

    .z-modal-save:disabled {
      opacity:.55;
      cursor:not-allowed;
    }

    @media(max-width:600px) {
      .zevora-modal {
        padding:10px;
      }

      .zevora-modal-card {
        width:100%;
        height:calc(100vh - 20px);
        height:calc(100dvh - 20px);
        max-height:calc(100vh - 20px);
        max-height:calc(100dvh - 20px);
        border-radius:16px;
      }

      .zevora-modal-header {
        padding:17px 18px;
      }

      .zevora-modal-body {
        padding:18px;
      }

      .zevora-modal-footer {
        padding:14px 18px;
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
    !SUPABASE_URL ||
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

  // Hide legacy modules.
  document.querySelectorAll(`
    [data-view="customer_inquiries"],
    [data-view="supplier_products"],
    [data-view="quotations"],
    [data-view="quotation_items"]
  `).forEach(item => {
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
        "Your account has no user_profiles record."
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

  // Workspace modules: hide Orders and Documents cards only.
  // The database configurations remain available elsewhere.
  const moduleNames = Object.keys(tables).filter(
    key => !["orders", "documents"].includes(key)
  );

  // Statistics continue to include every configured table.
  const statisticsNames = Object.keys(tables);

  area.innerHTML = `
    <div class="notice">
      Welcome to your ZEVORA operations workspace.
      Manage customers, products and supplier information.
    </div>

    <div class="stats" id="admin-stats">
      <div class="stat">Loading statistics...</div>
    </div>

    <div class="panel" style="margin-top:18px;padding:20px">

      <h2>Workspace modules</h2>

      <p>
        Manage customer relationships, product information
        and supplier records.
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
    statisticsNames.map(async key => {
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

        ${
          tableName === "products"
            ? `
              <input
                type="search"
                id="product-admin-search"
                placeholder="Search Product ID or name..."
                autocomplete="off"
                style="
                  min-width:240px;
                  padding:11px 14px;
                  border:1px solid #dce7de;
                  border-radius:9px;
                  font:inherit;
                  font-size:12px;
                  outline:none;
                "
              >
            `
            : ""
        }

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

    if (tableName === "products") {
      const searchInput = area.querySelector("#product-admin-search");

      searchInput?.addEventListener("input", () => {
        const query = searchInput.value.trim().toLowerCase();

        const filteredRows = currentRows.filter(row => {
          const searchText = [
            row.product_code,
            row.name,
            row.category
          ].join(" ").toLowerCase();

          return searchText.includes(query);
        });

        drawRows(config, filteredRows);
      });
    }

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

  if (!rows || !rows.length) {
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

  const columns = (config.cols || []).filter(key =>
    rows.some(row =>
      Object.prototype.hasOwnProperty.call(row, key)
    )
  );

  const tableHead = columns.map(key => `
    <th>
      ${esc(config.labels?.[key] || key.replaceAll("_", " "))}
    </th>
  `).join("");

  const tableBody = rows.map(row => {
    const cells = columns.map(key => {
      let value = row[key];

      if (key === "created_at" && value) {
        value = dateValue(value);
      } else if (value === null || value === undefined || value === "") {
        value = "—";
      } else if (typeof value === "boolean") {
        value = value ? "Yes" : "No";
      } else if (typeof value === "object") {
        value = JSON.stringify(value);
      }

      return `
        <td>
          ${esc(String(value))}
        </td>
      `;
    }).join("");

    return `
      <tr>

        ${cells}

        <td>
          <div class="zevora-row-actions">

            ${
  current === "documents"
    ? `
      <button
        type="button"
        class="z-btn z-btn-edit"
        data-export-excel="${esc(String(row.id))}"
      >
        ↓ Excel
      </button>

      <button
        type="button"
        class="z-btn z-btn-edit"
        data-export-pdf="${esc(String(row.id))}"
      >
        ↓ PDF
      </button>
    `
    : ""
}

            <button
              type="button"
              class="z-btn z-btn-delete"
              data-delete="${esc(String(row.id))}"
            >
              × Delete
            </button>

          </div>
        </td>

      </tr>
    `;
  }).join("");

  target.innerHTML = `
    <div class="zevora-table-wrap">

      <table class="zevora-table">

        <thead>
          <tr>
            ${tableHead}
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          ${tableBody}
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

    target.querySelectorAll("[data-export-excel]").forEach(button => {
    button.addEventListener("click", async () => {
      const row = rows.find(
        item => String(item.id) === button.dataset.exportExcel
      );

      if (!row) return;

      try {
        button.disabled = true;
        button.textContent = "Exporting...";

        await exportDocumentExcel(row);

      } catch (error) {
        console.error("Excel export error:", error);
        showError(error.message || "Unable to export Excel.");

      } finally {
        button.disabled = false;
        button.textContent = "↓ Excel";
      }
    });
  });

  target.querySelectorAll("[data-export-pdf]").forEach(button => {
    button.addEventListener("click", () => {
      const row = rows.find(
        item => String(item.id) === button.dataset.exportPdf
      );

      if (!row) return;

      try {
        exportDocumentPDF(row);
      } catch (error) {
        console.error("PDF export error:", error);
        showError(error.message || "Unable to export PDF.");
      }
    });
  });

      if (!row) return;

      if (typeof exportDocumentExcel !== "function") {
        alert("Excel export function is not available.");
        return;
      }

      try {
        button.disabled = true;
        button.textContent = "Exporting...";

        await exportDocumentExcel(row);

      } catch (error) {
        console.error("Document export error:", error);

        alert(
          error.message ||
          "Unable to export this document."
        );

      } finally {
        button.disabled = false;
        button.textContent = "↓ Excel";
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

  if (error) {
    console.error("Load customers error:", error);
    throw error;
  }

  return data || [];
}

async function loadForeignOptions(type) {
  if (type === "customer_select") {
    const rows = await loadCustomers();

    return rows.map(row => ({
      id: row.id,
      label:
        `${row.name || "Unnamed customer"}` +
        `${row.email ? " — " + row.email : ""}`
    }));
  }

  return [];
}

/* ========================================
   18. FORM FIELD GENERATOR
======================================== */

function createField(field, value) {
  const [key, label, type, required, options] = field;

  let safeValue = value ?? "";

  if (
    current === "suppliers" &&
    key === "status" &&
    !safeValue
  ) {
    safeValue = "potential";
  }

  if (current === "documents") {
    if (type === "json" && !safeValue) {
      safeValue = key === "items" ? [] : {};
    }

    if (key === "currency" && !safeValue) {
      safeValue = "USD";
    }

    if (key === "status" && !safeValue) {
      safeValue = "Draft";
    }

    if (
      [
        "subtotal",
        "discount",
        "shipping",
        "other_charges",
        "total"
      ].includes(key) &&
      (safeValue === "" || safeValue === null)
    ) {
      safeValue = 0;
    }
  }

  let control = "";

  if (type === "images") {
    const images = Array.isArray(safeValue)
      ? safeValue
      : [];

    control = `
      <input
        type="hidden"
        name="${esc(key)}"
        value="${esc(JSON.stringify(images))}"
      >
    `;

  } else if (type === "json") {
    const jsonText = typeof safeValue === "string"
      ? safeValue
      : JSON.stringify(safeValue, null, 2);

    control = `
      <textarea
        name="${esc(key)}"
        rows="7"
        ${required ? "required" : ""}
        spellcheck="false"
        style="
          width:100%;
          box-sizing:border-box;
          font-family:monospace;
          font-size:12px;
          background:#f7faf7;
        "
      >${esc(jsonText)}</textarea>

      <small style="
        display:block;
        color:#829087;
        margin-top:5px;
      ">
        Enter valid JSON format.
      </small>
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

  } else if (type === "customer_select") {
    control = `
      <select
        name="${esc(key)}"
        data-foreign-select="customer_select"
        data-current-value="${esc(safeValue)}"
        ${required ? "required" : ""}
        style="width:100%;box-sizing:border-box"
      >

        <option value="">
          Loading customers...
        </option>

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
        url: window.URL.createObjectURL(file),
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
        window.URL.revokeObjectURL(item.url);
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

        window.URL.revokeObjectURL(item.url);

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
          window.URL.revokeObjectURL(item.url);
        }
      });
    }
  };
}

/* ========================================
   20B. EXCEL EXPORT
======================================== */

/* ========================================
   20B. DOCUMENT EXPORT
   EXCEL + PDF
======================================== */

function getDocumentTitle(row) {
  if (row.document_title) return row.document_title;

  const type = String(row.document_type || "").toUpperCase();

  const titles = {
    PI: "Proforma Invoice",
    CI: "Commercial Invoice",
    INV: "Invoice",
    PL: "Packing List",
    QUO: "Quotation",
    CT: "Sales Contract"
  };

  return titles[type] || "Business Document";
}

function getDocumentItems(row) {
  return Array.isArray(row.items) ? row.items : [];
}

function getDocumentItemRows(row) {
  return getDocumentItems(row).map((item, index) => ({
    No: index + 1,
    "Product Name": item.name || item.product_name || "",
    Description: item.description || "",
    Specification: item.specification || "",
    Quantity: Number(item.quantity || 0),
    Unit: item.unit || "PCS",
    "Unit Price": Number(item.unit_price || 0),
    Amount: Number(
      item.amount ??
      Number(item.quantity || 0) * Number(item.unit_price || 0)
    )
  }));
}

function getDocumentFilename(row, extension) {
  const base = row.document_no ||
    `${row.document_type || "ZEVORA"}-${row.document_date || ""}`;

  return base.replace(/[^a-zA-Z0-9_-]/g, "_") + extension;
}

async function loadExcelLibrary() {
  if (window.XLSX) return;

  await new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src =
      "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";

    script.onload = resolve;
    script.onerror = () => reject(
      new Error("Unable to load Excel export library.")
    );

    document.head.appendChild(script);
  });
}

async function exportDocumentExcel(row) {
  await loadExcelLibrary();

  const seller = row.seller_info || {};
  const buyer = row.buyer_info || {};
  const shippingInfo = row.shipping_info || {};
  const extra = row.extra_data || {};

  const infoRows = [
    ["Document", getDocumentTitle(row)],
    ["Document No.", row.document_no || ""],
    ["Document Type", row.document_type || ""],
    ["Document Date", row.document_date || ""],
    ["Valid Until", row.valid_until || ""],
    ["Due Date", row.due_date || ""],
    ["Currency", row.currency || "USD"],
    ["Status", row.status || "Draft"],
    [],
    ["Seller Information", ""],
    ...Object.entries(seller),
    [],
    ["Buyer Information", ""],
    ...Object.entries(buyer),
    [],
    ["Shipping Information", ""],
    ...Object.entries(shippingInfo),
    [],
    ["Port of Loading", row.port_of_loading || ""],
    ["Destination", row.destination || ""],
    ["Incoterms", row.incoterms || ""],
    ["Payment Terms", row.payment_terms || ""],
    [],
    ["Subtotal", Number(row.subtotal || 0)],
    ["Discount", Number(row.discount || 0)],
    ["Shipping", Number(row.shipping || 0)],
    ["Other Charges", Number(row.other_charges || 0)],
    ["Total", Number(row.total || 0)],
    [],
    ["Additional Information", ""],
    ...Object.entries(extra),
    [],
    ["Remarks", row.remarks || ""]
  ];

  const workbook = XLSX.utils.book_new();

  const infoSheet = XLSX.utils.aoa_to_sheet(infoRows);
  const itemsSheet = XLSX.utils.json_to_sheet(
    getDocumentItemRows(row)
  );

  infoSheet["!cols"] = [
    { wch: 28 },
    { wch: 48 }
  ];

  itemsSheet["!cols"] = [
    { wch: 8 },
    { wch: 28 },
    { wch: 38 },
    { wch: 28 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
    { wch: 16 }
  ];

  XLSX.utils.book_append_sheet(
    workbook,
    infoSheet,
    "Document"
  );

  XLSX.utils.book_append_sheet(
    workbook,
    itemsSheet,
    "Items"
  );

  XLSX.writeFile(
    workbook,
    getDocumentFilename(row, ".xlsx")
  );
}

function exportDocumentPDF(row) {
  const seller = row.seller_info || {};
  const buyer = row.buyer_info || {};
  const shippingInfo = row.shipping_info || {};
  const extra = row.extra_data || {};
  const items = getDocumentItemRows(row);

  const objectRows = object => Object.entries(object)
    .map(([key, value]) => `
      <tr>
        <th>${esc(fieldLabel(key))}</th>
        <td>${esc(format(value))}</td>
      </tr>
    `).join("");

  const itemRows = items.map(item => `
    <tr>
      <td>${esc(item.No)}</td>
      <td>${esc(item["Product Name"])}</td>
      <td>${esc(item.Description)}</td>
      <td>${esc(item.Specification)}</td>
      <td>${esc(item.Quantity)}</td>
      <td>${esc(item.Unit)}</td>
      <td>${esc(item["Unit Price"])}</td>
      <td>${esc(item.Amount)}</td>
    </tr>
  `).join("");

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    throw new Error(
      "The PDF window was blocked. Please allow pop-ups and try again."
    );
  }

  printWindow.document.open();

  printWindow.document.write(`
    <!doctype html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${esc(getDocumentFilename(row, ""))}</title>

      <style>
        @page {
          size: A4 landscape;
          margin: 14mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          color: #263b30;
          font-family: Arial, sans-serif;
          font-size: 11px;
        }

        h1 {
          margin: 0 0 8px;
          color: #315d46;
          font-size: 25px;
        }

        h2 {
          margin: 20px 0 8px;
          color: #315d46;
          font-size: 14px;
        }

        .document-no {
          color: #65776b;
          margin-bottom: 20px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14px;
        }

        th, td {
          padding: 7px;
          border: 1px solid #dce5dd;
          text-align: left;
          vertical-align: top;
          overflow-wrap: anywhere;
        }

        th {
          background: #f0f5f0;
        }

        .meta th {
          width: 20%;
        }

        .items {
          font-size: 9px;
        }

        .totals {
          width: 42%;
          margin-left: auto;
        }

        .remarks {
          white-space: pre-wrap;
        }

        .print-note {
          margin-top: 24px;
          color: #819087;
          font-size: 9px;
        }

        @media screen {
          body {
            padding: 24px;
          }
        }
      </style>
    </head>

    <body>

      <h1>${esc(getDocumentTitle(row))}</h1>

      <div class="document-no">
        Document No.: <strong>${esc(row.document_no || "—")}</strong>
      </div>

      <table class="meta">
        <tr>
          <th>Customer</th>
          <td>${esc(row.customer_name || buyer.name || "—")}</td>
          <th>Date</th>
          <td>${esc(row.document_date || "—")}</td>
        </tr>
        <tr>
          <th>Currency</th>
          <td>${esc(row.currency || "USD")}</td>
          <th>Status</th>
          <td>${esc(row.status || "Draft")}</td>
        </tr>
        <tr>
          <th>Valid Until</th>
          <td>${esc(row.valid_until || "—")}</td>
          <th>Due Date</th>
          <td>${esc(row.due_date || "—")}</td>
        </tr>
      </table>

      <h2>Seller Information</h2>
      <table>${objectRows(seller) || "<tr><td>—</td></tr>"}</table>

      <h2>Buyer Information</h2>
      <table>${objectRows(buyer) || "<tr><td>—</td></tr>"}</table>

      <h2>Product Items</h2>
      <table class="items">
        <thead>
          <tr>
            <th>No.</th>
            <th>Product</th>
            <th>Description</th>
            <th>Specification</th>
            <th>Qty</th>
            <th>Unit</th>
            <th>Unit Price</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows || '<tr><td colspan="8">No items</td></tr>'}
        </tbody>
      </table>

      <table class="totals">
        <tr><th>Subtotal</th><td>${esc(row.subtotal || 0)} ${esc(row.currency || "USD")}</td></tr>
        <tr><th>Discount</th><td>${esc(row.discount || 0)}</td></tr>
        <tr><th>Shipping</th><td>${esc(row.shipping || 0)}</td></tr>
        <tr><th>Other Charges</th><td>${esc(row.other_charges || 0)}</td></tr>
        <tr><th>Total</th><td><strong>${esc(row.total || 0)} ${esc(row.currency || "USD")}</strong></td></tr>
      </table>

      <h2>Shipping Information</h2>
      <table>
        ${objectRows(shippingInfo)}
        <tr><th>Incoterms</th><td>${esc(row.incoterms || "—")}</td></tr>
        <tr><th>Port of Loading</th><td>${esc(row.port_of_loading || "—")}</td></tr>
        <tr><th>Destination</th><td>${esc(row.destination || "—")}</td></tr>
        <tr><th>Payment Terms</th><td>${esc(row.payment_terms || "—")}</td></tr>
      </table>

      <h2>Additional Information</h2>
      <table>${objectRows(extra) || "<tr><td>—</td></tr>"}</table>

      <h2>Remarks</h2>
      <div class="remarks">${esc(row.remarks || "—")}</div>

      <div class="print-note">
        Generated by ZEVORA China Sourcing
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      <\/script>

    </body>
    </html>
  `);

  printWindow.document.close();
} {
  try {
    await loadExcelLibrary();

    const items = Array.isArray(row.items) ? row.items : [];

    const itemRows = items.map((item, index) => ({
      No: index + 1,
      "Product Name": item.name || item.product_name || "",
      Description: item.description || "",
      Specification: item.specification || "",
      Quantity: Number(item.quantity || 0),
      Unit: item.unit || "PCS",
      "Unit Price": Number(item.unit_price || 0),
      Amount: Number(
        item.amount ??
        Number(item.quantity || 0) * Number(item.unit_price || 0)
      )
    }));

    const infoRows = [
      ["Document Type", row.document_type],
      ["Document No.", row.document_no],
      ["Date", row.document_date],
      ["Valid Until", row.valid_until || ""],
      ["Currency", row.currency],
      ["Status", row.status],
      [],
      ["Seller Information", ""],
      ...Object.entries(row.seller_info || {}),
      [],
      ["Buyer Information", ""],
      ...Object.entries(row.buyer_info || {}),
      [],
      ["Shipping Information", ""],
      ...Object.entries(row.shipping_info || {}),
      [],
      ["Payment Terms", row.payment_terms || ""],
      ["Incoterms", row.incoterms || ""],
      ["Port of Loading", row.port_of_loading || ""],
      ["Destination", row.destination || ""],
      [],
      ["Subtotal", Number(row.subtotal || 0)],
      ["Discount", Number(row.discount || 0)],
      ["Shipping", Number(row.shipping || 0)],
      ["Other Charges", Number(row.other_charges || 0)],
      ["Total", Number(row.total || 0)],
      ["Remarks", row.remarks || ""]
    ];

    const workbook = XLSX.utils.book_new();

    const infoSheet = XLSX.utils.aoa_to_sheet(infoRows);
    const itemsSheet = XLSX.utils.json_to_sheet(itemRows);

    infoSheet["!cols"] = [
      { wch: 25 },
      { wch: 45 }
    ];

    itemsSheet["!cols"] = [
      { wch: 8 },
      { wch: 25 },
      { wch: 35 },
      { wch: 25 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 }
    ];

    XLSX.utils.book_append_sheet(workbook, infoSheet, "Document");
    XLSX.utils.book_append_sheet(workbook, itemsSheet, "Items");

    const filename =
      `${row.document_no || row.document_type || "ZEVORA"}`
      .replace(/[^a-zA-Z0-9_-]/g, "_") + ".xlsx";

    XLSX.writeFile(workbook, filename);

  } catch (error) {
    console.error("Excel export failed:", error);
    throw error;
  }
}
/* ========================================
   20C. DOCUMENT EDITOR
======================================== */

const DOCUMENT_TYPES = {
  PI: {
    type: "INV",
    title: "Proforma Invoice",
    prefix: "INV"
  },
  CI: {
    type: "INV",
    title: "Commercial Invoice",
    prefix: "INV"
  },
  PL: {
    type: "PL",
    title: "Packing List",
    prefix: "PL"
  },
  QUO: {
    type: "QUO",
    title: "Quotation",
    prefix: "QUO"
  },
  CT: {
    type: "CT",
    title: "Sales Contract",
    prefix: "CT"
  }
};

function documentEditorHTML(row) {
  const oldType = String(row?.document_type || "").toUpperCase();

  let selectedType = "PI";

  if (oldType === "CI") selectedType = "CI";
  else if (oldType === "PL") selectedType = "PL";
  else if (oldType === "QUO") selectedType = "QUO";
  else if (oldType === "CT") selectedType = "CT";
  else if (row?.document_title === "Commercial Invoice") selectedType = "CI";
  else if (row?.document_title === "Packing List") selectedType = "PL";
  else if (row?.document_title === "Quotation") selectedType = "QUO";
  else if (row?.document_title === "Sales Contract") selectedType = "CT";

  const seller = row?.seller_info || {};
  const buyer = row?.buyer_info || {};
  const shipping = row?.shipping_info || {};
  const extra = row?.extra_data || {};
  const items = getDocumentItems(row || {});

  const input = (name, label, value = "", type = "text") => `
    <label class="z-doc-field">
      <span>${esc(label)}</span>
      <input
        type="${esc(type)}"
        name="${esc(name)}"
        value="${esc(value ?? "")}"
        ${type === "number" ? 'step="any"' : ""}
      >
    </label>
  `;

  const textarea = (name, label, value = "") => `
    <label class="z-doc-field">
      <span>${esc(label)}</span>
      <textarea name="${esc(name)}" rows="3">${esc(value ?? "")}</textarea>
    </label>
  `;

  const itemRows = items.length ? items : [
    {
      name: "",
      description: "",
      specification: "",
      quantity: 1,
      unit: "PCS",
      unit_price: 0
    }
  ];

  return `
    <style>
      .z-doc-section {
        margin:0 0 22px;
        padding:17px;
        border:1px solid #e3ebe4;
        border-radius:13px;
        background:#fff;
      }

      .z-doc-section h3 {
        margin:0 0 14px;
        color:#315d46;
        font-size:14px;
      }

      .z-doc-grid {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:12px;
      }

      .z-doc-field {
        display:block;
        min-width:0;
        margin-bottom:11px;
      }

      .z-doc-field span {
        display:block;
        margin-bottom:5px;
        color:#52685a;
        font-size:11px;
        font-weight:700;
      }

      .z-doc-field input,
      .z-doc-field textarea,
      .z-doc-field select {
        width:100%;
        min-width:0;
        box-sizing:border-box;
        padding:10px 11px;
        border:1px solid #dce6dd;
        border-radius:8px;
        background:#fbfdfb;
        color:#304638;
        font:inherit;
        font-size:12px;
      }

      .z-doc-items-wrap {
        width:100%;
        overflow-x:auto;
      }

      .z-doc-items {
        width:100%;
        min-width:760px;
        border-collapse:collapse;
      }

      .z-doc-items th,
      .z-doc-items td {
        padding:7px;
        border:1px solid #e5ebe5;
        font-size:11px;
        text-align:left;
      }

      .z-doc-items th {
        background:#f2f7f2;
        color:#52685a;
      }

      .z-doc-items input {
        width:100%;
        min-width:55px;
        box-sizing:border-box;
        padding:7px;
        border:1px solid #e0e8e1;
        border-radius:6px;
        font-size:11px;
      }

      .z-doc-item-remove {
        border:0;
        background:#fff0ed;
        color:#b75b50;
        border-radius:6px;
        padding:6px 9px;
        cursor:pointer;
      }

      .z-doc-add-item {
        margin-top:10px;
        padding:8px 12px;
        border:1px solid #d8e6da;
        border-radius:8px;
        background:#edf6ee;
        color:#39734c;
        font-weight:700;
        cursor:pointer;
      }

      .z-doc-totals {
        max-width:340px;
        margin:16px 0 0 auto;
      }

      .z-doc-totals .z-doc-field {
        display:grid;
        grid-template-columns:1fr 140px;
        align-items:center;
        gap:10px;
      }

      .z-doc-totals .z-doc-field span {
        margin:0;
      }

      .z-doc-total {
        padding:12px;
        border-radius:9px;
        background:#edf6ee;
        color:#315d46;
        text-align:right;
        font-size:17px;
        font-weight:800;
      }

      @media(max-width:600px) {
        .z-doc-grid {
          grid-template-columns:1fr;
          gap:0;
        }

        .z-doc-section {
          padding:13px;
        }
      }
    </style>

    <div class="z-doc-section">
      <h3>Document Setup</h3>

      <div class="z-doc-grid">
        <label class="z-doc-field">
          <span>Document Type *</span>
          <select name="doc_kind" id="doc-kind">
            <option value="PI" ${selectedType === "PI" ? "selected" : ""}>PI — Proforma Invoice</option>
            <option value="CI" ${selectedType === "CI" ? "selected" : ""}>CI — Commercial Invoice</option>
            <option value="PL" ${selectedType === "PL" ? "selected" : ""}>PL — Packing List</option>
            <option value="QUO" ${selectedType === "QUO" ? "selected" : ""}>QUO — Quotation</option>
            <option value="CT" ${selectedType === "CT" ? "selected" : ""}>CT — Sales Contract</option>
          </select>
        </label>

        ${input("document_title", "Document Display Name", row?.document_title || DOCUMENT_TYPES[selectedType].title)}

        ${input("customer_name", "Buyer / Customer Name *", row?.customer_name || "")}
        ${input("document_date", "Document Date *", row?.document_date || new Date().toISOString().slice(0, 10), "date")}
        ${input("valid_until", "Valid Until", row?.valid_until || "", "date")}
        ${input("due_date", "Due Date", row?.due_date || "", "date")}

        <label class="z-doc-field">
          <span>Currency</span>
          <select name="currency">
            ${["USD","EUR","GBP","AUD","CAD","CNY"].map(currency => `
              <option value="${currency}" ${(row?.currency || "USD") === currency ? "selected" : ""}>${currency}</option>
            `).join("")}
          </select>
        </label>

        <label class="z-doc-field">
          <span>Status</span>
          <select name="status">
            ${["Draft","Sent","Confirmed","Paid","Cancelled"].map(status => `
              <option value="${status}" ${(row?.status || "Draft") === status ? "selected" : ""}>${status}</option>
            `).join("")}
          </select>
        </label>
      </div>

      <div id="document-number-preview" style="color:#477d5b;font-size:12px;margin-top:8px">
        ${row?.document_no
          ? `Document No.: ${esc(row.document_no)}`
          : "Document number will be generated automatically when saved."}
      </div>
    </div>

    <div class="z-doc-section">
      <h3>Seller Information</h3>
      <div class="z-doc-grid">
        ${input("seller_company", "Company", seller.company || "")}
        ${input("seller_contact", "Contact Person", seller.contact || "")}
        ${input("seller_email", "Email", seller.email || "", "email")}
        ${input("seller_phone", "Phone", seller.phone || "")}
      </div>
      ${textarea("seller_address", "Address", seller.address || "")}
    </div>

    <div class="z-doc-section">
      <h3>Buyer Information</h3>
      <div class="z-doc-grid">
        ${input("buyer_company", "Company", buyer.company || "")}
        ${input("buyer_contact", "Contact Person", buyer.contact || buyer.name || "")}
        ${input("buyer_email", "Email", buyer.email || "", "email")}
        ${input("buyer_phone", "Phone", buyer.phone || "")}
        ${input("buyer_country", "Country", buyer.country || "")}
      </div>
      ${textarea("buyer_address", "Address", buyer.address || "")}
    </div>

    <div class="z-doc-section">
      <h3>Product Items</h3>

      <div class="z-doc-items-wrap">
        <table class="z-doc-items">
          <thead>
            <tr>
              <th>Product</th>
              <th>Description</th>
              <th>Specification</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Unit Price</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="z-doc-item-body">
            ${itemRows.map(item => `
              <tr>
                <td><input data-item="name" value="${esc(item.name || item.product_name || "")}"></td>
                <td><input data-item="description" value="${esc(item.description || "")}"></td>
                <td><input data-item="specification" value="${esc(item.specification || "")}"></td>
                <td><input data-item="quantity" type="number" min="0" step="any" value="${esc(item.quantity ?? 1)}"></td>
                <td><input data-item="unit" value="${esc(item.unit || "PCS")}"></td>
                <td><input data-item="unit_price" type="number" min="0" step="any" value="${esc(item.unit_price ?? 0)}"></td>
                <td data-item-amount>0</td>
                <td><button type="button" class="z-doc-item-remove">×</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <button type="button" class="z-doc-add-item" id="z-doc-add-item">
        + Add Product
      </button>

      <div class="z-doc-totals">
        ${input("discount", "Discount", row?.discount ?? 0, "number")}
        ${input("shipping", "Shipping", row?.shipping ?? 0, "number")}
        ${input("other_charges", "Other Charges", row?.other_charges ?? 0, "number")}
        <div class="z-doc-total">
          Total: <span id="z-doc-total-value">0.00</span>
        </div>
      </div>
    </div>

    <div class="z-doc-section">
      <h3>Shipping & Terms</h3>
      <div class="z-doc-grid">
        ${input("incoterms", "Incoterms", row?.incoterms || "")}
        ${input("port_of_loading", "Port of Loading", row?.port_of_loading || "")}
        ${input("destination", "Destination", row?.destination || "")}
        ${input("package_count", "Number of Packages", extra.package_count || "", "number")}
        ${input("net_weight", "Net Weight", extra.net_weight || "")}
        ${input("gross_weight", "Gross Weight", extra.gross_weight || "")}
        ${input("payment_terms", "Payment Terms", row?.payment_terms || "")}
      </div>
      ${textarea("shipping_marks", "Shipping Marks", extra.shipping_marks || "")}
      ${textarea("contract_terms", "Contract Terms / Additional Information", extra.contract_terms || "")}
      ${textarea("remarks", "Remarks", row?.remarks || "")}
    </div>
  `;
}

function setupDocumentEditor(modal, row) {
  const form = modal.querySelector("#record-form");
  const body = modal.querySelector("#z-doc-item-body");
  const typeSelect = modal.querySelector("#doc-kind");
  const titleInput = modal.querySelector('[name="document_title"]');

  if (!form || !body || !typeSelect || !titleInput) {
    throw new Error("Document editor could not be initialized.");
  }

  let titleManuallyChanged = Boolean(row?.document_title);

  titleInput.addEventListener("input", () => {
    titleManuallyChanged = true;
  });

  typeSelect.addEventListener("change", () => {
    const type = typeSelect.value;
    if (!titleManuallyChanged) {
      titleInput.value = DOCUMENT_TYPES[type].title;
    }
  });

  function addItem(item = {}) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td><input data-item="name" value="${esc(item.name || "")}"></td>
      <td><input data-item="description" value="${esc(item.description || "")}"></td>
      <td><input data-item="specification" value="${esc(item.specification || "")}"></td>
      <td><input data-item="quantity" type="number" min="0" step="any" value="${esc(item.quantity ?? 1)}"></td>
      <td><input data-item="unit" value="${esc(item.unit || "PCS")}"></td>
      <td><input data-item="unit_price" type="number" min="0" step="any" value="${esc(item.unit_price ?? 0)}"></td>
      <td data-item-amount>0</td>
      <td><button type="button" class="z-doc-item-remove">×</button></td>
    `;

    body.appendChild(tr);
    calculate();
  }

  function calculate() {
    let subtotal = 0;

    body.querySelectorAll("tr").forEach(tr => {
      const quantity = Number(tr.querySelector('[data-item="quantity"]').value || 0);
      const price = Number(tr.querySelector('[data-item="unit_price"]').value || 0);
      const amount = quantity * price;

      tr.querySelector("[data-item-amount]").textContent = amount.toFixed(2);
      subtotal += amount;
    });

    const discount = Number(form.querySelector('[name="discount"]').value || 0);
    const shipping = Number(form.querySelector('[name="shipping"]').value || 0);
    const other = Number(form.querySelector('[name="other_charges"]').value || 0);

    const total = subtotal - discount + shipping + other;

    modal.dataset.documentSubtotal = String(subtotal);
    modal.dataset.documentTotal = String(total);

    const totalElement = modal.querySelector("#z-doc-total-value");
    if (totalElement) totalElement.textContent = total.toFixed(2);
  }

  body.addEventListener("input", calculate);

  body.addEventListener("click", event => {
    const remove = event.target.closest(".z-doc-item-remove");
    if (!remove) return;

    remove.closest("tr").remove();

    if (!body.querySelector("tr")) addItem();

    calculate();
  });

  modal.querySelector("#z-doc-add-item").addEventListener("click", () => {
    addItem();
  });

  ["discount", "shipping", "other_charges"].forEach(name => {
    form.querySelector(`[name="${name}"]`).addEventListener("input", calculate);
  });

  calculate();

  return function buildDocumentData() {
    const data = new FormData(form);
    const selectedType = data.get("doc_kind");
    const typeConfig = DOCUMENT_TYPES[selectedType];

    const items = Array.from(body.querySelectorAll("tr")).map(tr => {
      const get = name => tr.querySelector(`[data-item="${name}"]`).value.trim();

      const quantity = Number(get("quantity") || 0);
      const unitPrice = Number(get("unit_price") || 0);

      return {
        name: get("name"),
        description: get("description"),
        specification: get("specification"),
        quantity,
        unit: get("unit") || "PCS",
        unit_price: unitPrice,
        amount: quantity * unitPrice
      };
    }).filter(item =>
      item.name ||
      item.description ||
      item.quantity ||
      item.unit_price
    );

    const subtotal = Number(modal.dataset.documentSubtotal || 0);
    const discount = Number(data.get("discount") || 0);
    const shippingCost = Number(data.get("shipping") || 0);
    const otherCharges = Number(data.get("other_charges") || 0);

    const total = subtotal - discount + shippingCost + otherCharges;

    const customerName = String(data.get("customer_name") || "").trim();

    if (!customerName) {
      throw new Error("Buyer / Customer Name is required.");
    }

    if (!data.get("document_date")) {
      throw new Error("Document Date is required.");
    }

    return {
      document_type: typeConfig.type,
      document_title: String(data.get("document_title") || typeConfig.title).trim(),
      customer_name: customerName,
      document_date: data.get("document_date"),
      valid_until: data.get("valid_until") || null,
      due_date: data.get("due_date") || null,
      currency: data.get("currency") || "USD",
      status: data.get("status") || "Draft",
      subtotal,
      discount,
      shipping: shippingCost,
      other_charges: otherCharges,
      total,
      payment_terms: data.get("payment_terms") || null,
      incoterms: data.get("incoterms") || null,
      port_of_loading: data.get("port_of_loading") || null,
      destination: data.get("destination") || null,

      seller_info: {
        company: data.get("seller_company") || "",
        contact: data.get("seller_contact") || "",
        email: data.get("seller_email") || "",
        phone: data.get("seller_phone") || "",
        address: data.get("seller_address") || ""
      },

      buyer_info: {
        company: data.get("buyer_company") || "",
        contact: data.get("buyer_contact") || "",
        name: customerName,
        email: data.get("buyer_email") || "",
        phone: data.get("buyer_phone") || "",
        country: data.get("buyer_country") || "",
        address: data.get("buyer_address") || ""
      },

      shipping_info: {
        incoterms: data.get("incoterms") || "",
        port_of_loading: data.get("port_of_loading") || "",
        destination: data.get("destination") || ""
      },

      items,

      extra_data: {
        package_count: data.get("package_count") || "",
        net_weight: data.get("net_weight") || "",
        gross_weight: data.get("gross_weight") || "",
        shipping_marks: data.get("shipping_marks") || "",
        contract_terms: data.get("contract_terms") || ""
      },

      remarks: data.get("remarks") || null
    };
  };
}

/* ========================================
   21. EDITOR MODAL
======================================== */

async function openEditor(row, config) {
  const tableName = current;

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

          ${
            tableName === "documents"
              ? `
                <div style="
                  padding:12px 14px;
                  margin-bottom:18px;
                  border-radius:10px;
                  background:#edf6ee;
                  color:#477d5b;
                  font-size:12px;
                ">
                  ${
                    row
                      ? `Document No.: <strong>${esc(row.document_no || "—")}</strong>`
                      : "Document number will be generated automatically after saving."
                  }
                </div>
              `
              : ""
          }

          ${
  tableName === "documents"
    ? documentEditorHTML(row)
    : config.fields.map(field =>
        createField(field, row?.[field[0]])
      ).join("")
}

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

  const modalBody = modal.querySelector(".zevora-modal-body");

  if (modalBody) {
    modalBody.scrollTop = 0;
  }

  let imageManager = null;
let buildDocumentData = null;
let closed = false;

if (tableName === "products") {
  imageManager = setupProductImageManager(modal, row);
}

if (tableName === "documents") {
  buildDocumentData = setupDocumentEditor(modal, row);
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
    ).filter(element => element.offsetParent !== null);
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

    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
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

  await populateForeignSelects(modal);

  if (closed || !document.body.contains(modal)) {
    return;
  }

  const firstInput = getFocusableElements()[0];

  if (firstInput) {
    firstInput.focus();
  }

  recordForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSaving || closed) return;

    isSaving = true;

    const saveButton = modal.querySelector("#save-record");
    const originalText = saveButton?.textContent || "Save";

    setButtonLoading(
      saveButton,
      true,
      originalText
    );

    cancelButton.disabled = true;
    closeButton.disabled = true;

    try {
      const formData = new FormData(recordForm);
const obj = {};

if (tableName === "documents") {
  Object.assign(obj, buildDocumentData());
}

if (tableName !== "documents") {
  for (const field of config.fields) {
        const [key, label, type] = field;

        if (type === "checkbox") {
          obj[key] = formData.has(key);
          continue;
        }

        let value = formData.get(key);

        if (type === "images") {
          try {
            const parsed = JSON.parse(value || "[]");

            obj[key] = Array.isArray(parsed)
              ? parsed
              : [];

          } catch {
            obj[key] = [];
          }

          continue;
        }

        if (type === "json") {
          const defaultValue = key === "items" ? [] : {};

          if (value === null || value.trim() === "") {
            obj[key] = defaultValue;
            continue;
          }

          try {
            obj[key] = JSON.parse(value);

          } catch {
            throw new Error(
              `${label}: Invalid JSON format.`
            );
          }

          if (
            obj[key] === null ||
            typeof obj[key] !== "object"
          ) {
            throw new Error(
              `${label}: Please enter a valid JSON object or array.`
            );
          }

          if (key === "items" && !Array.isArray(obj[key])) {
            throw new Error(
              "Product Items must be a JSON array."
            );
          }

          if (
            key !== "items" &&
            Array.isArray(obj[key])
          ) {
            throw new Error(
              `${label} must be a JSON object, not an array.`
            );
          }

          continue;
        }

        if (value === null || value.trim() === "") {
          if (
            tableName === "suppliers" &&
            key === "status"
          ) {
            obj[key] = "potential";
            continue;
          }

          if (tableName === "documents") {
            if (
              [
                "subtotal",
                "discount",
                "shipping",
                "other_charges",
                "total"
              ].includes(key)
            ) {
              obj[key] = 0;
              continue;
            }

            if (key === "currency") {
              obj[key] = "USD";
              continue;
            }

            if (key === "status") {
              obj[key] = "Draft";
              continue;
            }
          }

          if (type === "number") {
            obj[key] = null;
            continue;
          }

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

          obj[key] = value;
          continue;
        }

        obj[key] = value;
      }}

      if (tableName === "products" && imageManager) {
        await imageManager.upload();

        const imageInput = recordForm.querySelector(
          '[name="images"]'
        );

        obj.images = JSON.parse(
          imageInput?.value || "[]"
        );
      }

      // Supabase generates document_no automatically.
      if (tableName === "documents") {
        delete obj.document_no;
      }

      // Database generates supplier_no automatically.
      if (tableName === "suppliers") {
        delete obj.supplier_no;
      }

      // Database generates customer_no automatically.
      if (tableName === "customers") {
        delete obj.customer_no;
      }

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

        cancelButton.disabled = false;
        closeButton.disabled = false;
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
