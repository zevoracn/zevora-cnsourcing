import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* =========================================================
   ZEVORA FRONT-END
   Public product catalogue + product detail + inquiry form
========================================================= */

const SUPABASE_URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (selector, root = document) => root.querySelector(selector);

function escapeHTML(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function safeText(value) {
  return String(value ?? "").trim();
}

function setYear() {
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
}

function initNavigation() {
  const button = $(".menu-btn");
  const nav = $(".nav");
  if (!button || !nav) return;
  button.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });
  nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
    });
  });
}

function initInquiryForm() {
  const form = $("#inquiry-form");
  if (!form) return;

  const message = $("#form-message");
  const button = form.querySelector('button[type="submit"], button:not([type])');

  const selectedProduct = sessionStorage.getItem("zevora-inquiry-product");
  if (selectedProduct && form.elements.products) {
    form.elements.products.value = selectedProduct;
    sessionStorage.removeItem("zevora-inquiry-product");
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    if (!message) return;
    if (!SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY.includes("YOUR_")) {
      message.textContent = "Website setup is incomplete. Please configure the Supabase publishable key.";
      message.classList.add("error");
      return;
    }

    const payload = Object.fromEntries(new FormData(form).entries());
    if (button) {
      button.disabled = true;
      button.dataset.originalText ||= button.textContent;
      button.textContent = "Submitting...";
    }
    message.classList.remove("error");
    message.textContent = "";

    try {
      const { error } = await supabase.functions.invoke("submit-inquiry", { body: payload });
      if (error) throw error;
      form.reset();
      message.textContent = "Thank you! Your inquiry has been received. Our team will contact you soon.";
    } catch (error) {
      console.error("ZEVORA inquiry submission failed:", error);
      message.textContent = "We couldn't submit your inquiry. Please try again later.";
      message.classList.add("error");
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = button.dataset.originalText || "Submit inquiry ↗";
      }
    }
  });
}

async function fetchPublishedProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("id,name,category,description,images,created_at")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

function getProductImage(product) {
  const images = Array.isArray(product.images) ? product.images : [];
  return images.find(image => typeof image === "string" && image.trim()) || "";
}

function renderProductCard(product) {
  const image = getProductImage(product);
  const imageMarkup = image
    ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(product.name)}" loading="lazy" onerror="this.closest('.product-image').classList.add('image-failed');this.remove()">`
    : `<span class="image-fallback">ZEVORA</span>`;

  return `
    <article class="product-card">
      <a class="product-card-link" href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${escapeHTML(product.name)}">
        <div class="product-image">${imageMarkup}</div>
        <div class="product-card-copy">
          <span class="product-card-category">${escapeHTML(product.category || "Outdoor Product")}</span>
          <h2>${escapeHTML(product.name)}</h2>
          <span class="product-card-link-label">View product <span aria-hidden="true">↗</span></span>
        </div>
      </a>
    </article>`;
}

async function initProductCatalogue() {
  const grid = $("#product-grid");
  if (!grid) return;

  const status = $("#catalog-status");
  const search = $("#product-search");
  const category = $("#category-filter");
  let products = [];

  const showStatus = (text, isError = false) => {
    if (!status) return;
    status.textContent = text;
    status.hidden = !text;
    status.classList.toggle("is-error", isError);
  };

  const render = () => {
    const query = safeText(search?.value).toLocaleLowerCase();
    const selectedCategory = category?.value || "";

    const filtered = products.filter(product => {
      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      const haystack = `${product.name || ""} ${product.category || ""} ${product.description || ""}`.toLocaleLowerCase();
      return matchesCategory && haystack.includes(query);
    });

    grid.innerHTML = filtered.length
      ? filtered.map(renderProductCard).join("")
      : `<div class="catalog-empty"><strong>No matching products found.</strong><span>Try another keyword or choose a different category.</span></div>`;

    showStatus(products.length ? `${filtered.length} product${filtered.length === 1 ? "" : "s"} available` : "No published products are currently available.");
  };

  try {
    showStatus("Loading products...");
    products = await fetchPublishedProducts();

    if (category) {
      const categories = [...new Set(products.map(item => safeText(item.category)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      category.innerHTML = `<option value="">All Categories</option>` +
        categories.map(item => `<option value="${escapeHTML(item)}">${escapeHTML(item)}</option>`).join("");
    }

    render();
  } catch (error) {
    console.error("ZEVORA catalogue loading failed:", error);
    grid.innerHTML = `<div class="catalog-empty catalog-error"><strong>Products could not be loaded.</strong><span>Please refresh the page. If the issue continues, check the products table's public SELECT policy and Data API access.</span></div>`;
    showStatus("Catalogue connection error", true);
  }

  search?.addEventListener("input", render);
  category?.addEventListener("change", render);
}

function formatMultiline(value) {
  const lines = safeText(value).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) return `<p class="detail-muted">Information available upon inquiry.</p>`;

  const items = lines.map(line => line.replace(/^[-•]\s*/, ""));
  return `<ul>${items.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`;
}

function renderInfoBlock(title, value, icon) {
  if (!safeText(value)) return "";
  return `
    <section class="detail-info-row">
      <span class="detail-info-icon" aria-hidden="true">${icon}</span>
      <div><h2>${title}</h2>${formatMultiline(value)}</div>
    </section>`;
}


async function initProductDetail() {
  const root = $("#product-detail");
  if (!root) return;

  root.classList.remove("is-loaded");

  const productId = new URLSearchParams(window.location.search).get("id");

  if (!productId) {
    root.innerHTML = `
      <div class="catalog-empty catalog-error">
        <strong>Product not found.</strong>
        <span>The product link is missing its ID.</span>
        <a class="text-link" href="products.html">Browse all products ↗</a>
      </div>`;
    root.classList.add("is-loaded");
    return;
  }

  try {
    const { data: product, error } = await supabase
      .from("products")
      .select("id,product_code,name,category,description,specifications,materials,available_options,images,is_published")
      .eq("id", productId)
      .eq("is_published", true)
      .maybeSingle();

    if (error) throw error;

    if (!product) {
      root.innerHTML = `
        <div class="catalog-empty catalog-error">
          <strong>This product is unavailable.</strong>
          <span>It may have been unpublished or the link may be incorrect.</span>
          <a class="text-link" href="products.html">Browse all products ↗</a>
        </div>`;
      root.classList.add("is-loaded");
      return;
    }

    const images = Array.isArray(product.images)
      ? product.images.filter(item => typeof item === "string" && item.trim())
      : [];

    const mainImage = images[0] || "";

    const imageMarkup = mainImage
      ? `<img id="detail-main-image" src="${escapeHTML(mainImage)}" alt="${escapeHTML(product.name)}">`
      : `<div class="detail-image-fallback">Product image coming soon</div>`;

    const thumbnails = images.length > 1
      ? `<div class="detail-thumbnails" aria-label="Product images">
          ${images.map((src, index) => `
            <button class="detail-thumbnail ${index === 0 ? "active" : ""}"
              type="button"
              data-image-index="${index}"
              aria-label="Show product image ${index + 1}">
              <img src="${escapeHTML(src)}" alt="" loading="lazy">
            </button>
          `).join("")}
        </div>`
      : "";

    document.title = `${product.name} | ZEVORA China Sourcing`;

    const breadcrumb = $("#breadcrumb-product");
    if (breadcrumb) breadcrumb.textContent = product.name;

    root.innerHTML = `
      <div class="detail-layout">
        <div class="detail-gallery-column">
          <div class="detail-main-image">
            ${imageMarkup}
          </div>
          ${thumbnails}
        </div>

        <div class="detail-copy">
          <span class="detail-category">
            ${escapeHTML(product.category || "OUTDOOR PRODUCT")}
          </span>

          <span class="detail-product-code">
            Product ID: ${escapeHTML(product.product_code || "—")}
          </span>

          <h1>${escapeHTML(product.name)}</h1>

          ${safeText(product.description)
            ? `<p class="detail-description">${escapeHTML(product.description)}</p>`
            : ""}

          <div class="detail-accent"></div>

          <div class="detail-information" tabindex="0"
            role="region"
            aria-label="Product information; scroll to read all details">

            ${renderInfoBlock("Materials", product.materials, "✳")}
            ${renderInfoBlock("Specifications", product.specifications, "▤")}
            ${renderInfoBlock("Available Options", product.available_options, "◇")}

          </div>

          <a class="button button-orange detail-inquiry"
            href="index.html#contact"
            data-inquiry-product="${escapeHTML(product.name)}">
            Inquire About This Product ↗
          </a>

          <p class="detail-note">
            Product details are provided for reference. Contact us for sourcing support and a quotation.
          </p>
        </div>
      </div>`;

    root.classList.add("is-loaded");

    const main = $("#detail-main-image", root);

    root.querySelectorAll(".detail-thumbnail").forEach(button => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.imageIndex);

        if (!main || !images[index]) return;

        main.src = images[index];

        root.querySelectorAll(".detail-thumbnail").forEach(item => {
          item.classList.toggle("active", item === button);
        });
      });
    });

    root.querySelector("[data-inquiry-product]")?.addEventListener("click", () => {
      sessionStorage.setItem("zevora-inquiry-product", product.name);
    });

  } catch (error) {
    console.error("ZEVORA product detail loading failed:", error);

    root.innerHTML = `
      <div class="catalog-empty catalog-error">
        <strong>Product details could not be loaded.</strong>
        <span>Please refresh the page. If the issue continues, check the product ID and public SELECT policy.</span>
        <a class="text-link" href="products.html">Browse all products ↗</a>
      </div>`;

    root.classList.add("is-loaded");
  }
}

}
  }

  try {
    const { data: product, error } = await supabase
      .from("products")
      .select("id,product_code,name,category,description,specifications,materials,available_options,images,is_published")
      .eq("id", productId)
      .eq("is_published", true)
      .maybeSingle();

    if (error) throw error;
    if (!product) {
      root.innerHTML = `<div class="catalog-empty catalog-error"><strong>This product is unavailable.</strong><span>It may have been unpublished or the link may be incorrect.</span><a class="text-link" href="products.html">Browse all products ↗</a></div>`;
      return;
    }

    const images = Array.isArray(product.images) ? product.images.filter(item => typeof item === "string" && item.trim()) : [];
    const mainImage = images[0] || "";
    const imageMarkup = mainImage
      ? `<img id="detail-main-image" src="${escapeHTML(mainImage)}" alt="${escapeHTML(product.name)}">`
      : `<div class="detail-image-fallback">Product image coming soon</div>`;

    const thumbnails = images.length > 1
      ? `<div class="detail-thumbnails" aria-label="Product images">${images.map((src, index) => `
          <button class="detail-thumbnail ${index === 0 ? "active" : ""}" type="button" data-image-index="${index}" aria-label="Show product image ${index + 1}">
            <img src="${escapeHTML(src)}" alt="" loading="lazy">
          </button>`).join("")}</div>`
      : "";

    document.title = `${product.name} | ZEVORA China Sourcing`;
    const breadcrumb = $("#breadcrumb-product");
    if (breadcrumb) breadcrumb.textContent = product.name;

    root.innerHTML = `
      <div class="detail-layout">
        <div class="detail-gallery-column">
          <div class="detail-main-image">${imageMarkup}</div>
          ${thumbnails}
        </div>
        <div class="detail-copy">
  <span class="detail-category">${escapeHTML(product.category || "OUTDOOR PRODUCT")}</span>
  <span class="detail-product-code">Product ID: ${escapeHTML(product.product_code || "—")}</span>
  <h1>${escapeHTML(product.name)}</h1>
          ${""}
          <div class="detail-accent"></div>
          <div class="detail-information" tabindex="0" role="region" aria-label="Product information; scroll to read all details">
            ${renderInfoBlock("Materials", product.materials, "✳")}
            ${renderInfoBlock("Specifications", product.specifications, "▤")}
            ${renderInfoBlock("Available Options", product.available_options, "◇")}
          </div>
          <a class="button button-orange detail-inquiry" href="index.html#contact" data-inquiry-product="${escapeHTML(product.name)}">Inquire About This Product ↗</a>
          <p class="detail-note">Product details are provided for reference. Contact us for sourcing support and a quotation.</p>
        </div>
      </div>`;

    const main = $("#detail-main-image", root);
    root.querySelectorAll(".detail-thumbnail").forEach(button => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.imageIndex);
        if (!main || !images[index]) return;
        main.src = images[index];
        root.querySelectorAll(".detail-thumbnail").forEach(item => item.classList.toggle("active", item === button));
      });
    });

    root.querySelector("[data-inquiry-product]")?.addEventListener("click", () => {
      sessionStorage.setItem("zevora-inquiry-product", product.name);
    });
  } catch (error) {
    console.error("ZEVORA product detail loading failed:", error);
    root.innerHTML = `<div class="catalog-empty catalog-error"><strong>Product details could not be loaded.</strong><span>Please refresh the page. If the issue continues, check the product ID, public SELECT policy, and Data API access.</span><a class="text-link" href="products.html">Browse all products ↗</a></div>`;
  }
}

setYear();
initNavigation();
initInquiryForm();
initProductCatalogue();
initProductDetail();
