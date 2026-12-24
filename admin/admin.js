
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   ZEVORA ADMIN
   Modules: Dashboard / Customers / Products / Suppliers
======================================== */

const SUPABASE_URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";
const SUPABASE_KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";

const STORAGE_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
]);

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ========================================
   1. MODULE CONFIGURATION
======================================== */

const MODULES = {
  customers: {
    title: "Customers",
    subtitle: "Manage buyer contacts and company information.",
    columns: [
      "customer_no",
      "name",
      "company_name",
      "country",
      "email",
      "whatsapp"
    ],
    fields: [
      ["name", "Customer name", "text", true],
      ["country", "Country", "text", true],
      ["email", "Email", "email", true],
      ["company_name", "Company name", "text"],
      ["whatsapp", "WhatsApp", "text"],
      ["wechat", "WeChat", "text"],
      ["phone", "Phone", "text"],
      ["address", "Address", "textarea"],
      ["website", "Website", "url"],
      ["notes", "Notes", "textarea"],
      ["memo", "Internal memo", "textarea"]
    ]
  },

  products: {
    title: "Products",
    subtitle: "Maintain your outdoor product catalogue and supplier relationships.",
    columns: [
      "product_code",
      "name",
      "category",
      "is_published",
      "created_at"
    ],
    fields: [
      ["name", "Product name", "text", true],
      ["slug", "Slug (optional)", "text"],
      [
        "category",
        "Category",
        "select",
        true,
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
      ["description", "Short description", "textarea"],
      ["specifications", "Specifications", "textarea"],
      ["materials", "Materials", "text"],
      ["available_options", "Available options", "textarea"],
      ["internal_notes", "Internal Notes (Admin Only)", "textarea"],
      ["is_published", "Publish on website", "checkbox"]
    ]
  },

  suppliers: {
    title: "Suppliers",
    subtitle: "Keep factory contacts and sourcing notes in one place.",
    columns: [
      "supplier_no",
      "name",
      "country",
      "contact_name",
      "email",
      "status"
    ],
    fields: [
      ["name", "Supplier / factory name", "text", true],
      ["country", "Country", "text"],
      ["contact_name", "Contact person", "text"],
      ["email", "Email", "email"],
      ["whatsapp", "WhatsApp", "text"],
      ["wechat", "WeChat", "text"],
      ["phone", "Phone", "text"],
      ["address", "Address", "textarea"],
      ["website", "Website", "url"],
      [
        "status",
        "Status",
        "select",
        true,
        ["potential", "active", "inactive"]
      ],
      ["notes", "Notes", "textarea"]
    ]
  }
};

/* ========================================
   2. GLOBAL STATE
======================================== */

let currentView = "dashboard";
let signedInUser = null;
let currentProfile = null;
let activeRows = [];
let isSaving = false;
let toastTimer = null;

/* ========================================
   3. GENERAL HELPERS
======================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatDate(value, includeTime = false) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return escapeHTML(value);
  }

  return new Intl.DateTimeFormat(
    "en-GB",
    includeTime
      ? {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }
      : {
          day: "2-digit",
          month: "short",
          year: "numeric"
        }
  ).format(date);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function showToast(message, isError = false) {
  let node = $("#zv-toast");

  if (!node) {
    node = document.createElement("div");
    node.id = "zv-toast";

    node.style.cssText = `
      position:fixed;
      right:22px;
      bottom:22px;
      z-index:999;
      max-width:min(420px,calc(100vw - 32px));
      padding:13px 16px;
      border-radius:11px;
      background:#315f4b;
      color:#fff;
      font:600 12px Arial,sans-serif;
      box-shadow:0 12px 35px #1b342633;
    `;

    document.body.append(node);
  }

  node.style.background = isError ? "#a94438" : "#315f4b";
  node.textContent = message;
  node.hidden = false;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    node.hidden = true;
  }, 3600);
}

function setLoginMessage(message, isError = true) {
  const node = $("#login-message");

  if (!node) return;

  node.textContent = message;
  node.style.color = isError ? "#b64d3e" : "#4f8f78";
}

function setLoading(container, message = "Loading workspace…") {
  container.innerHTML = `
    <div class="zv-loading">
      ${escapeHTML(message)}
    </div>
  `;
}

function setButtonBusy(button, busy, label = "Saving…") {
  if (!button) return;

  if (busy) {
    if (!button.dataset.originalLabel) {
      button.dataset.originalLabel = button.textContent;
    }

    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent =
      button.dataset.originalLabel || button.textContent;

    button.disabled = false;
    delete button.dataset.originalLabel;
  }
}

function setApplicationVisible(isVisible) {
  $("#login-panel").hidden = isVisible;
  $("#app").hidden = !isVisible;
}

function getModuleSingular(module) {
  const names = {
    customers: "Customer",
    products: "Product",
    suppliers: "Supplier"
  };

  return names[module] || module;
}

/* ========================================
   4. AUTHENTICATION
======================================== */

async function getProfile(user) {
  const { data, error } = await sb
    .from("user_profiles")
    .select("id,full_name,role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!data || !["admin", "staff"].includes(data.role)) {
    throw new Error(
      "Your account does not have ZEVORA workspace access. Ask an administrator to check your user profile."
    );
  }

  return data;
}

async function enterWorkspace(user) {
  signedInUser = user;

  try {
    currentProfile = await getProfile(user);

    $("#user-email").textContent = user.email || "";

    $("#sidebar-user-name").textContent =
      currentProfile.full_name ||
      user.email ||
      "ZEVORA Team";

    $("#sidebar-user-role").textContent = currentProfile.role;

    setApplicationVisible(true);

    await navigateTo("dashboard");

  } catch (error) {
    console.error("Workspace access error:", error);

    await sb.auth.signOut();

    setApplicationVisible(false);

    setLoginMessage(
      error.message || "Unable to open workspace."
    );
  }
}

async function boot() {
  $("#login-form").addEventListener("submit", async event => {
    event.preventDefault();

    const form = event.currentTarget;
    const button = $("button[type='submit']", form);
    const values = new FormData(form);

    setButtonBusy(button, true, "Signing in…");
    setLoginMessage("");

    try {
      const { data, error } = await sb.auth.signInWithPassword({
        email: values.get("email"),
        password: values.get("password")
      });

      if (error) throw error;

      await enterWorkspace(data.user);

    } catch (error) {
      setLoginMessage(error.message || "Sign in failed.");

    } finally {
      setButtonBusy(button, false);
    }
  });

  $("#sign-out").addEventListener("click", async () => {
    const { error } = await sb.auth.signOut();

    if (error) {
      showToast(error.message, true);
      return;
    }

    signedInUser = null;
    currentProfile = null;

    setApplicationVisible(false);
    setLoginMessage("You have signed out.", false);
  });

  $("#side-nav").addEventListener("click", event => {
    const button = event.target.closest("[data-view]");

    if (button) {
      navigateTo(button.dataset.view);
    }
  });

  const { data } = await sb.auth.getSession();

  if (data.session?.user) {
    await enterWorkspace(data.session.user);
  } else {
    setApplicationVisible(false);
  }

  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      signedInUser = null;
      currentProfile = null;
      setApplicationVisible(false);
    }
  });
}

/* ========================================
   5. NAVIGATION
======================================== */

async function navigateTo(view) {
  const allowedViews = [
    "dashboard",
    "customers",
    "products",
    "suppliers"
  ];

  currentView = allowedViews.includes(view)
    ? view
    : "dashboard";

  $$("#side-nav [data-view]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === currentView
    );
  });

  $("#view-title").textContent =
    currentView === "dashboard"
      ? "Overview"
      : MODULES[currentView].title;

  const area = $("#view-content");

  setLoading(area);

  try {
    if (currentView === "dashboard") {
      await renderDashboard(area);
    } else {
      await renderModule(area, currentView);
    }

  } catch (error) {
    console.error("Page render error:", error);

    area.innerHTML = `
      <div class="zv-error">
        ${escapeHTML(error.message || "Unable to load this page.")}
      </div>
    `;
  }
}

/* ========================================
   6. DASHBOARD
======================================== */

async function getCount(table) {
  const { count, error } = await sb
    .from(table)
    .select("id", {
      count: "exact",
      head: true
    });

  if (error) throw error;

  return count || 0;
}

async function renderDashboard(area) {
  const [customers, products, suppliers] = await Promise.all([
    getCount("customers"),
    getCount("products"),
    getCount("suppliers")
  ]);

  const cards = [
    ["Customers", customers, "◎", "Buyer records"],
    ["Products", products, "▦", "Catalogue entries"],
    ["Suppliers", suppliers, "▤", "Factory contacts"]
  ];

  area.innerHTML = `
    <div class="zv-page-intro">
      <div>
        <h2>Good business starts with a clear overview.</h2>
        <p>Your sourcing workspace at a glance.</p>
      </div>
    </div>

    <div class="zv-stats">
      ${cards.map(card => `
        <article class="zv-stat">
          <div class="zv-stat-top">
            <span>${card[0]}</span>
            <span class="zv-stat-icon">${card[2]}</span>
          </div>

          <strong>${card[1]}</strong>
          <small>${card[3]}</small>
        </article>
      `).join("")}
    </div>

    <div class="zv-panel">
      <div class="zv-panel-head">
        <div>
          <h3>Workspace shortcuts</h3>
          <p>Open the area you want to manage.</p>
        </div>
      </div>

      <div class="zv-shortcuts">
        ${[
          [
            "customers",
            "Customers",
            "Maintain buyer contacts and company details."
          ],
          [
            "products",
            "Products",
            "Update product descriptions, images and supplier links."
          ],
          [
            "suppliers",
            "Suppliers",
            "Keep factory contacts and sourcing notes."
          ]
        ].map(item => `
          <button
            class="zv-shortcut"
            type="button"
            data-shortcut="${item[0]}"
          >
            <span>
              <strong>${item[1]}</strong>
              <small>${item[2]}</small>
            </span>
            <b>↗</b>
          </button>
        `).join("")}
      </div>
    </div>
  `;

  $$("[data-shortcut]", area).forEach(button => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.shortcut);
    });
  });
}

/* ========================================
   7. TABLE DISPLAY
======================================== */

function displayCell(table, key, row) {
  const value = row[key];

  if (key === "is_published") {
    return `
      <span class="zv-badge ${value ? "" : "zv-badge-muted"}">
        ${value ? "Published" : "Draft"}
      </span>
    `;
  }

  if (key === "status") {
    const active = String(value).toLowerCase() === "active";

    return `
      <span class="zv-badge ${active ? "" : "zv-badge-orange"}">
        ${escapeHTML(value || "—")}
      </span>
    `;
  }

  if (key === "created_at" || key === "updated_at") {
    return escapeHTML(formatDate(value));
  }

  if (
    key === "product_code" ||
    key === "customer_no" ||
    key === "supplier_no"
  ) {
    return `
      <span class="zv-cell-main">
        ${escapeHTML(value || "—")}
      </span>
    `;
  }

  if (key === "name") {
    return `
      <span class="zv-cell-main">
        ${escapeHTML(value || "—")}
      </span>
    `;
  }

  return escapeHTML(value || "—");
}

function actionButtons(row) {
  const id = escapeHTML(row.id);

  return `
    <div class="zv-row-actions">
      <button
        class="zv-icon-btn"
        data-action="edit"
        data-id="${id}"
        type="button"
      >Edit</button>

      <button
        class="zv-icon-btn"
        data-action="delete"
        data-id="${id}"
        type="button"
      >Delete</button>
    </div>
  `;
}

function renderModuleRows(rows, config, module) {
  if (!rows.length) {
    return `
      <tr>
        <td colspan="${config.columns.length + 1}">
          <div class="zv-empty">
            <strong>No records yet</strong>
            Add your first
            ${escapeHTML(config.title.toLowerCase().replace(/s$/, ""))}
            record to get started.
          </div>
        </td>
      </tr>
    `;
  }

  return rows.map(row => `
    <tr>
      ${config.columns.map(key => `
        <td>${displayCell(module, key, row)}</td>
      `).join("")}

      <td>${actionButtons(row)}</td>
    </tr>
  `).join("");
}

async function renderModule(area, module) {
  const config = MODULES[module];

  const { data, error } = await sb
    .from(module)
    .select("*")
    .order("created_at", {
      ascending: false
    })
    .limit(500);

  if (error) throw error;

  activeRows = data || [];

  const headers = config.columns
    .map(key => `
      <th>${escapeHTML(key.replaceAll("_", " "))}</th>
    `)
    .join("");

  area.innerHTML = `
    <div class="zv-page-intro">
      <div>
        <h2>${escapeHTML(config.title)}</h2>
        <p>${escapeHTML(config.subtitle)}</p>
      </div>

      <div class="zv-toolbar">
        <input
          id="module-search"
          type="search"
          placeholder="Search ${escapeHTML(config.title.toLowerCase())}…"
        >

        <button
          class="zv-btn zv-btn-primary"
          id="add-record"
          type="button"
        >
          ＋ Add ${escapeHTML(getModuleSingular(module))}
        </button>
      </div>
    </div>

    <div class="zv-panel">
      <div class="zv-panel-head">
        <div>
          <h3>${activeRows.length} records</h3>
          <p>Most recently updated records appear first.</p>
        </div>
      </div>

      <div class="zv-table-wrap">
        <table class="zv-table">
          <thead>
            <tr>
              ${headers}
              <th>Actions</th>
            </tr>
          </thead>

          <tbody id="module-rows">
            ${renderModuleRows(activeRows, config, module)}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $("#add-record", area).addEventListener("click", () => {
    openModuleEditor(module, null);
  });

  $("#module-search", area).addEventListener("input", event => {
    const term = event.target.value.trim().toLowerCase();

    const filtered = activeRows.filter(row =>
      Object.values(row).some(value =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );

    $("#module-rows", area).innerHTML =
      renderModuleRows(filtered, config, module);
  });

  $("#module-rows", area).addEventListener("click", event => {
    handleTableAction(event, module);
  });
}

async function handleTableAction(event, module) {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  const row = activeRows.find(item => item.id === button.dataset.id);

  if (!row) return;

  if (button.dataset.action === "edit") {
    openModuleEditor(module, row);
  }

  if (button.dataset.action === "delete") {
    await deleteRecord(module, row);
  }
}

/* ========================================
   8. FORM FIELD RENDERING
======================================== */

function fieldMarkup(field, value) {
  const [name, label, type, required, options] = field;

  const safeValue = value ?? "";
  const requiredAttr = required ? "required" : "";

  if (type === "checkbox") {
    return `
      <label class="zv-field zv-checkline">
        <input
          name="${name}"
          type="checkbox"
          ${safeValue ? "checked" : ""}
        >
        ${escapeHTML(label)}
      </label>
    `;
  }

  if (type === "select") {
    return `
      <label class="zv-field">
        ${escapeHTML(label)}

        <select name="${name}" ${requiredAttr}>
          ${(options || []).map(option => `
            <option
              value="${escapeHTML(option)}"
              ${String(safeValue) === option ? "selected" : ""}
            >
              ${escapeHTML(option)}
            </option>
          `).join("")}
        </select>
      </label>
    `;
  }

  if (type === "textarea") {
    return `
      <label class="zv-field wide">
        ${escapeHTML(label)}

        <textarea name="${name}" ${requiredAttr}>${escapeHTML(safeValue)}</textarea>
      </label>
    `;
  }

  return `
    <label class="zv-field">
      ${escapeHTML(label)}

      <input
        name="${name}"
        type="${type}"
        value="${escapeHTML(safeValue)}"
        ${requiredAttr}
      >
    </label>
  `;
}

/* ========================================
   9. MODAL
======================================== */

function openModal({
  title,
  subtitle = "",
  body,
  footer,
  wide = false
}) {
  const root = $("#modal-root");

  root.innerHTML = `
    <div class="zv-modal-backdrop">
      <section
        class="zv-modal ${wide ? "zv-modal-wide" : ""}"
        role="dialog"
        aria-modal="true"
      >
        <header class="zv-modal-head">
          <div>
            <h2>${escapeHTML(title)}</h2>
            <p>${escapeHTML(subtitle)}</p>
          </div>

          <button
            class="zv-modal-close"
            type="button"
            aria-label="Close"
          >×</button>
        </header>

        <div class="zv-modal-body">
          ${body}
        </div>

        <footer class="zv-modal-foot">
          ${footer}
        </footer>
      </section>
    </div>
  `;

  const backdrop = $(".zv-modal-backdrop", root);

  const close = () => {
    if (isSaving) return;

    root.innerHTML = "";

    document.removeEventListener("keydown", onKey);
  };

  const onKey = event => {
    if (event.key === "Escape") {
      close();
    }
  };

  $(".zv-modal-close", root).addEventListener("click", close);

  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) {
      close();
    }
  });

  document.addEventListener("keydown", onKey);

  return {
    root,
    modal: $(".zv-modal", root),
    close
  };
}

/* ========================================
   10. PRODUCT SUPPLIER RELATIONSHIPS
======================================== */

/*
  Existing supplier_products records are preserved.

  Existing supplier links:
  - Keep unchanged.
  - Do not overwrite unit_cost.
  - Do not overwrite currency.
  - Do not overwrite MOQ.
  - Do not overwrite lead_time_days.
  - Do not overwrite notes.

  New links:
  - Insert only new supplier/product pairs.

  Removed links:
  - Delete only unchecked relationships.
*/

async function syncProductSuppliers(productId, selectedSupplierIds) {
  if (!productId) {
    throw new Error("Product ID is missing.");
  }

  const selected = [
    ...new Set(
      selectedSupplierIds.filter(Boolean)
    )
  ];

  if (!selected.length) {
    throw new Error("At least one supplier is required.");
  }

  const { data: existingRows, error: fetchError } = await sb
    .from("supplier_products")
    .select("id,supplier_id")
    .eq("product_id", productId);

  if (fetchError) throw fetchError;

  const existing = existingRows || [];

  const existingSupplierIds = new Set(
    existing.map(item => item.supplier_id)
  );

  const selectedSet = new Set(selected);

  const additions = selected
    .filter(id => !existingSupplierIds.has(id))
    .map(supplierId => ({
      product_id: productId,
      supplier_id: supplierId
    }));

  if (additions.length) {
    const { error } = await sb
      .from("supplier_products")
      .insert(additions);

    if (error) throw error;
  }

  const removals = existing
    .filter(item => !selectedSet.has(item.supplier_id))
    .map(item => item.id);

  if (removals.length) {
    const { error } = await sb
      .from("supplier_products")
      .delete()
      .in("id", removals);

    if (error) throw error;
  }
}

/* ========================================
   11. PRODUCT IMAGE FUNCTIONS
======================================== */

function renderImageThumbs(container, images) {
  if (!container) return;

  container.innerHTML = images.map((url, index) => `
    <div class="zv-image-thumb">
      <img
        src="${escapeHTML(url)}"
        alt="Product image ${index + 1}"
      >

      <button
        type="button"
        data-remove-image="${index}"
        aria-label="Remove image"
      >×</button>
    </div>
  `).join("");
}

async function uploadProductImages(files) {
  const uploadedUrls = [];

  for (const file of files) {
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      throw new Error(`Unsupported image format: ${file.name}`);
    }

    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`${file.name} exceeds the 6 MB limit.`);
    }

    const extension = (
      file.name.split(".").pop() || "jpg"
    )
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "jpg";

    const path = `products/${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const { error } = await sb.storage
      .from(STORAGE_BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    const { data } = sb.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(path);

    if (!data?.publicUrl) {
      throw new Error(
        "Image uploaded but the public URL could not be created."
      );
    }

    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}

/* ========================================
   12. PRODUCT / CUSTOMER / SUPPLIER EDITOR
======================================== */

async function openModuleEditor(module, row) {
  const config = MODULES[module];

  if (!config) {
    showToast("Unknown module.", true);
    return;
  }

  const isProduct = module === "products";
  const images = [...(row?.images || [])];

  let suppliers = [];
  let selectedSupplierIds = new Set();

  /* Load supplier choices for products. */
  if (isProduct) {
    try {
      const { data: supplierRows, error: supplierError } = await sb
        .from("suppliers")
        .select("id,name,country,status")
        .order("name", {
          ascending: true
        });

      if (supplierError) throw supplierError;

      suppliers = supplierRows || [];

      if (row?.id) {
        const { data: relationRows, error: relationError } = await sb
          .from("supplier_products")
          .select("supplier_id")
          .eq("product_id", row.id);

        if (relationError) throw relationError;

        selectedSupplierIds = new Set(
          (relationRows || []).map(item => item.supplier_id)
        );
      }

    } catch (error) {
      console.error("Load product suppliers error:", error);

      showToast(
        error.message || "Unable to load suppliers.",
        true
      );

      return;
    }
  }

  const fieldsHTML = config.fields
    .map(field => fieldMarkup(field, row?.[field[0]]))
    .join("");

  /* Supplier multi-select area. */
  const supplierHTML = isProduct ? `
    <div class="zv-field wide zv-supplier-section">
      <span>
        Linked Suppliers
        <span class="zv-required">*</span>
      </span>

      <p class="zv-help">
        Select at least one supplier for this product.
        Multiple factories can be linked to one product.
      </p>

      <div class="zv-supplier-list">
        ${
          suppliers.length
            ? suppliers.map(supplier => `
                <label class="zv-supplier-option">
                  <input
                    type="checkbox"
                    name="supplier_ids"
                    value="${escapeHTML(supplier.id)}"
                    ${selectedSupplierIds.has(supplier.id) ? "checked" : ""}
                  >

                  <span class="zv-supplier-info">
                    <strong>${escapeHTML(supplier.name)}</strong>

                    <small>
                      ${escapeHTML(supplier.country || "Country not specified")}
                      ·
                      ${escapeHTML(supplier.status || "potential")}
                    </small>
                  </span>
                </label>
              `).join("")
            : `
              <div class="zv-supplier-empty">
                No suppliers available.
                Please add a supplier in the Suppliers module first.
              </div>
            `
        }
      </div>
    </div>
  ` : "";

  /* Product images. */
  const imageHTML = isProduct ? `
    <div class="zv-field wide">
      <span>Product images</span>

      <input
        id="product-image-files"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple
      >

      <p class="zv-help">
        JPG, PNG, WEBP, GIF or AVIF.
        Maximum 6 MB per image.
        Existing images remain unless removed below.
      </p>

      <div
        id="product-image-list"
        class="zv-image-list"
      >
        ${images.map((url, index) => `
          <div class="zv-image-thumb">
            <img
              src="${escapeHTML(url)}"
              alt="Product image ${index + 1}"
            >

            <button
              type="button"
              data-remove-image="${index}"
              aria-label="Remove image"
            >×</button>
          </div>
        `).join("")}
      </div>
    </div>
  ` : "";

  const editor = openModal({
    title: row
      ? `Edit ${getModuleSingular(module)}`
      : `Add ${getModuleSingular(module)}`,

    subtitle: row
      ? "Update the record details below."
      : "Complete the information and save the new record.",

    wide: isProduct,

    body: `
      <form
        id="module-editor-form"
        class="zv-form-grid"
      >
        ${fieldsHTML}
        ${supplierHTML}
        ${imageHTML}
      </form>
    `,

    footer: `
      <button
        class="zv-btn zv-btn-ghost"
        id="editor-cancel"
        type="button"
      >Cancel</button>

      <div class="zv-modal-foot-right">
        <button
          class="zv-btn zv-btn-primary"
          id="editor-save"
          type="submit"
          form="module-editor-form"
        >Save record</button>
      </div>
    `
  });

  const form = $("#module-editor-form", editor.root);
  const imageList = $("#product-image-list", editor.root);
  const saveButton = $("#editor-save", editor.root);

  /* Remove product image. */
  if (isProduct) {
    imageList?.addEventListener("click", event => {
      const removeButton = event.target.closest("[data-remove-image]");

      if (!removeButton) return;

      images.splice(
        Number(removeButton.dataset.removeImage),
        1
      );

      renderImageThumbs(imageList, images);
    });
  }

  $("#editor-cancel", editor.root).addEventListener("click", editor.close);

  /* Save form. */
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSaving) return;

    const selectedIds = isProduct
      ? $$('input[name="supplier_ids"]:checked', form)
          .map(input => input.value)
      : [];

    if (isProduct && selectedIds.length === 0) {
      showToast(
        "Please select at least one supplier.",
        true
      );

      return;
    }

    isSaving = true;

    setButtonBusy(saveButton, true);

    let productSaved = false;

    try {
      const values = new FormData(form);
      const payload = {};

      config.fields.forEach(([name, , type]) => {
        if (type === "checkbox") {
          payload[name] = values.get(name) === "on";
        } else {
          payload[name] =
            String(values.get(name) ?? "").trim() || null;
        }
      });

      /* Product-specific fields. */
      if (isProduct) {
        if (!payload.slug) {
          payload.slug = slugify(payload.name);
        }

        if (!payload.slug) {
          throw new Error("A valid product slug is required.");
        }

        payload.images = images;

        const files = [
          ...($("#product-image-files", editor.root)?.files || [])
        ];

        for (const file of files) {
          if (!ALLOWED_IMAGE_MIME.has(file.type)) {
            throw new Error(
              `Unsupported image format: ${file.name}`
            );
          }

          if (file.size > MAX_IMAGE_BYTES) {
            throw new Error(
              `${file.name} exceeds the 6 MB limit.`
            );
          }
        }

        if (files.length) {
          const uploaded = await uploadProductImages(files);

          payload.images = [
            ...images,
            ...uploaded
          ];
        }
      }

      if (module === "suppliers" && !payload.status) {
        payload.status = "potential";
      }

      let savedProductId = row?.id || null;

      /* Update existing record. */
      if (row) {
        payload.updated_at = new Date().toISOString();

        const { error } = await sb
          .from(module)
          .update(payload)
          .eq("id", row.id);

        if (error) throw error;

        if (isProduct) {
          productSaved = true;
        }

      } else {
        let query = sb
          .from(module)
          .insert(payload);

        if (isProduct) {
          query = query.select("id").single();
        }

        const { data, error } = await query;

        if (error) throw error;

        if (isProduct) {
          savedProductId = data.id;
          productSaved = true;
        }
      }

      /* Synchronise supplier relationships. */
      if (isProduct) {
        try {
          await syncProductSuppliers(
            savedProductId,
            selectedIds
          );

        } catch (supplierError) {
          console.error(
            "Supplier relationship save error:",
            supplierError
          );

          throw new Error(
            `The product was saved, but its supplier links could not be fully updated. ${supplierError.message || ""} Please reopen the product and check its supplier selections before continuing.`
          );
        }
      }

      isSaving = false;

      editor.close();

      showToast(
        row
          ? "Record updated."
          : "Record created."
      );

      await navigateTo(module);

    } catch (error) {
      console.error("Save record error:", error);

      showToast(
        error.message || "Unable to save record.",
        true
      );

      if (productSaved) {
        console.warn(
          "The product record exists. Check supplier links before retrying."
        );
      }

    } finally {
      isSaving = false;

      if (document.body.contains(saveButton)) {
        setButtonBusy(saveButton, false);
      }
    }
  });
}

/* ========================================
   13. DELETE RECORD
======================================== */

async function deleteRecord(table, row) {
  const confirmed = window.confirm(
    `Delete this ${getModuleSingular(table).toLowerCase()} record? This cannot be undone.`
  );

  if (!confirmed) return;

  try {
    const { error } = await sb
      .from(table)
      .delete()
      .eq("id", row.id);

    if (error) throw error;

    showToast("Record deleted.");

    await navigateTo(table);

  } catch (error) {
    console.error("Delete record error:", error);

    showToast(
      error.message || "Unable to delete record.",
      true
    );
  }
}

/* ========================================
   14. START APPLICATION
======================================== */

boot().catch(error => {
  console.error("Admin boot failed:", error);

  setLoginMessage(
    error.message || "Unable to start the admin application."
  );
});
