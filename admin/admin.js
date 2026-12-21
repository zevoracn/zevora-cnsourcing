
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
      ["quote_no", "Quote number", "text", 1],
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
        supplier records, quotations and orders from one place.
      </p>
    </div>
  `;

  const results = await Promise.all(
    Object.keys(tables).map(async tableName => {
      const { count, error } = await sb
        .from(tableName)
        .select("*", {
          count: "exact",
          head: true
        });

      return {
        name: tables[tableName].title,
        count,
        error
      };
    })
  );

  const stats = $("#stats");

  if (!stats) return;

  stats.innerHTML = results.map(item => `
    <div class="stat">
      <small>${esc(item.name)}</small>
      <strong>
        ${item.error ? "Error" : Number(item.count ?? 0)}
      </strong>
      ${item.error
        ? `<small>${esc(item.error.message)}</small>`
        : ""
      }
    </div>
  `).join("");
}


/* ========================================
   12. MAIN RENDER
======================================== */

async function render() {
  const area = $("#view-content");
  const title = $("#view-title");

  if (!area || !title) return;

  title.textContent =
    current === "dashboard"
      ? "Dashboard"
      : tables[current]?.title || current;

  if (current === "dashboard") {
    await renderDashboard(area);
    return;
  }

  const cfg = tables[current];

  if (!cfg) return;

  area.innerHTML = `
    <div class="data-panel">
      <div class="panel-head">
        <h2>${esc(cfg.title)}</h2>

        <div class="toolbar">
          <input
            id="search"
            type="search"
            placeholder="Search loaded records"
          >

          <button class="small-btn" id="add" type="button">
            + Add new
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              ${cfg.cols.map(col => `
                <th>${esc(fieldLabel(col))}</th>
              `).join("")}
              <th>Actions</th>
            </tr>
          </thead>

          <tbody id="rows">
            <tr>
              <td colspan="${cfg.cols.length + 1}">
                Loading...
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  let query = sb.from(current).select("*");

  if (current === "customer_inquiries") {
    query = sb
      .from("customer_inquiries")
      .select(`
        *,
        customer:customers (
          name,
          email,
          country
        )
      `);
  }

  const { data, error } = await query.limit(250);

  if (error) {
    $("#rows").innerHTML = `
      <tr>
        <td colspan="${cfg.cols.length + 1}">
          ${esc(error.message)}
        </td>
      </tr>
    `;
    return;
  }

  currentRows = (data || []).map(row => ({
    ...row,
    customer_name: row.customer?.name || "—",
    customer_email: row.customer?.email || "—",
    customer_country: row.customer?.country || "—"
  }));

  currentRows.sort((a, b) => {
    return String(b.created_at || "").localeCompare(
      String(a.created_at || "")
    );
  });

  drawRows(currentRows, cfg);

  $("#search").addEventListener("input", event => {
    const searchText = event.target.value.trim().toLowerCase();

    const filtered = currentRows.filter(row =>
      cfg.cols.some(col =>
        String(row[col] ?? "").toLowerCase().includes(searchText)
      )
    );

    drawRows(filtered, cfg);
  });

  $("#add").addEventListener("click", () => {
    openEditor(null, cfg);
  });

  $("#rows").addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-del]");

    if (editButton) {
      const row = currentRows.find(
        item => String(item.id) === editButton.dataset.edit
      );

      if (row) openEditor(row, cfg);
    }

    if (deleteButton) {
      removeRow(deleteButton.dataset.del);
    }
  });
}


/* ========================================
   13. DRAW TABLE ROWS
======================================== */

function drawRows(rows, cfg) {
  const tbody = $("#rows");

  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${cfg.cols.length + 1}">
          No records found.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = rows.map(row => `
    <tr>
      ${cfg.cols.map(col => `
        <td>${esc(format(row[col]))}</td>
      `).join("")}

      <td>
        <button
          class="small-btn"
          type="button"
          data-edit="${esc(row.id)}"
        >
          Edit
        </button>

        <button
          class="small-btn"
          type="button"
          data-del="${esc(row.id)}"
        >
          Delete
        </button>
      </td>
    </tr>
  `).join("");
}


/* ========================================
   14. ADD / EDIT RECORD
======================================== */

async function openEditor(row, cfg) {
  const modal = document.createElement("div");
  modal.className = "modal";

  let customers = [];

  if (cfg.fields.some(field => field[2] === "customer_select")) {
    const { data, error } = await sb
      .from("customers")
      .select("id, name, email")
      .order("name", { ascending: true })
      .limit(500);

    if (error) {
      showError("Unable to load customers: " + error.message);
      return;
    }

    customers = data || [];
  }

  const fieldsHTML = cfg.fields.map(field => {
    const [key, label, type, required, options] = field;
    const value = row?.[key] ?? "";

    // Customer dropdown.
    if (type === "customer_select") {
      return `
        <label class="wide">
          ${esc(label)}

          <select
            name="${esc(key)}"
            ${required ? "required" : ""}
          >
            <option value="">Select a customer</option>

            ${customers.map(customer => `
              <option
                value="${esc(customer.id)}"
                ${String(value) === String(customer.id) ? "selected" : ""}
              >
                ${esc(customer.name || "Unnamed customer")}
                — ${esc(customer.email || "No email")}
              </option>
            `).join("")}
          </select>
        </label>
      `;
    }

    // Checkbox.
    if (type === "checkbox") {
      return `
        <label class="wide">
          <span>${esc(label)}</span>
          <input
            name="${esc(key)}"
            type="checkbox"
            ${value ? "checked" : ""}
          >
        </label>
      `;
    }

    // Select.
    if (type === "select") {
      return `
        <label>
          ${esc(label)}

          <select
            name="${esc(key)}"
            ${required ? "required" : ""}
          >
            ${options.map(option => `
              <option
                value="${esc(option)}"
                ${String(value) === option ? "selected" : ""}
              >
                ${esc(option)}
              </option>
            `).join("")}
          </select>
        </label>
      `;
    }

    // Product images: URL input + file upload + preview.
    if (key === "images" && type === "textarea") {
      const imageUrls = Array.isArray(value) ? value : [];

      const previews = imageUrls.map(url => `
        <div style="
          width:90px;
          border:1px solid #e2e8e3;
          border-radius:8px;
          overflow:hidden;
          background:#fff;
        ">
          <img
            src="${esc(url)}"
            alt="Product image"
            loading="lazy"
            style="
              width:100%;
              height:76px;
              object-fit:cover;
              display:block;
            "
            onerror="this.style.display='none'"
          >
        </div>
      `).join("");

      return `
        <div class="wide" style="display:flex;flex-direction:column;gap:10px">

          <label for="product-image-urls">
            ${esc(label)}
          </label>

          <textarea
            id="product-image-urls"
            name="images"
            rows="4"
            placeholder="Paste image URLs here, one per line."
          >${esc(imageUrls.join("\n"))}</textarea>

          <div style="
            padding:16px;
            background:#f1f5ef;
            border:1px dashed #9ab5a0;
            border-radius:12px;
          ">

            <strong>Upload Product Images</strong>

            <p style="
              font-size:13px;
              color:#68796d;
              margin:6px 0 12px;
            ">
              Select images from your computer.
              Multiple images are supported.
            </p>

            <input
              type="file"
              data-product-images
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              style="max-width:100%"
            >

            <p style="
              font-size:12px;
              color:#68796d;
              margin-top:8px;
            ">
              JPG, PNG, WEBP, GIF or AVIF. Maximum 6 MB per image.
            </p>

            <p
              data-upload-status
              style="font-size:13px;color:#477b56;margin:8px 0 0"
              aria-live="polite"
            ></p>

            <div
              data-new-image-preview
              style="
                display:flex;
                flex-wrap:wrap;
                gap:8px;
                margin-top:12px;
              "
            ></div>
          </div>

          <div>
            <strong style="font-size:13px">
              Existing Product Images
            </strong>

            <div style="
              display:flex;
              flex-wrap:wrap;
              gap:8px;
              margin-top:10px;
            ">
              ${previews || `
                <span style="font-size:13px;color:#89948b">
                  No existing images.
                </span>
              `}
            </div>
          </div>
        </div>
      `;
    }

    // Other textareas.
    if (type === "textarea") {
      return `
        <label class="wide">
          ${esc(label)}

          <textarea
            name="${esc(key)}"
            rows="3"
            ${required ? "required" : ""}
          >${esc(value)}</textarea>
        </label>
      `;
    }

    // Standard input.
    return `
      <label>
        ${esc(label)}

        <input
          name="${esc(key)}"
          type="${esc(type)}"
          value="${esc(value)}"
          ${required ? "required" : ""}
          ${type === "number" ? 'step="any"' : ""}
        >
      </label>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card">
      <h2>${row ? "Edit" : "Add"} ${esc(cfg.title)}</h2>

      <form class="modal-form">
        ${fieldsHTML}
      </form>

      <div class="modal-actions">
        <button
          class="small-btn"
          type="button"
          data-cancel
        >
          Cancel
        </button>

        <button
          class="btn btn-orange"
          type="button"
          data-save
        >
          Save record
        </button>
      </div>

      <p
        class="form-message"
        id="modal-message"
        aria-live="polite"
      ></p>
    </div>
  `;

  document.body.append(modal);

  const form = modal.querySelector("form");
  const saveButton = modal.querySelector("[data-save]");
  const message = modal.querySelector("#modal-message");

  // Image selection preview.
  const fileInput = form.querySelector("[data-product-images]");
  const newPreview = form.querySelector("[data-new-image-preview]");
  const uploadStatus = form.querySelector("[data-upload-status]");

  if (fileInput && newPreview) {
    fileInput.addEventListener("change", () => {
      newPreview.innerHTML = "";
      uploadStatus.textContent = "";

      const files = Array.from(fileInput.files || []);

      for (const file of files) {
        const wrapper = document.createElement("div");

        wrapper.style.cssText = `
          width:90px;
          border:1px solid #e2e8e3;
          border-radius:8px;
          overflow:hidden;
          background:#fff;
        `;

        const img = document.createElement("img");
        img.alt = file.name;
        img.style.cssText = `
          width:100%;
          height:76px;
          object-fit:cover;
          display:block;
        `;

        const name = document.createElement("div");
        name.textContent = file.name;
        name.title = file.name;
        name.style.cssText = `
          padding:5px;
          font-size:10px;
          overflow:hidden;
          text-overflow:ellipsis;
          white-space:nowrap;
        `;

        const objectUrl = URL.createObjectURL(file);
        img.src = objectUrl;

        img.onload = () => URL.revokeObjectURL(objectUrl);

        wrapper.append(img, name);
        newPreview.append(wrapper);
      }

      if (files.length > 0) {
        uploadStatus.textContent =
          `${files.length} image(s) selected. They will upload when you save.`;
      }
    });
  }

  modal.querySelector("[data-cancel]").onclick = () => {
    modal.remove();
  };

  saveButton.onclick = async () => {
    if (isSaving) return;
    if (!form.reportValidity()) return;

    isSaving = true;
    setButtonLoading(saveButton, true, "Save record");
    message.textContent = "";

    try {
      const obj = {};

      for (const field of cfg.fields) {
        const [key, label, type] = field;
        const element = form.elements[key];

        if (!element) continue;

        if (type === "checkbox") {
          obj[key] = element.checked;
          continue;
        }

        const value = element.value.trim();

        if (type === "number") {
          obj[key] = value === "" ? null : Number(value);

          if (
            obj[key] !== null &&
            !Number.isFinite(obj[key])
          ) {
            throw new Error(`${label} must be a valid number.`);
          }

          continue;
        }

        // Product image URLs and uploaded files.
        if (key === "images") {
          const manualUrls = value
            ? value
                .split("\n")
                .map(item => item.trim())
                .filter(Boolean)
            : [];

          const selectedFiles = Array.from(
            form.querySelector("[data-product-images]")?.files || []
          );

          let uploadedUrls = [];

          if (selectedFiles.length > 0) {
            const status = form.querySelector("[data-upload-status]");

            if (status) {
              status.textContent = "Uploading images...";
            }

            uploadedUrls = await uploadProductImages(selectedFiles);

            if (status) {
              status.textContent =
                `${uploadedUrls.length} image(s) uploaded successfully.`;
            }
          }

          // Remove duplicate URLs while preserving order.
          obj.images = [
            ...new Set([...manualUrls, ...uploadedUrls])
          ];

          continue;
        }

        obj[key] = value === "" ? null : value;
      }

      // Generate product slug when empty.
      // Manual slug takes priority.
      if (current === "products") {
        const manualSlug = String(obj.slug || "").trim();

        obj.slug = manualSlug || String(obj.name || "")
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
      }

      let result;

      if (row) {
        result = await sb
          .from(current)
          .update(obj)
          .eq("id", row.id);
      } else {
        result = await sb
          .from(current)
          .insert(obj);
      }

      if (result.error) throw result.error;

      modal.remove();
      await render();

    } catch (error) {
      console.error("Save record error:", error);

      message.textContent =
        error.message || "Unable to save record.";

    } finally {
      isSaving = false;

      if (modal.isConnected) {
        setButtonLoading(saveButton, false, "Save record");
      }
    }
  };
}


/* ========================================
   15. DELETE RECORD
======================================== */

async function removeRow(id) {
  if (!id) return;

  if (
    !confirm(
      "Are you sure you want to delete this record?\n\nThis action cannot be undone."
    )
  ) {
    return;
  }

  try {
    const { error } = await sb
      .from(current)
      .delete()
      .eq("id", id);

    if (error) throw error;

    await render();

  } catch (error) {
    console.error("Delete record error:", error);
    showError(error.message || "Unable to delete record.");
  }
}


/* ========================================
   16. AUTH STATE CHANGES
======================================== */

sb.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    user = null;

    $("#app").hidden = true;
    $("#login-panel").hidden = false;
  }
});


/* ========================================
   17. START APPLICATION
======================================== */

boot();
