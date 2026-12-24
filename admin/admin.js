
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   ZEVORA ADMIN
   Modules: Overview / Products / Support Inbox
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

const PRODUCT_CATEGORIES = [
  "Bags & Backpacks",
  "Camping Gear",
  "Outdoor Furniture",
  "Outdoor Apparel & Accessories",
  "Outdoor Tools & Equipment",
  "Travel & Outdoor Lifestyle",
  "Other"
];

const SUPPORT_STATUSES = [
  "new",
  "in_progress",
  "replied",
  "closed"
];

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ========================================
   1. MODULE CONFIGURATION
======================================== */

const MODULES = {
  products: {
    title: "Products",
    subtitle: "Maintain your outdoor product catalogue.",
    allowCreate: true,
    columns: [
      "product_code",
      "name",
      "category",
      "is_published",
      "created_at"
    ],
    fields: [
      ["name", "Product name", "text", true],
      ["supplier_code", "Supplier Code (Admin Only)", "text"],
      ["slug", "Slug (optional)", "text"],
      [
        "category",
        "Category",
        "select",
        true,
        PRODUCT_CATEGORIES
      ],
      ["description", "Short description", "textarea"],
      ["specifications", "Specifications", "textarea"],
      ["materials", "Materials", "text"],
      ["available_options", "Available options", "textarea"],
      ["internal_notes", "Internal Notes (Admin Only)", "textarea"],
      ["is_published", "Publish on website", "checkbox"]
    ]
  },

  support_messages: {
    title: "Support Inbox",
    subtitle: "Read customer messages and track customer contact.",
    allowCreate: false,
    columns: [
      "name",
      "email",
      "country",
      "message",
      "status",
      "created_at"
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
    products: "Product",
    support_messages: "Message"
  };

  return names[module] || module;
}

function getCurrentStaffName() {
  return (
    currentProfile?.full_name ||
    signedInUser?.email ||
    "ZEVORA Team"
  );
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
    "products",
    "support_messages"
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
  const [products, messages] = await Promise.all([
    getCount("products"),
    getCount("support_messages")
  ]);

  const cards = [
    ["Products", products, "▦", "Catalogue entries"],
    ["Support Messages", messages, "✉", "Customer enquiries"]
  ];

  const shortcuts = [
    [
      "products",
      "Products",
      "Update product descriptions, images and catalogue details."
    ],
    [
      "support_messages",
      "Support Inbox",
      "Read customer messages and track customer contact."
    ]
  ];

  area.innerHTML = `
    <div class="zv-page-intro">
      <div>
        <h2>Good business starts with a clear overview.</h2>
        <p>Your ZEVORA workspace at a glance.</p>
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
    const status = String(value || "").toLowerCase();

    const className = status === "active" || status === "replied"
      ? ""
      : status === "closed"
        ? "zv-badge-muted"
        : "zv-badge-orange";

    return `
      <span class="zv-badge ${className}">
        ${escapeHTML(value || "—")}
      </span>
    `;
  }

  if (key === "created_at" || key === "updated_at") {
    return escapeHTML(formatDate(value, true));
  }

  if (key === "message") {
    const text = String(value || "");
    const preview = text.length > 90
      ? `${text.slice(0, 90)}…`
      : text;

    return `<span>${escapeHTML(preview || "—")}</span>`;
  }

  if ([
    "product_code",
    "supplier_code"
  ].includes(key)) {
    return `<span class="zv-cell-main">${escapeHTML(value || "—")}</span>`;
  }

  if (key === "name") {
    return `<span class="zv-cell-main">${escapeHTML(value || "—")}</span>`;
  }

  return escapeHTML(value || "—");
}

function productActionButtons(row) {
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

function supportActionButtons(row) {
  const id = escapeHTML(row.id);

  return `
    <div class="zv-row-actions">
      <button
        class="zv-icon-btn"
        data-action="open"
        data-id="${id}"
        type="button"
      >Open</button>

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
    const message = module === "support_messages"
      ? "New customer messages will appear here."
      : "Add your first product to get started.";

    return `
      <tr>
        <td colspan="${config.columns.length + 1}">
          <div class="zv-empty">
            <strong>No records yet</strong>
            ${escapeHTML(message)}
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

      <td>
        ${
          module === "support_messages"
            ? supportActionButtons(row)
            : productActionButtons(row)
        }
      </td>
    </tr>
  `).join("");
}

/* ========================================
   8. MODULE LIST
======================================== */

async function renderModule(area, module) {
  const config = MODULES[module];

  if (!config) {
    throw new Error("Unknown workspace module.");
  }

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

  const addButton = config.allowCreate === false
    ? ""
    : `
      <button class="zv-btn zv-btn-primary" id="add-record" type="button">
        ＋ Add ${escapeHTML(getModuleSingular(module))}
      </button>
    `;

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

        ${addButton}
      </div>
    </div>

    <div class="zv-panel">
      <div class="zv-panel-head">
        <div>
          <h3>${activeRows.length} records</h3>
          <p>Most recently created records appear first.</p>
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

  const addRecordButton = $("#add-record", area);

  if (addRecordButton) {
    addRecordButton.addEventListener("click", () => {
      openProductEditor(null);
    });
  }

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

  const action = button.dataset.action;

  if (module === "products") {
    if (action === "edit") {
      openProductEditor(row);
    }

    if (action === "delete") {
      await deleteRecord("products", row);
    }

    return;
  }

  if (module === "support_messages") {
    if (action === "open") {
      openSupportMessageEditor(row);
    }

    if (action === "delete") {
      await deleteRecord("support_messages", row);
    }
  }
}

/* ========================================
   9. FORM FIELD RENDERING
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
   10. MODAL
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

          <button
            class="zv-modal-close"
            type="button"
            aria-label="Close"
          >×</button>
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
   12. PRODUCT EDITOR
======================================== */

async function openProductEditor(row) {
  const module = "products";
  const config = MODULES.products;

  const images = Array.isArray(row?.images)
    ? [...row.images]
    : [];

  const fieldsHTML = config.fields
    .map(field => fieldMarkup(field, row?.[field[0]]))
    .join("");

  const imageHTML = `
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
  `;

  const editor = openModal({
    title: row ? "Edit Product" : "Add Product",

    subtitle: row
      ? "Update product details below."
      : "Complete the product information.",

    wide: true,

    body: `
      <form id="product-editor-form" class="zv-form-grid">
        ${fieldsHTML}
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
          form="product-editor-form"
        >Save Product</button>
      </div>
    `
  });

  const form = $("#product-editor-form", editor.root);
  const imageList = $("#product-image-list", editor.root);
  const saveButton = $("#editor-save", editor.root);

  imageList?.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-image]");
    if (!removeButton) return;

    images.splice(Number(removeButton.dataset.removeImage), 1);
    renderImageThumbs(imageList, images);
  });

  $("#editor-cancel", editor.root).addEventListener("click", editor.close);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (isSaving) return;

    isSaving = true;
    setButtonBusy(saveButton, true);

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

      if (!payload.slug) {
        payload.slug = slugify(payload.name);
      }

      if (!payload.slug) {
        throw new Error("A valid product slug is required.");
      }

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

      payload.images = [...images];

      if (files.length) {
        const uploaded = await uploadProductImages(files);
        payload.images = [...images, ...uploaded];
      }

      payload.updated_at = new Date().toISOString();

      if (row) {
        const { error } = await sb
          .from(module)
          .update(payload)
          .eq("id", row.id);

        if (error) throw error;

      } else {
        const { error } = await sb
          .from(module)
          .insert(payload);

        if (error) throw error;
      }

      isSaving = false;
      editor.close();

      showToast(row ? "Product updated." : "Product created.");
      await navigateTo("products");

    } catch (error) {
      console.error("Save product error:", error);
      showToast(error.message || "Unable to save product.", true);

    } finally {
      isSaving = false;

      if (document.body.contains(saveButton)) {
        setButtonBusy(saveButton, false);
      }
    }
  });
}

/* ========================================
   13. SUPPORT MESSAGE EDITOR
======================================== */

function openSupportMessageEditor(row) {
  const isContacted = row.contacted === true;

  const contactRecord = isContacted
    ? `
      <div class="zv-field wide">
        <span>Contact Record</span>
        <p class="zv-help">
          Contacted on:
          <strong>${escapeHTML(formatDate(row.contacted_at, true))}</strong>
          <br>
          Contacted by:
          <strong>${escapeHTML(row.contacted_by || "—")}</strong>
        </p>
      </div>
    `
    : `
      <div class="zv-field wide">
        <span>Contact Record</span>
        <p class="zv-help">
          No contact record has been saved.
        </p>
      </div>
    `;

  const editor = openModal({
    title: "Customer Message",

    subtitle: "Read the enquiry and record customer contact.",

    wide: true,

    body: `
      <div class="zv-form-grid">

        <label class="zv-field">
          Customer Name
          <input value="${escapeHTML(row.name || "")}" readonly>
        </label>

        <label class="zv-field">
          Email
          <input value="${escapeHTML(row.email || "")}" readonly>
        </label>

        <label class="zv-field">
          Country
          <input value="${escapeHTML(row.country || "")}" readonly>
        </label>

        <label class="zv-field">
          Received
          <input value="${escapeHTML(formatDate(row.created_at, true))}" readonly>
        </label>

        <label class="zv-field wide">
          Customer Message
          <textarea rows="7" readonly>${escapeHTML(row.message || "")}</textarea>
        </label>

        <label class="zv-field">
          Message Status
          <select id="support-status">
            ${SUPPORT_STATUSES.map(status => `
              <option
                value="${status}"
                ${String(row.status || "new") === status ? "selected" : ""}
              >${status.replaceAll("_", " ")}</option>
            `).join("")}
          </select>
        </label>

        <label class="zv-field zv-checkline wide">
          <input
            id="support-contacted"
            type="checkbox"
            ${isContacted ? "checked" : ""}
          >
          Contacted the customer (Yes / No)
        </label>

        <div id="support-contact-record" class="zv-field wide">
          ${contactRecord}
        </div>

      </div>
    `,

    footer: `
      <button
        class="zv-btn zv-btn-ghost"
        id="support-delete"
        type="button"
      >Delete Message</button>

      <div class="zv-modal-foot-right">
        <button
          class="zv-btn zv-btn-ghost"
          id="support-cancel"
          type="button"
        >Close</button>

        <button
          class="zv-btn zv-btn-primary"
          id="support-save"
          type="button"
        >Save Changes</button>
      </div>
    `
  });

  const saveButton = $("#support-save", editor.root);
  const deleteButton = $("#support-delete", editor.root);
  const contactedCheckbox = $("#support-contacted", editor.root);
  const contactRecordArea = $("#support-contact-record", editor.root);

  $("#support-cancel", editor.root).addEventListener("click", editor.close);

  deleteButton.addEventListener("click", async () => {
    await deleteRecord("support_messages", row, editor);
  });

  contactedCheckbox.addEventListener("change", () => {
    if (contactedCheckbox.checked) {
      contactRecordArea.innerHTML = `
        <span>Contact Record</span>
        <p class="zv-help">
          The contact date and current staff member will be recorded when you save.
        </p>
      `;
    } else {
      contactRecordArea.innerHTML = `
        <span>Contact Record</span>
        <p class="zv-help">
          The contact record will be cleared when you save.
        </p>
      `;
    }
  });

  saveButton.addEventListener("click", async () => {
    if (isSaving) return;

    const status = $("#support-status", editor.root).value;
    const contacted = contactedCheckbox.checked;

    const now = new Date().toISOString();

    const payload = {
      status,
      contacted,
      updated_at: now
    };

    if (contacted) {
      if (row.contacted === true) {
        payload.contacted_at = row.contacted_at || now;
        payload.contacted_by = row.contacted_by || getCurrentStaffName();
      } else {
        payload.contacted_at = now;
        payload.contacted_by = getCurrentStaffName();
      }
    } else {
      payload.contacted_at = null;
      payload.contacted_by = null;
    }

    isSaving = true;
    setButtonBusy(saveButton, true, "Saving…");

    try {
      const { error } = await sb
        .from("support_messages")
        .update(payload)
        .eq("id", row.id);

      if (error) throw error;

      isSaving = false;
      editor.close();

      showToast("Support message updated.");
      await navigateTo("support_messages");

    } catch (error) {
      console.error("Save support message error:", error);
      showToast(error.message || "Unable to save support message.", true);

    } finally {
      isSaving = false;

      if (document.body.contains(saveButton)) {
        setButtonBusy(saveButton, false);
      }
    }
  });
}

/* ========================================
   14. DELETE RECORD
======================================== */

async function deleteRecord(table, row, editor = null) {
  const label = table === "support_messages"
    ? "this customer message"
    : "this product";

  const confirmed = window.confirm(
    `Delete ${label}? This cannot be undone.`
  );

  if (!confirmed) return;

  try {
    const { error } = await sb
      .from(table)
      .delete()
      .eq("id", row.id);

    if (error) throw error;

    if (editor) {
      editor.close();
    }

    showToast(
      table === "support_messages"
        ? "Customer message deleted."
        : "Product deleted."
    );

    await navigateTo(table);

  } catch (error) {
    console.error("Delete record error:", error);
    showToast(error.message || "Unable to delete record.", true);
  }
}

/* ========================================
   15. START APPLICATION
======================================== */

boot().catch(error => {
  console.error("Admin boot failed:", error);
  setLoginMessage(error.message || "Unable to start the admin application.");
});
