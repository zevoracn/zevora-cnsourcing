import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   ZEVORA ADMIN
   Modules: Overview / Customers / Products /
            Suppliers / Documents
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

const DOCUMENT_TYPES = {
  PI: "Proforma Invoice",
  CI: "Commercial Invoice",
  PL: "Packing List",
  QUO: "Quotation",
  CT: "Sales Contract"
};

const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CNY", "AUD", "CAD"];

const DOCUMENT_STATUSES = [
  "Draft",
  "Pending",
  "Sent",
  "Accepted",
  "Paid",
  "Completed",
  "Cancelled"
];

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
      ["status", "Status", "select", true, ["potential", "active", "inactive"]],
      ["notes", "Notes", "textarea"]
    ]
  },

  documents: {
    title: "Documents",
    subtitle: "Create and manage quotations, invoices, packing lists and contracts.",
    columns: [
      "document_no",
      "document_title",
      "document_type",
      "customer_name",
      "document_date",
      "currency",
      "total",
      "status"
    ],
    fields: []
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

function dateInputValue(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function safeJSON(value, fallback) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function jsonText(value) {
  return JSON.stringify(value ?? {}, null, 2);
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
      z-index:9999;
      max-width:min(460px,calc(100vw - 32px));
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
  }, 4200);
}

function setLoginMessage(message, isError = true) {
  const node = $("#login-message");
  if (!node) return;

  node.textContent = message;
  node.style.color = isError ? "#b64d3e" : "#4f8f78";
}

function setLoading(container, message = "Loading workspace…") {
  container.innerHTML = `
    <div class="zv-loading">${escapeHTML(message)}</div>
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
  const login = $("#login-panel");
  const app = $("#app");

  if (login) login.hidden = isVisible;
  if (app) app.hidden = !isVisible;
}

function getModuleSingular(module) {
  const names = {
    customers: "Customer",
    products: "Product",
    suppliers: "Supplier",
    documents: "Document"
  };

  return names[module] || module;
}

function money(value, currency = "USD") {
  const amount = Number(value || 0);

  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function parseNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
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

    const email = $("#user-email");
    const name = $("#sidebar-user-name");
    const role = $("#sidebar-user-role");

    if (email) email.textContent = user.email || "";

    if (name) {
      name.textContent =
        currentProfile.full_name || user.email || "ZEVORA Team";
    }

    if (role) role.textContent = currentProfile.role;

    setApplicationVisible(true);
    await navigateTo("dashboard");

  } catch (error) {
    console.error("Workspace access error:", error);

    await sb.auth.signOut();

    setApplicationVisible(false);

    setLoginMessage(error.message || "Unable to open workspace.");
  }
}

async function boot() {
  const loginForm = $("#login-form");

  if (loginForm) {
    loginForm.addEventListener("submit", async event => {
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
  }

  $("#sign-out")?.addEventListener("click", async () => {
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

  $("#side-nav")?.addEventListener("click", event => {
    const button = event.target.closest("[data-view]");
    if (!button) return;

    navigateTo(button.dataset.view);
  });

  const { data } = await sb.auth.getSession();

  if (data.session?.user) {
    await enterWorkspace(data.session.user);
  } else {
    setApplicationVisible(false);
  }

  sb.auth.onAuthStateChange(event => {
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
    "suppliers",
    "documents"
  ];

  currentView = allowedViews.includes(view) ? view : "dashboard";

  $$("#side-nav [data-view]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === currentView
    );
  });

  const title = $("#view-title");

  if (title) {
    title.textContent =
      currentView === "dashboard"
        ? "Overview"
        : MODULES[currentView].title;
  }

  const area = $("#view-content");
  if (!area) return;

  setLoading(area);

  try {
    if (currentView === "dashboard") {
      await renderDashboard(area);
    } else if (currentView === "documents") {
      await renderDocuments(area);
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
    .select("id", { count: "exact", head: true });

  if (error) throw error;

  return count || 0;
}

async function renderDashboard(area) {
  const [customers, products, suppliers, documents] = await Promise.all([
    getCount("customers"),
    getCount("products"),
    getCount("suppliers"),
    getCount("documents")
  ]);

  const cards = [
    ["Customers", customers, "◎", "Buyer records"],
    ["Products", products, "▦", "Catalogue entries"],
    ["Suppliers", suppliers, "▤", "Factory contacts"],
    ["Documents", documents, "▧", "Business documents"]
  ];

  const shortcuts = [
    ["customers", "Customers", "Maintain buyer contacts and company details."],
    ["products", "Products", "Update product descriptions, images and supplier links."],
    ["suppliers", "Suppliers", "Keep factory contacts and sourcing notes."],
    ["documents", "Documents", "Create quotations, invoices, packing lists and contracts."]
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
            <span>${escapeHTML(card[0])}</span>
            <span class="zv-stat-icon">${card[2]}</span>
          </div>
          <strong>${card[1]}</strong>
          <small>${escapeHTML(card[3])}</small>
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
        ${shortcuts.map(item => `
          <button
            class="zv-shortcut"
            type="button"
            data-shortcut="${item[0]}"
          >
            <span>
              <strong>${escapeHTML(item[1])}</strong>
              <small>${escapeHTML(item[2])}</small>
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

  if (key === "document_type") {
    return escapeHTML(DOCUMENT_TYPES[value] || value || "—");
  }

  if (key === "total") {
    return escapeHTML(money(value, row.currency));
  }

  if (key === "document_date" || key === "created_at" || key === "updated_at") {
    return escapeHTML(formatDate(value));
  }

  if ([
    "product_code",
    "customer_no",
    "supplier_no",
    "document_no"
  ].includes(key)) {
    return `<span class="zv-cell-main">${escapeHTML(value || "—")}</span>`;
  }

  if (key === "name" || key === "document_title") {
    return `<span class="zv-cell-main">${escapeHTML(value || "—")}</span>`;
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
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  activeRows = data || [];

  const headers = config.columns
    .map(key => `<th>${escapeHTML(key.replaceAll("_", " "))}</th>`)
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

        <button class="zv-btn zv-btn-primary" id="add-record" type="button">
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
          <thead><tr>${headers}<th>Actions</th></tr></thead>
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
    if (module === "documents") {
      openDocumentEditor(row);
    } else {
      openModuleEditor(module, row);
    }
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
        <input name="${name}" type="checkbox" ${safeValue ? "checked" : ""}>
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
            >${escapeHTML(option)}</option>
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

  if (!root) {
    throw new Error("Modal container #modal-root was not found.");
  }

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
          <button class="zv-modal-close" type="button" aria-label="Close">×</button>
        </header>

        <div class="zv-modal-body">${body}</div>

        <footer class="zv-modal-foot">${footer}</footer>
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
    if (event.key === "Escape") close();
  };

  $(".zv-modal-close", root).addEventListener("click", close);

  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) close();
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

async function syncProductSuppliers(productId, selectedSupplierIds) {
  if (!productId) {
    throw new Error("Product ID is missing.");
  }

  const selected = [...new Set(selectedSupplierIds.filter(Boolean))];

  if (!selected.length) {
    throw new Error("At least one supplier is required.");
  }

  const { data: existingRows, error: fetchError } = await sb
    .from("supplier_products")
    .select("id,supplier_id")
    .eq("product_id", productId);

  if (fetchError) throw fetchError;

  const existing = existingRows || [];
  const existingIds = new Set(existing.map(item => item.supplier_id));
  const selectedSet = new Set(selected);

  const additions = selected
    .filter(id => !existingIds.has(id))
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
      <img src="${escapeHTML(url)}" alt="Product image ${index + 1}">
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
    ).toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";

    const uniqueId = globalThis.crypto?.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const path = `products/${uniqueId}.${extension}`;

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
      throw new Error("Image uploaded but the public URL could not be created.");
    }

    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}

/* ========================================
   12. CUSTOMER / PRODUCT / SUPPLIER EDITOR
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

  if (isProduct) {
    try {
      const { data: supplierRows, error: supplierError } = await sb
        .from("suppliers")
        .select("id,name,country,status")
        .order("name", { ascending: true });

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
      showToast(error.message || "Unable to load suppliers.", true);
      return;
    }
  }

  const fieldsHTML = config.fields
    .map(field => fieldMarkup(field, row?.[field[0]]))
    .join("");

  /*
    Supplier selection is now a native multi-select dropdown.
    Existing links remain selected when editing.
  */
  const supplierHTML = isProduct ? `
    <label class="zv-field wide zv-supplier-section">
      Linked Suppliers <span class="zv-required">*</span>

      <select
        id="product-supplier-select"
        name="supplier_ids"
        multiple
        size="${Math.min(Math.max(suppliers.length, 3), 7)}"
        required
        ${suppliers.length ? "" : "disabled"}
      >
        ${suppliers.map(supplier => `
          <option
            value="${escapeHTML(supplier.id)}"
            ${selectedSupplierIds.has(supplier.id) ? "selected" : ""}
          >
            ${escapeHTML(supplier.name)}
            — ${escapeHTML(supplier.country || "Country not specified")}
            (${escapeHTML(supplier.status || "potential")})
          </option>
        `).join("")}
      </select>

      <small class="zv-help">
        Hold Ctrl (Windows) or Command (Mac) to select multiple suppliers.
        At least one supplier is required.
      </small>

      ${
        suppliers.length
          ? ""
          : `<small class="zv-help">No suppliers available. Add a supplier first.</small>`
      }
    </label>
  ` : "";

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
        JPG, PNG, WEBP, GIF or AVIF. Maximum 6 MB per image.
        Existing images remain unless removed below.
      </p>

      <div id="product-image-list" class="zv-image-list">
        ${images.map((url, index) => `
          <div class="zv-image-thumb">
            <img src="${escapeHTML(url)}" alt="Product image ${index + 1}">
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
      <form id="module-editor-form" class="zv-form-grid">
        ${fieldsHTML}
        ${supplierHTML}
        ${imageHTML}
      </form>
    `,

    footer: `
      <button class="zv-btn zv-btn-ghost" id="editor-cancel" type="button">
        Cancel
      </button>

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

  if (isProduct) {
    imageList?.addEventListener("click", event => {
      const removeButton = event.target.closest("[data-remove-image]");
      if (!removeButton) return;

      images.splice(Number(removeButton.dataset.removeImage), 1);
      renderImageThumbs(imageList, images);
    });
  }

  $("#editor-cancel", editor.root).addEventListener("click", editor.close);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (isSaving) return;

    const supplierSelect = $("#product-supplier-select", form);

    const selectedIds = isProduct
      ? [...(supplierSelect?.selectedOptions || [])].map(option => option.value)
      : [];

    if (isProduct && selectedIds.length === 0) {
      showToast("Please select at least one supplier.", true);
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
          payload[name] = String(values.get(name) ?? "").trim() || null;
        }
      });

      if (isProduct) {
        if (!payload.slug) payload.slug = slugify(payload.name);
        if (!payload.slug) throw new Error("A valid product slug is required.");

        payload.images = images;

        const files = [
          ...($("#product-image-files", editor.root)?.files || [])
        ];

        for (const file of files) {
          if (!ALLOWED_IMAGE_MIME.has(file.type)) {
            throw new Error(`Unsupported image format: ${file.name}`);
          }

          if (file.size > MAX_IMAGE_BYTES) {
            throw new Error(`${file.name} exceeds the 6 MB limit.`);
          }
        }

        if (files.length) {
          const uploaded = await uploadProductImages(files);
          payload.images = [...images, ...uploaded];
        }
      }

      if (module === "suppliers" && !payload.status) {
        payload.status = "potential";
      }

      let savedProductId = row?.id || null;

      if (row) {
        payload.updated_at = new Date().toISOString();

        const { error } = await sb
          .from(module)
          .update(payload)
          .eq("id", row.id);

        if (error) throw error;

        if (isProduct) productSaved = true;

      } else {
        let query = sb.from(module).insert(payload);

        if (isProduct) query = query.select("id").single();

        const { data, error } = await query;

        if (error) throw error;

        if (isProduct) {
          savedProductId = data.id;
          productSaved = true;
        }
      }

      if (isProduct) {
        try {
          await syncProductSuppliers(savedProductId, selectedIds);
        } catch (supplierError) {
          throw new Error(
            `Product saved, but supplier links were not fully updated. ${supplierError.message || ""} Reopen the product and check supplier selections.`
          );
        }
      }

      isSaving = false;
      editor.close();

      showToast(row ? "Record updated." : "Record created.");
      await navigateTo(module);

    } catch (error) {
      console.error("Save record error:", error);

      showToast(error.message || "Unable to save record.", true);

      if (productSaved) {
        console.warn("The product record exists. Check supplier links before retrying.");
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
   13. DOCUMENTS - CUSTOMER OPTIONS
======================================== */

async function loadDocumentCustomers() {
  const { data, error } = await sb
    .from("customers")
    .select("id,name,company_name,country,email")
    .order("name", { ascending: true })
    .limit(1000);

  if (error) throw error;

  return data || [];
}

function customerOptionLabel(customer) {
  const company = customer.company_name
    ? ` — ${customer.company_name}`
    : "";

  const country = customer.country
    ? ` (${customer.country})`
    : "";

  return `${customer.name || ""}${company}${country}`;
}

/* ========================================
   14. DOCUMENTS - LIST
======================================== */

async function renderDocuments(area) {
  const { data, error } = await sb
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  activeRows = data || [];

  const config = MODULES.documents;

  const headers = config.columns
    .map(key => `<th>${escapeHTML(key.replaceAll("_", " "))}</th>`)
    .join("");

  area.innerHTML = `
    <div class="zv-page-intro">
      <div>
        <h2>Documents</h2>
        <p>Manage quotations, invoices, packing lists and sales contracts.</p>
      </div>

      <div class="zv-toolbar">
        <input
          id="document-search"
          type="search"
          placeholder="Search documents…"
        >

        <button
          class="zv-btn zv-btn-primary"
          id="add-document"
          type="button"
        >＋ Create Document</button>
      </div>
    </div>

    <div class="zv-panel">
      <div class="zv-panel-head">
        <div>
          <h3>${activeRows.length} documents</h3>
          <p>Document numbers are generated automatically by the database.</p>
        </div>
      </div>

      <div class="zv-table-wrap">
        <table class="zv-table">
          <thead><tr>${headers}<th>Actions</th></tr></thead>
          <tbody id="document-rows">
            ${renderModuleRows(activeRows, config, "documents")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $("#add-document", area).addEventListener("click", () => {
    openDocumentEditor(null);
  });

  $("#document-search", area).addEventListener("input", event => {
    const term = event.target.value.trim().toLowerCase();

    const filtered = activeRows.filter(row =>
      Object.values(row).some(value =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );

    $("#document-rows", area).innerHTML =
      renderModuleRows(filtered, config, "documents");
  });

  $("#document-rows", area).addEventListener("click", event => {
    handleTableAction(event, "documents");
  });
}

/* ========================================
   15. DOCUMENTS - EDITOR
======================================== */

async function openDocumentEditor(row) {
  let customers = [];

  try {
    customers = await loadDocumentCustomers();
  } catch (error) {
    showToast(error.message || "Unable to load customers.", true);
    return;
  }

  const isEditing = Boolean(row);

  const buyerInfo = safeJSON(row?.buyer_info, {});
  const sellerInfo = safeJSON(row?.seller_info, {});
  const shippingInfo = safeJSON(row?.shipping_info, {});
  const items = safeJSON(row?.items, []);
  const extraData = safeJSON(row?.extra_data, {});

  const editor = openModal({
    title: isEditing ? "Edit Document" : "Create Document",
    subtitle: isEditing
      ? "Update document details. Document number, type and issue date are locked."
      : "Choose a document type and complete the information.",
    wide: true,

    body: `
      <form id="document-editor-form" class="zv-form-grid">

        <label class="zv-field">
          Document Type
          <select name="document_type" ${isEditing ? "disabled" : "required"}>
            ${Object.entries(DOCUMENT_TYPES).map(([code, label]) => `
              <option
                value="${code}"
                ${row?.document_type === code ? "selected" : ""}
              >${code} — ${label}</option>
            `).join("")}
          </select>
        </label>

        <label class="zv-field">
          Document Title
          <input
            name="document_title"
            type="text"
            value="${escapeHTML(row?.document_title || "")}"
            placeholder="Default title will be used if empty"
          >
        </label>

        ${
          isEditing
            ? `
              <label class="zv-field">
                Document Number
                <input value="${escapeHTML(row.document_no || "")}" disabled>
              </label>
            `
            : ""
        }

        <label class="zv-field">
          Customer
          <select name="customer_id">
            <option value="">Select customer</option>
            ${customers.map(customer => `
              <option
                value="${escapeHTML(customer.id)}"
                ${row?.customer_id === customer.id ? "selected" : ""}
              >${escapeHTML(customerOptionLabel(customer))}</option>
            `).join("")}
          </select>
        </label>

        <label class="zv-field">
          Customer Name (document display)
          <input
            name="customer_name"
            type="text"
            value="${escapeHTML(row?.customer_name || "")}"
            placeholder="Buyer / company name"
          >
        </label>

        <label class="zv-field">
          Document Date
          <input
            name="document_date"
            type="date"
            value="${dateInputValue(row?.document_date)}"
            ${isEditing ? "disabled" : "required"}
          >
        </label>

        <label class="zv-field">
          Valid Until
          <input
            name="valid_until"
            type="date"
            value="${escapeHTML(row?.valid_until || "")}"
          >
        </label>

        <label class="zv-field">
          Due Date
          <input
            name="due_date"
            type="date"
            value="${escapeHTML(row?.due_date || "")}"
          >
        </label>

        <label class="zv-field">
          Currency
          <select name="currency">
            ${CURRENCIES.map(currency => `
              <option
                value="${currency}"
                ${(row?.currency || "USD") === currency ? "selected" : ""}
              >${currency}</option>
            `).join("")}
          </select>
        </label>

        <label class="zv-field">
          Status
          <select name="status">
            ${DOCUMENT_STATUSES.map(status => `
              <option
                value="${status}"
                ${(row?.status || "Draft") === status ? "selected" : ""}
              >${status}</option>
            `).join("")}
          </select>
        </label>

        <label class="zv-field">
          Subtotal
          <input name="subtotal" type="number" step="0.01" min="0"
            value="${escapeHTML(row?.subtotal ?? 0)}">
        </label>

        <label class="zv-field">
          Discount
          <input name="discount" type="number" step="0.01" min="0"
            value="${escapeHTML(row?.discount ?? 0)}">
        </label>

        <label class="zv-field">
          Shipping
          <input name="shipping" type="number" step="0.01" min="0"
            value="${escapeHTML(row?.shipping ?? 0)}">
        </label>

        <label class="zv-field">
          Other Charges
          <input name="other_charges" type="number" step="0.01" min="0"
            value="${escapeHTML(row?.other_charges ?? 0)}">
        </label>

        <label class="zv-field">
          Total
          <input name="total" id="document-total" type="number" step="0.01"
            value="${escapeHTML(row?.total ?? 0)}" readonly>
        </label>

        <label class="zv-field">
          Payment Terms
          <input name="payment_terms"
            value="${escapeHTML(row?.payment_terms || "")}">
        </label>

        <label class="zv-field">
          Incoterms
          <input name="incoterms"
            value="${escapeHTML(row?.incoterms || "")}"
            placeholder="EXW / FOB / CIF / DAP…">
        </label>

        <label class="zv-field">
          Port of Loading
          <input name="port_of_loading"
            value="${escapeHTML(row?.port_of_loading || "")}">
        </label>

        <label class="zv-field">
          Destination
          <input name="destination"
            value="${escapeHTML(row?.destination || "")}">
        </label>

        <label class="zv-field wide">
          Seller Information (JSON)
          <textarea name="seller_info" rows="5">${escapeHTML(jsonText(sellerInfo))}</textarea>
        </label>

        <label class="zv-field wide">
          Buyer Information (JSON)
          <textarea name="buyer_info" rows="5">${escapeHTML(jsonText(buyerInfo))}</textarea>
        </label>

        <label class="zv-field wide">
          Shipping Information (JSON)
          <textarea name="shipping_info" rows="5">${escapeHTML(jsonText(shippingInfo))}</textarea>
        </label>

        <label class="zv-field wide">
          Product Items (JSON)
          <textarea name="items" rows="9">${escapeHTML(jsonText(items))}</textarea>
          <small class="zv-help">
            Enter a JSON array. Example:
            [{"name":"Hiking Backpack","quantity":10,"unit_price":12.5,"amount":125}]
          </small>
        </label>

        <label class="zv-field wide">
          Additional Information (JSON)
          <textarea name="extra_data" rows="5">${escapeHTML(jsonText(extraData))}</textarea>
          <small class="zv-help">
            Use this field for document-specific information, such as packing details,
            invoice references or contract terms.
          </small>
        </label>

        <label class="zv-field wide">
          Remarks
          <textarea name="remarks" rows="3">${escapeHTML(row?.remarks || "")}</textarea>
        </label>

      </form>
    `,

    footer: `
      <button class="zv-btn zv-btn-ghost" id="document-cancel" type="button">
        Cancel
      </button>

      <div class="zv-modal-foot-right">
        ${
          isEditing
            ? `
              <button class="zv-btn zv-btn-ghost" id="document-export-xlsx" type="button">
                Export Excel
              </button>
              <button class="zv-btn zv-btn-ghost" id="document-export-pdf" type="button">
                Export PDF
              </button>
            `
            : ""
        }

        <button
          class="zv-btn zv-btn-primary"
          id="document-save"
          type="submit"
          form="document-editor-form"
        >Save Document</button>
      </div>
    `
  });

  const form = $("#document-editor-form", editor.root);
  const saveButton = $("#document-save", editor.root);

  $("#document-cancel", editor.root).addEventListener("click", editor.close);

  function updateDocumentTotal() {
    const subtotal = parseNumber(form.elements.subtotal.value);
    const discount = parseNumber(form.elements.discount.value);
    const shipping = parseNumber(form.elements.shipping.value);
    const other = parseNumber(form.elements.other_charges.value);

    form.elements.total.value = (
      subtotal - discount + shipping + other
    ).toFixed(2);
  }

  [
    "subtotal",
    "discount",
    "shipping",
    "other_charges"
  ].forEach(name => {
    form.elements[name].addEventListener("input", updateDocumentTotal);
  });

  const customerSelect = form.elements.customer_id;

  customerSelect.addEventListener("change", () => {
    const customer = customers.find(item => item.id === customerSelect.value);
    if (!customer) return;

    if (!form.elements.customer_name.value.trim()) {
      form.elements.customer_name.value =
        customer.company_name || customer.name || "";
    }

    if (!form.elements.buyer_info.value.trim() || form.elements.buyer_info.value === "{}") {
      form.elements.buyer_info.value = jsonText({
        name: customer.name || "",
        company_name: customer.company_name || "",
        country: customer.country || "",
        email: customer.email || ""
      });
    }
  });

  $("#document-export-xlsx", editor.root)?.addEventListener("click", () => {
    exportDocumentExcel(row);
  });

  $("#document-export-pdf", editor.root)?.addEventListener("click", () => {
    exportDocumentPDF(row);
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (isSaving) return;

    isSaving = true;
    setButtonBusy(saveButton, true, "Saving…");

    try {
      const values = new FormData(form);

      const parseJSONField = (name, fallback) => {
        const raw = String(values.get(name) || "").trim();
        if (!raw) return fallback;

        try {
          return JSON.parse(raw);
        } catch {
          throw new Error(`${name.replaceAll("_", " ")} must contain valid JSON.`);
        }
      };

      const selectedCustomerId = String(values.get("customer_id") || "") || null;
      const selectedCustomer = customers.find(item => item.id === selectedCustomerId);

      const customerName = String(values.get("customer_name") || "").trim()
        || (selectedCustomer
          ? selectedCustomer.company_name || selectedCustomer.name
          : null);

      const subtotal = parseNumber(values.get("subtotal"));
      const discount = parseNumber(values.get("discount"));
      const shipping = parseNumber(values.get("shipping"));
      const otherCharges = parseNumber(values.get("other_charges"));

      const payload = {
        customer_id: selectedCustomerId,
        customer_name: customerName,
        document_title: String(values.get("document_title") || "").trim() || null,
        currency: String(values.get("currency") || "USD"),
        status: String(values.get("status") || "Draft"),
        subtotal,
        discount,
        shipping,
        other_charges: otherCharges,
        total: subtotal - discount + shipping + otherCharges,
        valid_until: String(values.get("valid_until") || "") || null,
        due_date: String(values.get("due_date") || "") || null,
        payment_terms: String(values.get("payment_terms") || "").trim() || null,
        incoterms: String(values.get("incoterms") || "").trim() || null,
        port_of_loading: String(values.get("port_of_loading") || "").trim() || null,
        destination: String(values.get("destination") || "").trim() || null,
        seller_info: parseJSONField("seller_info", {}),
        buyer_info: parseJSONField("buyer_info", {}),
        shipping_info: parseJSONField("shipping_info", {}),
        items: parseJSONField("items", []),
        extra_data: parseJSONField("extra_data", {}),
        remarks: String(values.get("remarks") || "").trim() || null,
        updated_at: new Date().toISOString()
      };

      if (!Array.isArray(payload.items)) {
        throw new Error("Product Items must be a JSON array.");
      }

      if (row) {
        /*
          Do not send document_type, document_date, document_no,
          document_group_id or related_document_id.
          The database trigger locks these values after creation.
        */
        const { error } = await sb
          .from("documents")
          .update(payload)
          .eq("id", row.id);

        if (error) throw error;

      } else {
        payload.document_type = String(values.get("document_type") || "QUO");
        payload.document_date = String(values.get("document_date") || dateInputValue());

        const { error } = await sb
          .from("documents")
          .insert(payload);

        if (error) throw error;
      }

      isSaving = false;
      editor.close();

      showToast(row ? "Document updated." : "Document created.");
      await navigateTo("documents");

    } catch (error) {
      console.error("Save document error:", error);
      showToast(error.message || "Unable to save document.", true);

    } finally {
      isSaving = false;

      if (document.body.contains(saveButton)) {
        setButtonBusy(saveButton, false);
      }
    }
  });
}

/* ========================================
   16. DOCUMENTS - EXCEL EXPORT
======================================== */

async function loadExcelLibrary() {
  if (window.XLSX) return window.XLSX;

  await new Promise((resolve, reject) => {
    const existing = document.querySelector(
      'script[data-zv-xlsx="true"]'
    );

    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
    script.dataset.zvXlsx = "true";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Unable to load Excel export library."));
    document.head.append(script);
  });

  if (!window.XLSX) {
    throw new Error("Excel export library is unavailable.");
  }

  return window.XLSX;
}

function documentExportRows(doc) {
  const seller = safeJSON(doc.seller_info, {});
  const buyer = safeJSON(doc.buyer_info, {});
  const shippingInfo = safeJSON(doc.shipping_info, {});
  const extra = safeJSON(doc.extra_data, {});
  const items = safeJSON(doc.items, []);

  const summary = [
    ["Document Title", doc.document_title || DOCUMENT_TYPES[doc.document_type] || ""],
    ["Document Number", doc.document_no || ""],
    ["Document Type", doc.document_type || ""],
    ["Document Date", doc.document_date || ""],
    ["Customer", doc.customer_name || ""],
    ["Currency", doc.currency || "USD"],
    ["Status", doc.status || ""],
    ["Valid Until", doc.valid_until || ""],
    ["Due Date", doc.due_date || ""],
    ["Subtotal", Number(doc.subtotal || 0)],
    ["Discount", Number(doc.discount || 0)],
    ["Shipping", Number(doc.shipping || 0)],
    ["Other Charges", Number(doc.other_charges || 0)],
    ["Total", Number(doc.total || 0)],
    ["Payment Terms", doc.payment_terms || ""],
    ["Incoterms", doc.incoterms || ""],
    ["Port of Loading", doc.port_of_loading || ""],
    ["Destination", doc.destination || ""],
    ["Remarks", doc.remarks || ""],
    ["Seller Information", jsonText(seller)],
    ["Buyer Information", jsonText(buyer)],
    ["Shipping Information", jsonText(shippingInfo)],
    ["Additional Information", jsonText(extra)]
  ];

  return { summary, items };
}

async function exportDocumentExcel(doc) {
  try {
    const XLSX = await loadExcelLibrary();
    const { summary, items } = documentExportRows(doc);

    const workbook = XLSX.utils.book_new();

    const documentSheet = XLSX.utils.aoa_to_sheet([
      ["ZEVORA DOCUMENT"],
      [],
      ["Field", "Value"],
      ...summary
    ]);

    const itemRows = Array.isArray(items) ? items : [];

    const itemSheet = itemRows.length
      ? XLSX.utils.json_to_sheet(itemRows)
      : XLSX.utils.aoa_to_sheet([
          ["No product items"]
        ]);

    XLSX.utils.book_append_sheet(workbook, documentSheet, "Document");
    XLSX.utils.book_append_sheet(workbook, itemSheet, "Items");

    const filename = `${doc.document_no || "ZEVORA-Document"}.xlsx`;
    XLSX.writeFile(workbook, filename);

  } catch (error) {
    console.error("Excel export error:", error);
    showToast(error.message || "Excel export failed.", true);
  }
}

/* ========================================
   17. DOCUMENTS - PDF / PRINT EXPORT
======================================== */

function exportDocumentPDF(doc) {
  const { summary, items } = documentExportRows(doc);

  const summaryHTML = summary.map(([label, value]) => `
    <tr>
      <th>${escapeHTML(label)}</th>
      <td>${escapeHTML(value)}</td>
    </tr>
  `).join("");

  const itemRows = Array.isArray(items) ? items : [];

  const itemKeys = itemRows.length
    ? [...new Set(itemRows.flatMap(item => Object.keys(item || {})))]
    : [];

  const itemHTML = itemRows.length
    ? `
      <table>
        <thead>
          <tr>${itemKeys.map(key => `<th>${escapeHTML(key)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${itemRows.map(item => `
            <tr>
              ${itemKeys.map(key => `<td>${escapeHTML(item?.[key] ?? "")}</td>`).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : "<p>No product items.</p>";

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    showToast("Please allow pop-ups to export PDF.", true);
    return;
  }

  printWindow.document.write(`
    <!doctype html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${escapeHTML(doc.document_no || "ZEVORA Document")}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          color: #263a31;
          padding: 36px;
          font-size: 12px;
        }
        h1 { font-size: 22px; margin-bottom: 5px; }
        h2 { font-size: 15px; margin-top: 28px; }
        p { color: #64746c; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 12px;
        }
        th, td {
          border: 1px solid #dce5df;
          padding: 8px;
          text-align: left;
          vertical-align: top;
          word-break: break-word;
        }
        th { background: #f1f6f2; }
        .brand {
          color: #4f8f78;
          letter-spacing: 3px;
          font-weight: 700;
        }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="brand">ZEVORA CHINA SOURCING</div>
      <h1>${escapeHTML(doc.document_title || DOCUMENT_TYPES[doc.document_type] || "Document")}</h1>
      <p>${escapeHTML(doc.document_no || "")}</p>

      <h2>Document Information</h2>
      <table><tbody>${summaryHTML}</tbody></table>

      <h2>Product Items</h2>
      ${itemHTML}

      <script>
        window.onload = () => window.print();
      <\/script>
    </body>
    </html>
  `);

  printWindow.document.close();
}

/* ========================================
   18. DELETE RECORD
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
    showToast(error.message || "Unable to delete record.", true);
  }
}

/* ========================================
   19. START APPLICATION
======================================== */

boot().catch(error => {
  console.error("Admin boot failed:", error);
  setLoginMessage(error.message || "Unable to start the admin application.");
});
