
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ZEVORA ADMIN — clean rebuild. One declaration per feature. */
const SUPABASE_URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";
const SUPABASE_KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";
const STORAGE_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const MODULES = {
  customers: {
    title: "Customers",
    subtitle: "Manage buyer contacts and company information.",
    columns: ["customer_no", "name", "company_name", "country", "email", "whatsapp"],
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
    subtitle: "Maintain your outdoor product catalogue and public visibility.",
    columns: ["product_code", "name", "category", "is_published", "created_at"],
    fields: [
      ["name", "Product name", "text", true],
      ["slug", "Slug (optional)", "text"],
      ["category", "Category", "select", true, ["Bags & Backpacks", "Camping Gear", "Outdoor Furniture", "Outdoor Apparel & Accessories", "Outdoor Tools & Equipment", "Travel & Outdoor Lifestyle", "Other"]],
      ["description", "Short description", "textarea"],
      ["specifications", "Specifications", "textarea"],
      ["materials", "Materials", "text"],
      ["available_options", "Available options", "textarea"],
      ["is_published", "Publish on website", "checkbox"]
    ]
  },
  suppliers: {
    title: "Suppliers",
    subtitle: "Keep factory contacts and sourcing notes in one place.",
    columns: ["supplier_no", "name", "country", "contact_name", "email", "status"],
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
  }
};

const DOCUMENT_TYPES = {
  PI: { label: "Proforma Invoice", title: "Proforma Invoice" },
  CI: { label: "Commercial Invoice", title: "Commercial Invoice" },
  PL: { label: "Packing List", title: "Packing List" },
  QUO: { label: "Quotation", title: "Quotation" },
  CT: { label: "Sales Contract", title: "Sales Contract" }
};

const CURRENCIES = ["USD", "EUR", "GBP", "AUD", "CAD", "CNY"];
const DOCUMENT_STATUSES = ["Draft", "Sent", "Confirmed", "Cancelled", "Paid"];

let currentView = "dashboard";
let signedInUser = null;
let currentProfile = null;
let activeRows = [];
let isSaving = false;
let toastTimer = null;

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
  if (Number.isNaN(date.getTime())) return escapeHTML(value);
  return new Intl.DateTimeFormat("en-GB", includeTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function money(value, currency = "USD") {
  const amount = Number(value || 0);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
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
    node.style.cssText = "position:fixed;right:22px;bottom:22px;z-index:99;max-width:min(420px,calc(100vw - 32px));padding:13px 16px;border-radius:11px;background:#315f4b;color:#fff;font:600 12px 'DM Sans',Arial;box-shadow:0 12px 35px #1b342633";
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

  if (node) {
    node.textContent = message;
    node.style.color = isError ? "#b64d3e" : "#4f8f78";
  }
}

function setLoading(container, message = "Loading workspace…") {
  container.innerHTML = `<div class="zv-loading">${escapeHTML(message)}</div>`;
}

function setButtonBusy(button, busy, label = "Saving…") {
  if (!button) return;

  if (busy) {
    button.dataset.originalLabel = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalLabel || button.textContent;
    button.disabled = false;
  }
}

function setApplicationVisible(isVisible) {
  $("#login-panel").hidden = isVisible;
  $("#app").hidden = !isVisible;
}

async function getProfile(user) {
  const { data, error } = await sb
    .from("user_profiles")
    .select("id,full_name,role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!data || !["admin", "staff"].includes(data.role)) {
    throw new Error("Your account does not have ZEVORA workspace access. Ask an administrator to check your user profile.");
  }

  return data;
}

async function enterWorkspace(user) {
  signedInUser = user;

  try {
    currentProfile = await getProfile(user);

    $("#user-email").textContent = user.email || "";
    $("#sidebar-user-name").textContent = currentProfile.full_name || user.email || "ZEVORA Team";
    $("#sidebar-user-role").textContent = currentProfile.role;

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
    } else {
      signedInUser = null;
      currentProfile = null;
      setApplicationVisible(false);
      setLoginMessage("You have signed out.", false);
    }
  });

  $("#side-nav").addEventListener("click", event => {
    const button = event.target.closest("[data-view]");
    if (button) navigateTo(button.dataset.view);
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

async function navigateTo(view) {
  const allowedViews = ["dashboard", "customers", "products", "suppliers", "documents"];

  currentView = allowedViews.includes(view) ? view : "dashboard";

  $$("#side-nav [data-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.view === currentView);
  });

  $("#view-title").textContent =
    currentView === "dashboard"
      ? "Overview"
      : MODULES[currentView]?.title || "Documents";

  const area = $("#view-content");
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
    area.innerHTML = `<div class="zv-error">${escapeHTML(error.message || "Unable to load this page.")}</div>`;
  }
}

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
          ["customers", "Customers", "Maintain buyer contacts and company details."],
          ["products", "Products", "Update product descriptions, images and publishing."],
          ["suppliers", "Suppliers", "Keep factory contacts and sourcing notes."],
          ["documents", "Documents", "Create and export PI/CI, PL, QUO and Contract files."]
        ].map(item => `
          <button class="zv-shortcut" type="button" data-shortcut="${item[0]}">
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
    button.addEventListener("click", () => navigateTo(button.dataset.shortcut));
  });
}

function displayCell(table, key, row) {
  const value = row[key];

  if (key === "is_published") {
    return `<span class="zv-badge ${value ? "" : "zv-badge-muted"}">${value ? "Published" : "Draft"}</span>`;
  }

  if (key === "status") {
    return `<span class="zv-badge ${String(value).toLowerCase() === "active" ? "" : "zv-badge-orange"}">${escapeHTML(value || "—")}</span>`;
  }

  if (key === "created_at" || key === "updated_at") {
    return escapeHTML(formatDate(value));
  }

  if (key === "total") {
    return escapeHTML(money(value, row.currency));
  }

  if (key === "product_code" || key === "customer_no" || key === "supplier_no" || key === "document_no") {
    return `<span class="zv-cell-main">${escapeHTML(value || "—")}</span>`;
  }

  if (key === "name") {
    return `<span class="zv-cell-main">${escapeHTML(value || "—")}</span>`;
  }

  if (key === "email") {
    return escapeHTML(value || "—");
  }

  return escapeHTML(value || "—");
}

function actionButtons(row, module) {
  const id = escapeHTML(row.id);

  if (module === "documents") {
    return `
      <div class="zv-row-actions">
        <button class="zv-icon-btn" data-action="edit" data-id="${id}">Edit</button>
        <button class="zv-icon-btn" data-action="excel" data-id="${id}">Excel</button>
        <button class="zv-icon-btn" data-action="pdf" data-id="${id}">PDF</button>
        <button class="zv-icon-btn" data-action="delete" data-id="${id}">Delete</button>
      </div>
    `;
  }

  return `
    <div class="zv-row-actions">
      <button class="zv-icon-btn" data-action="edit" data-id="${id}">Edit</button>
      <button class="zv-icon-btn" data-action="delete" data-id="${id}">Delete</button>
    </div>
  `;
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
        <input id="module-search" type="search" placeholder="Search ${escapeHTML(config.title.toLowerCase())}…">
        <button class="zv-btn zv-btn-primary" id="add-record" type="button">
          ＋ Add ${escapeHTML(config.title.slice(0, -1) || config.title)}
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
            <tr>${headers}<th>Actions</th></tr>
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

    $("#module-rows", area).innerHTML = renderModuleRows(filtered, config, module);
  });

  $("#module-rows", area).addEventListener("click", event => {
    handleTableAction(event, module);
  });
}

function renderModuleRows(rows, config, module) {
  if (!rows.length) {
    return `
      <tr>
        <td colspan="${config.columns.length + 1}">
          <div class="zv-empty">
            <strong>No records yet</strong>
            Add your first ${escapeHTML(config.title.toLowerCase().replace(/s$/, ""))} record to get started.
          </div>
        </td>
      </tr>
    `;
  }

  return rows.map(row => `
    <tr>
      ${config.columns.map(key => `<td>${displayCell(module, key, row)}</td>`).join("")}
      <td>${actionButtons(row, module)}</td>
    </tr>
  `).join("");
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

function fieldMarkup(field, value) {
  const [name, label, type, required, options] = field;
  const safeValue = value ?? "";
  const requiredAttr = required ? "required" : "";
  const wide = type === "textarea" ? "wide" : "";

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
      <label class="zv-field ${wide}">
        ${escapeHTML(label)}
        <select name="${name}" ${requiredAttr}>
          ${(options || []).map(option => `
            <option value="${escapeHTML(option)}" ${String(safeValue) === option ? "selected" : ""}>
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
      <input name="${name}" type="${type}" value="${escapeHTML(safeValue)}" ${requiredAttr}>
    </label>
  `;
}

function openModal({ title, subtitle = "", body, footer, wide = false }) {
  const root = $("#modal-root");

  root.innerHTML = `
    <div class="zv-modal-backdrop">
      <section class="zv-modal ${wide ? "zv-modal-wide" : ""}" role="dialog" aria-modal="true">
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

async function openModuleEditor(module, row) {
  const config = MODULES[module];
  const isProduct = module === "products";
  const images = [...(row?.images || [])];

  const fieldsHTML = config.fields
    .map(field => fieldMarkup(field, row?.[field[0]]))
    .join("");

  const imageHTML = isProduct ? `
    <div class="zv-field wide">
      <span>Product images</span>
      <input id="product-image-files" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple>
      <p class="zv-help">JPG, PNG, WEBP, GIF or AVIF. Maximum 6 MB per image. Existing images remain unless you remove them below.</p>
      <div id="product-image-list" class="zv-image-list">
        ${images.map((url, index) => `
          <div class="zv-image-thumb">
            <img src="${escapeHTML(url)}" alt="Product image ${index + 1}">
            <button type="button" data-remove-image="${index}" aria-label="Remove image">×</button>
          </div>
        `).join("")}
      </div>
    </div>
  ` : "";

  const editor = openModal({
    title: row ? `Edit ${config.title.slice(0, -1)}` : `Add ${config.title.slice(0, -1)}`,
    subtitle: row
      ? "Update the record details below."
      : "Complete the information and save the new record.",
    body: `<form id="module-editor-form" class="zv-form-grid">${fieldsHTML}${imageHTML}</form>`,
    footer: `
      <button class="zv-btn zv-btn-ghost" id="editor-cancel" type="button">Cancel</button>
      <div class="zv-modal-foot-right">
        <button class="zv-btn zv-btn-primary" id="editor-save" type="submit" form="module-editor-form">Save record</button>
      </div>
    `
  });

  const form = $("#module-editor-form", editor.root);
  const imageList = $("#product-image-list", editor.root);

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

    isSaving = true;

    const saveButton = $("#editor-save", editor.root);
    setButtonBusy(saveButton, true);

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

      if (module === "products") {
        if (!payload.slug) payload.slug = slugify(payload.name);
        if (!payload.slug) throw new Error("A valid product slug is required.");

        payload.images = images;

        const files = [...($("#product-image-files", editor.root)?.files || [])];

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

      if (row) {
        payload.updated_at = new Date().toISOString();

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

      showToast(row ? "Record updated." : "Record created.");
      await navigateTo(module);
    } catch (error) {
      console.error("Save record error:", error);
      showToast(error.message || "Unable to save record.", true);
    } finally {
      isSaving = false;

      if (document.body.contains(saveButton)) {
        setButtonBusy(saveButton, false);
      }
    }
  });
}

function renderImageThumbs(container, images) {
  container.innerHTML = images.map((url, index) => `
    <div class="zv-image-thumb">
      <img src="${escapeHTML(url)}" alt="Product image ${index + 1}">
      <button type="button" data-remove-image="${index}" aria-label="Remove image">×</button>
    </div>
  `).join("");
}

async function uploadProductImages(files) {
  const uploadedUrls = [];

  for (const file of files) {
    const extension = (file.name.split(".").pop() || "jpg")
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
      throw new Error("Image uploaded but the public URL could not be created.");
    }

    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}

async function deleteRecord(table, row) {
  const confirmed = window.confirm(
    `Delete this ${table.slice(0, -1)} record? This cannot be undone.`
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

/* ---------------------------- DOCUMENTS ---------------------------- */

async function renderDocuments(area) {
  const { data, error } = await sb
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  activeRows = data || [];

  area.innerHTML = `
    <div class="zv-page-intro">
      <div>
        <h2>Documents</h2>
        <p>Create and manage PI/CI, PL, QUO and sales contracts.</p>
      </div>

      <div class="zv-toolbar">
        <input id="document-search" type="search" placeholder="Search documents…">

        <div class="zv-document-adds" style="display:flex;flex-wrap:wrap;gap:8px">
          <button
            class="zv-btn zv-btn-primary"
            type="button"
            data-new-document-type="PI"
          >＋ Add PI/CI</button>

          <button
            class="zv-btn zv-btn-soft"
            type="button"
            data-new-document-type="PL"
          >＋ Add PL</button>

          <button
            class="zv-btn zv-btn-soft"
            type="button"
            data-new-document-type="QUO"
          >＋ Add QUO</button>

          <button
            class="zv-btn zv-btn-soft"
            type="button"
            data-new-document-type="CT"
          >＋ Add CT</button>
        </div>
      </div>
    </div>

    <div class="zv-panel">
      <div class="zv-panel-head">
        <div>
          <h3>${activeRows.length} documents</h3>
          <p>Document numbers are assigned automatically by the database.</p>
        </div>
      </div>

      <div class="zv-table-wrap">
        <table class="zv-table">
          <thead>
            <tr>
              <th>Document No.</th>
              <th>Document</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Currency</th>
              <th>Total</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody id="document-rows">
            ${renderDocumentRows(activeRows)}
          </tbody>
        </table>
      </div>
    </div>
  `;

  /* Four separate Add buttons.
     PI and CI share one entry, but retain the PI/CI type selector. */
  $$("[data-new-document-type]", area).forEach(button => {
    button.addEventListener("click", async () => {
      try {
        await openDocumentEditor(null, button.dataset.newDocumentType);
      } catch (error) {
        console.error("Open document editor error:", error);
        showToast(error.message || "Unable to open document editor.", true);
      }
    });
  });

  $("#document-search", area).addEventListener("input", event => {
    const term = event.target.value.trim().toLowerCase();

    const filtered = activeRows.filter(row => [
      row.document_no,
      row.document_title,
      row.customer_name,
      row.document_type,
      row.status
    ].some(value => String(value || "").toLowerCase().includes(term)));

    $("#document-rows", area).innerHTML = renderDocumentRows(filtered);
  });

  $("#document-rows", area).addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const row = activeRows.find(item => item.id === button.dataset.id);
    if (!row) return;

    if (button.dataset.action === "edit") {
      try {
        await openDocumentEditor(row);
      } catch (error) {
        console.error("Open document editor error:", error);
        showToast(error.message || "Unable to open document editor.", true);
      }
    }

    if (button.dataset.action === "delete") {
      await deleteRecord("documents", row);
    }

    if (button.dataset.action === "excel") {
      await exportDocumentExcel(row);
    }

    if (button.dataset.action === "pdf") {
      exportDocumentPDF(row);
    }
  });
}

function renderDocumentRows(rows) {
  if (!rows.length) {
    return `
      <tr>
        <td colspan="8">
          <div class="zv-empty">
            <strong>No documents yet</strong>
            Create a PI, CI, PL, quotation or contract to get started.
          </div>
        </td>
      </tr>
    `;
  }

  return rows.map(row => `
    <tr>
      <td>
        <span class="zv-cell-main">${escapeHTML(row.document_no)}</span>
        <span class="zv-cell-sub">${escapeHTML(row.document_type)}</span>
      </td>

      <td>${escapeHTML(row.document_title || DOCUMENT_TYPES[row.document_type]?.title || row.document_type)}</td>
      <td>${escapeHTML(row.customer_name || "—")}</td>
      <td>${escapeHTML(formatDate(row.document_date))}</td>
      <td>${escapeHTML(row.currency || "USD")}</td>
      <td class="zv-cell-main">${escapeHTML(money(row.total, row.currency))}</td>

      <td>
        <span class="zv-badge ${row.status === "Draft" ? "zv-badge-muted" : ""}">
          ${escapeHTML(row.status || "Draft")}
        </span>
      </td>

      <td>${actionButtons(row, "documents")}</td>
    </tr>
  `).join("");
}

function normaliseDocumentItems(items) {
  if (!Array.isArray(items)) return [];

  return items.map(item => ({
    product_id: item.product_id || null,
    sku: item.sku || "",
    description: item.description || item.name || "",
    quantity: Number(item.quantity ?? item.qty ?? 1),
    unit: item.unit || "pcs",
    unit_price: Number(item.unit_price ?? item.price ?? 0),
    amount: Number(item.amount ?? ((item.quantity ?? item.qty ?? 1) * (item.unit_price ?? item.price ?? 0))),
    remarks: item.remarks || ""
  }));
}

/* requestedType determines which Add button was clicked.
   PI/CI share an entry and retain a two-option type selector.
   PL, QUO and CT each open directly as their own document type. */
async function openDocumentEditor(row, requestedType = "PI") {
  const customersResult = await sb
    .from("customers")
    .select("id,name,company_name,country,email,phone,whatsapp,address")
    .order("name");

  if (customersResult.error) throw customersResult.error;

  const customers = customersResult.data || [];

  const initialType = row?.document_type || requestedType;

  if (!DOCUMENT_TYPES[initialType]) {
    throw new Error("Unknown document type.");
  }

  const availableTypes = row
    ? [initialType]
    : (initialType === "PI" || initialType === "CI"
        ? ["PI", "CI"]
        : [initialType]);

  const items = normaliseDocumentItems(row?.items || []);

  if (!items.length) {
    items.push({
      product_id: null,
      sku: "",
      description: "",
      quantity: 1,
      unit: "pcs",
      unit_price: 0,
      amount: 0,
      remarks: ""
    });
  }

  const buyer = row?.buyer_info && typeof row.buyer_info === "object"
    ? row.buyer_info
    : {};

  const seller = row?.seller_info && typeof row.seller_info === "object"
    ? row.seller_info
    : {};

  const shippingInfo = row?.shipping_info && typeof row.shipping_info === "object"
    ? row.shipping_info
    : {};

  const extra = row?.extra_data && typeof row.extra_data === "object"
    ? row.extra_data
    : {};

  const customerOptions = [
    `<option value="">Select customer (optional)</option>`,
    ...customers.map(customer => `
      <option
        value="${escapeHTML(customer.id)}"
        ${row?.customer_id === customer.id ? "selected" : ""}
      >
        ${escapeHTML(customer.name)}
        ${customer.company_name ? ` · ${escapeHTML(customer.company_name)}` : ""}
      </option>
    `)
  ].join("");

  const editor = openModal({
    title: row ? "Edit document" : `Create ${DOCUMENT_TYPES[initialType].label}`,
    subtitle: row
      ? "Document number, type and date are locked after creation."
      : initialType === "PI"
        ? "Create a PI or switch to CI using the document type selector."
        : "The document number will be generated automatically.",
    wide: true,

    body: `
      <form id="document-editor-form">
        <div class="zv-form-grid">

          <label class="zv-field">
            Document type
            <select
              name="document_type"
              id="doc-type"
              ${row || availableTypes.length === 1 ? "disabled" : ""}
            >
              ${availableTypes.map(key => `
                <option value="${key}" ${initialType === key ? "selected" : ""}>
                  ${key} · ${escapeHTML(DOCUMENT_TYPES[key].label)}
                </option>
              `).join("")}
            </select>
          </label>

          <label class="zv-field">
            Document title
            <input
              name="document_title"
              id="doc-title"
              value="${escapeHTML(row?.document_title || DOCUMENT_TYPES[initialType].title)}"
              required
            >
          </label>

          <label class="zv-field">
            Document number
            <input value="${escapeHTML(row?.document_no || "Assigned on save")}" disabled>
          </label>

          <label class="zv-field">
            Document date
            <input
              name="document_date"
              type="date"
              value="${escapeHTML(row?.document_date || new Date().toISOString().slice(0, 10))}"
              ${row ? "disabled" : "required"}
            >
          </label>

          <label class="zv-field">
            Customer
            <select name="customer_id" id="doc-customer">
              ${customerOptions}
            </select>
          </label>

          <label class="zv-field">
            Buyer / customer name
            <input
              name="customer_name"
              id="doc-customer-name"
              value="${escapeHTML(row?.customer_name || buyer.name || "")}"
              required
            >
          </label>

          <label class="zv-field">
            Currency
            <select name="currency">
              ${CURRENCIES.map(currency => `
                <option value="${currency}" ${(row?.currency || "USD") === currency ? "selected" : ""}>
                  ${currency}
                </option>
              `).join("")}
            </select>
          </label>

          <label class="zv-field">
            Status
            <select name="status">
              ${DOCUMENT_STATUSES.map(status => `
                <option value="${status}" ${(row?.status || "Draft") === status ? "selected" : ""}>
                  ${status}
                </option>
              `).join("")}
            </select>
          </label>

          <label class="zv-field">
            Valid until
            <input name="valid_until" type="date" value="${escapeHTML(row?.valid_until || "")}">
          </label>

          <label class="zv-field">
            Due date
            <input name="due_date" type="date" value="${escapeHTML(row?.due_date || "")}">
          </label>

          <div class="zv-section-title">Buyer and shipping information</div>

          <label class="zv-field">
            Buyer company
            <input name="buyer_company" value="${escapeHTML(buyer.company_name || "")}">
          </label>

          <label class="zv-field">
            Buyer email
            <input name="buyer_email" type="email" value="${escapeHTML(buyer.email || "")}">
          </label>

          <label class="zv-field">
            Buyer address
            <textarea name="buyer_address">${escapeHTML(buyer.address || "")}</textarea>
          </label>

          <label class="zv-field">
            Seller / exporter
            <textarea name="seller_company">${escapeHTML(seller.company_name || "ZEVORA CHINA SOURCING")}</textarea>
          </label>

          <label class="zv-field">
            Payment terms
            <input
              name="payment_terms"
              value="${escapeHTML(row?.payment_terms || "")}"
              placeholder="e.g. 30% deposit, 70% before shipment"
            >
          </label>

          <label class="zv-field">
            Incoterms
            <input
              name="incoterms"
              value="${escapeHTML(row?.incoterms || "")}"
              placeholder="e.g. FOB Shenzhen"
            >
          </label>

          <label class="zv-field">
            Port of loading
            <input name="port_of_loading" value="${escapeHTML(row?.port_of_loading || "")}">
          </label>

          <label class="zv-field">
            Destination
            <input name="destination" value="${escapeHTML(row?.destination || "")}">
          </label>

          <label class="zv-field">
            Shipping method
            <input
              name="shipping_method"
              value="${escapeHTML(shippingInfo.method || "")}"
              placeholder="Sea / Air / Express"
            >
          </label>

          <label class="zv-field">
            Shipping marks
            <input name="shipping_marks" value="${escapeHTML(extra.shipping_marks || "")}">
          </label>

          <div class="zv-section-title">Product items</div>

          <div class="zv-field wide">
            <div class="zv-items-wrap">
              <table class="zv-items-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Description</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Unit price</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="doc-item-rows"></tbody>
              </table>
            </div>

            <button type="button" id="add-doc-item" class="zv-btn zv-btn-soft" style="margin-top:10px">
              ＋ Add item
            </button>
          </div>

          <label class="zv-field">
            Discount
            <input name="discount" id="doc-discount" type="number" min="0" step="0.01" value="${escapeHTML(row?.discount ?? 0)}">
          </label>

          <label class="zv-field">
            Shipping charge
            <input name="shipping" id="doc-shipping" type="number" min="0" step="0.01" value="${escapeHTML(row?.shipping ?? 0)}">
          </label>

          <label class="zv-field">
            Other charges
            <input name="other_charges" id="doc-other" type="number" min="0" step="0.01" value="${escapeHTML(row?.other_charges ?? 0)}">
          </label>

          <label class="zv-field">
            Remarks
            <textarea name="remarks">${escapeHTML(row?.remarks || "")}</textarea>
          </label>

        </div>

        <div class="zv-doc-total">
          <div class="zv-total-line">
            <span>Subtotal</span>
            <strong id="doc-subtotal">${escapeHTML(money(row?.subtotal || 0, row?.currency || "USD"))}</strong>
          </div>

          <div class="zv-total-line">
            <span>Discount</span>
            <strong id="doc-discount-view">${escapeHTML(money(row?.discount || 0, row?.currency || "USD"))}</strong>
          </div>

          <div class="zv-total-line">
            <span>Shipping + other</span>
            <strong id="doc-extra-view">${escapeHTML(money(Number(row?.shipping || 0) + Number(row?.other_charges || 0), row?.currency || "USD"))}</strong>
          </div>

          <div class="zv-total-line zv-total-grand">
            <span>Total</span>
            <strong id="doc-total">${escapeHTML(money(row?.total || 0, row?.currency || "USD"))}</strong>
          </div>
        </div>
      </form>
    `,

    footer: `
      <span class="zv-help">Numbers are assigned by the database and cannot be edited.</span>
      <div class="zv-modal-foot-right">
        <button id="doc-cancel" class="zv-btn zv-btn-ghost" type="button">Cancel</button>
        <button id="doc-save" class="zv-btn zv-btn-primary" type="submit" form="document-editor-form">Save document</button>
      </div>
    `
  });

  const form = $("#document-editor-form", editor.root);
  const itemBody = $("#doc-item-rows", editor.root);

  const updateDocumentTotals = () => {
    const currency = $("[name='currency']", form).value || "USD";

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0),
      0
    );

    const discount = Math.max(0, Number($("#doc-discount", editor.root).value || 0));
    const shipping = Math.max(0, Number($("#doc-shipping", editor.root).value || 0));
    const other = Math.max(0, Number($("#doc-other", editor.root).value || 0));
    const total = Math.max(0, subtotal - discount + shipping + other);

    $("#doc-subtotal", editor.root).textContent = money(subtotal, currency);
    $("#doc-discount-view", editor.root).textContent = money(discount, currency);
    $("#doc-extra-view", editor.root).textContent = money(shipping + other, currency);
    $("#doc-total", editor.root).textContent = money(total, currency);

    $$("[data-item-index]", itemBody).forEach((tr, index) => {
      const amountNode = $("[data-item-amount]", tr);

      if (amountNode) {
        amountNode.textContent = money(
          Number(items[index].quantity || 0) * Number(items[index].unit_price || 0),
          currency
        );
      }
    });

    return { subtotal, discount, shipping, other, total };
  };

  const renderItems = () => {
    itemBody.innerHTML = items.map((item, index) => `
      <tr data-item-index="${index}">
        <td>
          <input data-item="sku" value="${escapeHTML(item.sku)}" aria-label="SKU">
        </td>

        <td>
          <input class="zv-item-desc" data-item="description" value="${escapeHTML(item.description)}" aria-label="Description" required>
        </td>

        <td>
          <input data-item="quantity" type="number" min="0.01" step="0.01" value="${escapeHTML(item.quantity)}" aria-label="Quantity">
        </td>

        <td>
          <input data-item="unit" value="${escapeHTML(item.unit || "pcs")}" aria-label="Unit">
        </td>

        <td>
          <input data-item="unit_price" type="number" min="0" step="0.01" value="${escapeHTML(item.unit_price)}" aria-label="Unit price">
        </td>

        <td>
          <strong data-item-amount>${escapeHTML(money(Number(item.quantity) * Number(item.unit_price), "USD"))}</strong>
        </td>

        <td>
          <button type="button" class="zv-icon-btn" data-remove-item="${index}">×</button>
        </td>
      </tr>
    `).join("");

    updateDocumentTotals();
  };

  renderItems();

  $("#add-doc-item", editor.root).addEventListener("click", () => {
    items.push({
      product_id: null,
      sku: "",
      description: "",
      quantity: 1,
      unit: "pcs",
      unit_price: 0,
      amount: 0,
      remarks: ""
    });

    renderItems();
  });

  itemBody.addEventListener("input", event => {
    const input = event.target.closest("[data-item]");
    if (!input) return;

    const tr = input.closest("[data-item-index]");
    const item = items[Number(tr.dataset.itemIndex)];
    const key = input.dataset.item;

    item[key] = key === "quantity" || key === "unit_price"
      ? Number(input.value || 0)
      : input.value;

    item.amount = Number(item.quantity || 0) * Number(item.unit_price || 0);

    updateDocumentTotals();
  });

  itemBody.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-item]");
    if (!removeButton) return;

    items.splice(Number(removeButton.dataset.removeItem), 1);

    if (!items.length) {
      items.push({
        product_id: null,
        sku: "",
        description: "",
        quantity: 1,
        unit: "pcs",
        unit_price: 0,
        amount: 0,
        remarks: ""
      });
    }

    renderItems();
  });

  ["doc-discount", "doc-shipping", "doc-other"].forEach(id => {
    $(`#${id}`, editor.root).addEventListener("input", updateDocumentTotals);
  });

  $("[name='currency']", form).addEventListener("change", updateDocumentTotals);

  $("#doc-type", editor.root).addEventListener("change", event => {
    const selectedType = event.target.value;
    const config = DOCUMENT_TYPES[selectedType];

    if (config) {
      $("#doc-title", editor.root).value = config.title;
    }
  });

  $("#doc-customer", editor.root).addEventListener("change", event => {
    const customer = customers.find(item => item.id === event.target.value);
    if (!customer) return;

    $("#doc-customer-name", editor.root).value = customer.name || "";
    $("[name='buyer_company']", form).value = customer.company_name || "";
    $("[name='buyer_email']", form).value = customer.email || "";
    $("[name='buyer_address']", form).value = customer.address || "";
  });

  $("#doc-cancel", editor.root).addEventListener("click", editor.close);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (isSaving) return;

    const formData = new FormData(form);
    const totalData = updateDocumentTotals();

    const cleanedItems = items.map(item => ({
      ...item,
      quantity: Number(item.quantity || 0),
      unit_price: Number(item.unit_price || 0),
      amount: Number(item.quantity || 0) * Number(item.unit_price || 0)
    }));

    if (!cleanedItems.some(item => item.description.trim())) {
      showToast("Add at least one product description.", true);
      return;
    }

    if (cleanedItems.some(item =>
      !item.description.trim() ||
      item.quantity <= 0 ||
      item.unit_price < 0
    )) {
      showToast("Check each item description, quantity and unit price.", true);
      return;
    }

    const customerId = formData.get("customer_id") || null;
    const selectedCustomer = customers.find(customer => customer.id === customerId);

    const buyerInfo = {
      name: String(formData.get("customer_name") || "").trim(),
      company_name: String(formData.get("buyer_company") || "").trim(),
      email: String(formData.get("buyer_email") || "").trim(),
      address: String(formData.get("buyer_address") || "").trim(),
      country: selectedCustomer?.country || "",
      phone: selectedCustomer?.phone || "",
      whatsapp: selectedCustomer?.whatsapp || ""
    };

    /* Read the selected type directly from the selector.
       Disabled selectors are not included in FormData. */
    const selectedDocumentType = row
      ? row.document_type
      : $("#doc-type", editor.root).value;

    if (!DOCUMENT_TYPES[selectedDocumentType]) {
      showToast("Please select a valid document type.", true);
      return;
    }

    const payload = {
      document_type: selectedDocumentType,
      document_title: String(formData.get("document_title") || "").trim(),
      customer_id: customerId,
      customer_name: buyerInfo.name,
      document_date: row ? row.document_date : formData.get("document_date"),
      valid_until: formData.get("valid_until") || null,
      due_date: formData.get("due_date") || null,
      currency: formData.get("currency") || "USD",
      status: formData.get("status") || "Draft",
      subtotal: totalData.subtotal,
      discount: totalData.discount,
      shipping: totalData.shipping,
      other_charges: totalData.other,
      total: totalData.total,
      payment_terms: String(formData.get("payment_terms") || "").trim() || null,
      incoterms: String(formData.get("incoterms") || "").trim() || null,
      port_of_loading: String(formData.get("port_of_loading") || "").trim() || null,
      destination: String(formData.get("destination") || "").trim() || null,
      seller_info: {
        company_name: String(formData.get("seller_company") || "").trim()
      },
      buyer_info: buyerInfo,
      shipping_info: {
        method: String(formData.get("shipping_method") || "").trim()
      },
      items: cleanedItems,
      extra_data: {
        shipping_marks: String(formData.get("shipping_marks") || "").trim()
      },
      remarks: String(formData.get("remarks") || "").trim() || null
    };

    isSaving = true;

    const saveButton = $("#doc-save", editor.root);
    setButtonBusy(saveButton, true, "Saving document…");

    try {
      if (row) {
        const { error } = await sb
          .from("documents")
          .update(payload)
          .eq("id", row.id);

        if (error) throw error;
      } else {
        const { error } = await sb
          .from("documents")
          .insert(payload);

        if (error) throw error;
      }

      isSaving = false;
      editor.close();

      showToast(
        row
          ? "Document updated."
          : "Document created. Its number was assigned automatically."
      );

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

async function loadExcelLibrary() {
  if (window.XLSX) return window.XLSX;

  await new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
    script.onload = resolve;
    script.onerror = () => reject(
      new Error("Unable to load Excel export library. Check your network connection.")
    );

    document.head.append(script);
  });

  if (!window.XLSX) {
    throw new Error("Excel export library did not initialise.");
  }

  return window.XLSX;
}

async function exportDocumentExcel(row) {
  try {
    const XLSX = await loadExcelLibrary();
    const items = normaliseDocumentItems(row.items);

    const summary = [
      ["Document", row.document_title || DOCUMENT_TYPES[row.document_type]?.title || row.document_type],
      ["Document No.", row.document_no],
      ["Document Date", row.document_date],
      ["Customer", row.customer_name],
      ["Currency", row.currency],
      ["Status", row.status],
      ["Payment Terms", row.payment_terms || ""],
      ["Incoterms", row.incoterms || ""],
      ["Port of Loading", row.port_of_loading || ""],
      ["Destination", row.destination || ""],
      ["Subtotal", Number(row.subtotal || 0)],
      ["Discount", Number(row.discount || 0)],
      ["Shipping", Number(row.shipping || 0)],
      ["Other Charges", Number(row.other_charges || 0)],
      ["Total", Number(row.total || 0)],
      ["Remarks", row.remarks || ""]
    ];

    const itemRows = [
      ["SKU", "Description", "Quantity", "Unit", "Unit Price", "Amount", "Remarks"],
      ...items.map(item => [
        item.sku,
        item.description,
        item.quantity,
        item.unit,
        item.unit_price,
        item.amount,
        item.remarks
      ])
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(summary),
      "Document"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(itemRows),
      "Items"
    );

    const safeName = String(row.document_no || "ZEVORA-document")
      .replace(/[^a-zA-Z0-9_-]/g, "-");

    XLSX.writeFile(workbook, `${safeName}.xlsx`);
  } catch (error) {
    console.error("Excel export error:", error);
    showToast(error.message || "Excel export failed.", true);
  }
}

function exportDocumentPDF(row) {
  const items = normaliseDocumentItems(row.items);
  const currency = escapeHTML(row.currency || "USD");

  const itemRows = items.map(item => `
    <tr>
      <td>${escapeHTML(item.sku)}</td>
      <td>${escapeHTML(item.description)}</td>
      <td>${escapeHTML(item.quantity)}</td>
      <td>${escapeHTML(item.unit)}</td>
      <td>${escapeHTML(money(item.unit_price, row.currency))}</td>
      <td>${escapeHTML(money(item.amount, row.currency))}</td>
    </tr>
  `).join("");

  const buyer = row.buyer_info && typeof row.buyer_info === "object"
    ? row.buyer_info
    : {};

  const seller = row.seller_info && typeof row.seller_info === "object"
    ? row.seller_info
    : {};

  const printWindow = window.open("", "_blank", "width=1000,height=800");

  if (!printWindow) {
    showToast("Please allow pop-ups to print or save as PDF.", true);
    return;
  }

  printWindow.document.write(`
    <!doctype html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${escapeHTML(row.document_no)}</title>

      <style>
        *{box-sizing:border-box}
        body{font:12px Arial,sans-serif;color:#27372e;margin:36px}
        header{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #315f4b;padding-bottom:18px}
        h1{font-size:22px;margin:0 0 7px;color:#315f4b}
        h2{font-size:14px;margin:24px 0 9px}
        small{color:#718078}
        .meta{line-height:1.7;text-align:right}
        .parties{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin:22px 0}
        .parties p{white-space:pre-line;line-height:1.6}
        table{width:100%;border-collapse:collapse;margin-top:18px}
        th,td{border-bottom:1px solid #e3e9e3;padding:10px 8px;text-align:left}
        th{background:#f1f5f1;font-size:10px;text-transform:uppercase}
        .totals{width:300px;margin:20px 0 0 auto}
        .totals div{display:flex;justify-content:space-between;padding:6px 0}
        .grand{border-top:1px solid #9aa99f;font-weight:bold;font-size:15px}
        .notes{margin-top:25px;white-space:pre-line;line-height:1.6}
        .foot{margin-top:45px;border-top:1px solid #e2e8e2;padding-top:12px;color:#87948b;font-size:10px}
        @media print{body{margin:15mm}button{display:none}}
      </style>
    </head>

    <body>
      <header>
        <div>
          <h1>ZEVORA CHINA SOURCING</h1>
          <strong>${escapeHTML(row.document_title || DOCUMENT_TYPES[row.document_type]?.title || row.document_type)}</strong>
          <p><small>${escapeHTML(row.document_no || "")}</small></p>
        </div>

        <div class="meta">
          <strong>Date:</strong> ${escapeHTML(formatDate(row.document_date))}<br>
          <strong>Status:</strong> ${escapeHTML(row.status || "Draft")}<br>
          <strong>Currency:</strong> ${currency}
        </div>
      </header>

      <div class="parties">
        <div>
          <h2>Seller / Exporter</h2>
          <p>${escapeHTML(seller.company_name || "ZEVORA CHINA SOURCING")}</p>
        </div>

        <div>
          <h2>Buyer / Customer</h2>
          <p>${escapeHTML(row.customer_name || buyer.name || "")}
${escapeHTML(buyer.company_name || "")}
${escapeHTML(buyer.email || "")}
${escapeHTML(buyer.address || "")}</p>
        </div>
      </div>

      <h2>Product Details</h2>

      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Description</th>
            <th>Qty</th>
            <th>Unit</th>
            <th>Unit Price</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <div class="totals">
        <div>
          <span>Subtotal</span>
          <strong>${escapeHTML(money(row.subtotal, row.currency))}</strong>
        </div>

        <div>
          <span>Discount</span>
          <strong>${escapeHTML(money(row.discount, row.currency))}</strong>
        </div>

        <div>
          <span>Shipping</span>
          <strong>${escapeHTML(money(row.shipping, row.currency))}</strong>
        </div>

        <div>
          <span>Other charges</span>
          <strong>${escapeHTML(money(row.other_charges, row.currency))}</strong>
        </div>

        <div class="grand">
          <span>Total</span>
          <strong>${escapeHTML(money(row.total, row.currency))}</strong>
        </div>
      </div>

      <h2>Terms & Shipping</h2>

      <p>
        Payment terms: ${escapeHTML(row.payment_terms || "—")}<br>
        Incoterms: ${escapeHTML(row.incoterms || "—")}<br>
        Port of loading: ${escapeHTML(row.port_of_loading || "—")}<br>
        Destination: ${escapeHTML(row.destination || "—")}
      </p>

      <div class="notes">
        <strong>Remarks</strong><br>
        ${escapeHTML(row.remarks || "")}
      </div>

      <div class="foot">
        ZEVORA CHINA SOURCING · This document was generated from the ZEVORA business workspace.
      </div>

      <script>
        window.onload = () => window.print();
      <\/script>
    </body>
    </html>
  `);

  printWindow.document.close();
}

boot().catch(error => {
  console.error("Admin boot failed:", error);
  setLoginMessage(error.message || "Unable to start the admin application.");
});
