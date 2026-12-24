
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* =========================================================
   ZEVORA FRONT-END
   Public product catalogue + product detail + inquiry form
========================================================= */

/* 1. SUPABASE CONFIGURATION */

const SUPABASE_URL = "https://hgsaxmzwpqgashdjxjjy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

/* 2. SHARED HELPERS */

const $ = (selector, root = document) =>
  root.querySelector(selector);

function escapeHTML(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeText(value) {
  return String(value ?? "").trim();
}

/* 3. FOOTER YEAR */

function setYear() {
  const year = $("#year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }
}

/* 4. NAVIGATION */

function initNavigation() {
  const button = $(".menu-btn");
  const nav = $(".nav");

  if (!button || !nav) return;

  button.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");

    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
    });
  });
}

/* 5. INQUIRY FORM */

function initInquiryForm() {
  const form = $("#inquiry-form");

  if (!form) return;

  const message = $("#form-message");

  const button = form.querySelector(
    'button[type="submit"], button:not([type])'
  );

  const selectedProduct = sessionStorage.getItem(
    "zevora-inquiry-product"
  );

  if (selectedProduct && form.elements.products) {
    form.elements.products.value = selectedProduct;

    sessionStorage.removeItem("zevora-inquiry-product");
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    if (!message) return;

    if (
      !SUPABASE_PUBLISHABLE_KEY ||
      SUPABASE_PUBLISHABLE_KEY.includes("YOUR_")
    ) {
      message.textContent =
        "Website setup is incomplete. Please configure the Supabase publishable key.";

      message.classList.add("error");
      return;
    }

    const payload = Object.fromEntries(
      new FormData(form).entries()
    );

    if (button) {
      button.disabled = true;

      button.dataset.originalText ||= button.textContent;

      button.textContent = "Submitting...";
    }

    message.classList.remove("error");
    message.textContent = "";

    try {
      const { error } = await supabase.functions.invoke(
        "submit-inquiry",
        { body: payload }
      );

      if (error) throw error;

      form.reset();

      message.textContent =
        "Thank you! Your inquiry has been received. Our team will contact you soon.";

    } catch (error) {
      console.error(
        "ZEVORA inquiry submission failed:",
        error
      );

      message.textContent =
        "We couldn't submit your inquiry. Please try again later.";

      message.classList.add("error");

    } finally {
      if (button) {
        button.disabled = false;

        button.textContent =
          button.dataset.originalText || "Submit inquiry ↗";
      }
    }
  });
}

/* 6. FETCH PUBLISHED PRODUCTS */

async function fetchPublishedProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("id,name,category,description,images,created_at")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return Array.isArray(data) ? data : [];
}

/* 7. PRODUCT IMAGE */

function getProductImage(product) {
  const images = Array.isArray(product.images)
    ? product.images
    : [];

  return images.find(
    image => typeof image === "string" && image.trim()
  ) || "";
}

/* 8. PRODUCT CARD */

function renderProductCard(product) {
  const image = getProductImage(product);

  const imageMarkup = image
    ? `
      <img
        src="${escapeHTML(image)}"
        alt="${escapeHTML(product.name)}"
        loading="lazy"
        onerror="this.closest('.product-image').classList.add('image-failed');this.remove()">
    `
    : `
      <span class="image-fallback">ZEVORA</span>
    `;

  return `
    <article class="product-card">

      <a
        class="product-card-link"
        href="product.html?id=${encodeURIComponent(product.id)}"
        aria-label="View ${escapeHTML(product.name)}">

        <div class="product-image">
          ${imageMarkup}
        </div>

        <div class="product-card-copy">

          <span class="product-card-category">
            ${escapeHTML(product.category || "Outdoor Product")}
          </span>

          <h2>
            ${escapeHTML(product.name)}
          </h2>

          <span class="product-card-link-label">
            View product
            <span aria-hidden="true">↗</span>
          </span>

        </div>

      </a>

    </article>
  `;
}

/* 9. PRODUCT CATALOGUE */

async function initProductCatalogue() {
  const grid = $("#product-grid");

  if (!grid) return;

  const status = $("#catalog-status");
  const search = $("#product-search");
  const category = $("#category-filter");

  let products = [];

  function showStatus(text, isError = false) {
    if (!status) return;

    status.textContent = text;
    status.hidden = !text;

    status.classList.toggle("is-error", isError);
  }

  function render() {
    const query = safeText(search?.value).toLocaleLowerCase();

    const selectedCategory = category?.value || "";

    const filtered = products.filter(product => {
      const matchesCategory =
        !selectedCategory ||
        product.category === selectedCategory;

      const haystack = `
        ${product.name || ""}
        ${product.category || ""}
        ${product.description || ""}
      `.toLocaleLowerCase();

      return (
        matchesCategory &&
        haystack.includes(query)
      );
    });

    grid.innerHTML = filtered.length
      ? filtered.map(renderProductCard).join("")
      : `
        <div class="catalog-empty">
          <strong>No matching products found.</strong>
          <span>
            Try another keyword or choose a different category.
          </span>
        </div>
      `;

    showStatus(
      products.length
        ? `${filtered.length} product${filtered.length === 1 ? "" : "s"} available`
        : "No published products are currently available."
    );
  }

  try {
    showStatus("Loading products...");

    products = await fetchPublishedProducts();

    if (category) {
      const categories = [
        ...new Set(
          products
            .map(item => safeText(item.category))
            .filter(Boolean)
        )
      ].sort((a, b) => a.localeCompare(b));

      category.innerHTML = `
        <option value="">All Categories</option>
        ${categories.map(item => `
          <option value="${escapeHTML(item)}">
            ${escapeHTML(item)}
          </option>
        `).join("")}
      `;
    }

    render();

  } catch (error) {
    console.error(
      "ZEVORA catalogue loading failed:",
      error
    );

    grid.innerHTML = `
      <div class="catalog-empty catalog-error">
        <strong>Products could not be loaded.</strong>
        <span>
          Please refresh the page. If the issue continues,
          check the products table's public SELECT policy
          and Data API access.
        </span>
      </div>
    `;

    showStatus("Catalogue connection error", true);
  }

  search?.addEventListener("input", render);

  category?.addEventListener("change", render);
}

/* 10. PRODUCT INFORMATION FORMATTING */

function formatMultiline(value) {
  const lines = safeText(value)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return `
      <p class="detail-muted">
        Information available upon inquiry.
      </p>
    `;
  }

  const items = lines.map(line =>
    line.replace(/^[-•]\s*/, "")
  );

  return `
    <ul>
      ${items.map(item => `
        <li>${escapeHTML(item)}</li>
      `).join("")}
    </ul>
  `;
}

/* 11. PRODUCT INFORMATION BLOCK */

function renderInfoBlock(title, value, icon) {
  if (!safeText(value)) return "";

  return `
    <section class="detail-info-row">

      <span class="detail-info-icon" aria-hidden="true">
        ${icon}
      </span>

      <div>
        <h2>${title}</h2>
        ${formatMultiline(value)}
      </div>

    </section>
  `;
}

/* 12. PRODUCT DETAIL LOADING HELPERS */

function setProductLoading(root) {
  root.classList.remove("is-loaded");
  root.classList.add("is-loading");

  root.setAttribute("aria-busy", "true");

  root.innerHTML = `
    <div class="detail-loading" role="status">
      <span class="detail-loading-spinner"></span>
      <span>Loading product details...</span>
    </div>
  `;
}

function finishProductLoading(root) {
  root.classList.remove("is-loading");
  root.classList.add("is-loaded");

  root.setAttribute("aria-busy", "false");
}

/* 13. PRODUCT DETAIL PAGE */

async function initProductDetail() {
  const root = $("#product-detail");

  if (!root) return;

  /* Always show loading before requesting product data */
  setProductLoading(root);

  const productId = new URLSearchParams(
    window.location.search
  ).get("id");

  /* Missing product ID */

  if (!productId) {
    root.innerHTML = `
      <div class="catalog-empty catalog-error">

        <strong>Product not found.</strong>

        <span>
          The product link is missing its ID.
        </span>

        <a class="text-link" href="products.html">
          Browse all products ↗
        </a>

      </div>
    `;

    finishProductLoading(root);
    return;
  }

  try {
    /* Fetch product */

    const { data: product, error } = await supabase
      .from("products")
      .select(`
        id,
        product_code,
        name,
        category,
        description,
        specifications,
        materials,
        available_options,
        images,
        is_published
      `)
      .eq("id", productId)
      .eq("is_published", true)
      .maybeSingle();

    if (error) throw error;

    /* Product unavailable */

    if (!product) {
      root.innerHTML = `
        <div class="catalog-empty catalog-error">

          <strong>This product is unavailable.</strong>

          <span>
            It may have been unpublished or the link may be incorrect.
          </span>

          <a class="text-link" href="products.html">
            Browse all products ↗
          </a>

        </div>
      `;

      finishProductLoading(root);
      return;
    }

    /* Product images */

    const images = Array.isArray(product.images)
      ? product.images.filter(
          item => typeof item === "string" && item.trim()
        )
      : [];

    const mainImage = images[0] || "";

    const imageMarkup = mainImage
      ? `
        <img
          id="detail-main-image"
          src="${escapeHTML(mainImage)}"
          alt="${escapeHTML(product.name)}">
      `
      : `
        <div class="detail-image-fallback">
          Product image coming soon
        </div>
      `;

    /* Product thumbnails */

    const thumbnails = images.length > 1
      ? `
        <div
          class="detail-thumbnails"
          aria-label="Product images">

          ${images.map((src, index) => `
            <button
              class="detail-thumbnail ${index === 0 ? "active" : ""}"
              type="button"
              data-image-index="${index}"
              aria-label="Show product image ${index + 1}">

              <img
                src="${escapeHTML(src)}"
                alt=""
                loading="lazy">

            </button>
          `).join("")}

        </div>
      `
      : "";

    /* Page title and breadcrumb */

    document.title =
      `${product.name} | ZEVORA China Sourcing`;

    const breadcrumb = $("#breadcrumb-product");

    if (breadcrumb) {
      breadcrumb.textContent = product.name;
    }

    /* Render complete product detail */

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

          <h1>
            ${escapeHTML(product.name)}
          </h1>

          ${
            safeText(product.description)
              ? `
                <p class="detail-description">
                  ${escapeHTML(product.description)}
                </p>
              `
              : ""
          }

          <div class="detail-accent"></div>

          <div
            class="detail-information"
            tabindex="0"
            role="region"
            aria-label="Product information; scroll to read all details">

            ${renderInfoBlock(
              "Materials",
              product.materials,
              "✳"
            )}

            ${renderInfoBlock(
              "Specifications",
              product.specifications,
              "▤"
            )}

            ${renderInfoBlock(
              "Available Options",
              product.available_options,
              "◇"
            )}

          </div>

          <a
            class="button button-orange detail-inquiry"
            href="index.html#contact"
            data-inquiry-product="${escapeHTML(product.name)}">

            Inquire About This Product ↗

          </a>

          <p class="detail-note">
            Product details are provided for reference.
            Contact us for sourcing support and a quotation.
          </p>

        </div>

      </div>
    `;

    /* Reveal content only after complete rendering */

    finishProductLoading(root);

    /* Main image switching */

    const main = $("#detail-main-image", root);

    root.querySelectorAll(".detail-thumbnail").forEach(button => {

      button.addEventListener("click", () => {

        const index = Number(button.dataset.imageIndex);

        if (!main || !images[index]) return;

        main.src = images[index];

        root.querySelectorAll(".detail-thumbnail").forEach(item => {
          item.classList.toggle(
            "active",
            item === button
          );
        });

      });

    });

    /* Save selected product for inquiry form */

    root.querySelector(
      "[data-inquiry-product]"
    )?.addEventListener("click", () => {

      sessionStorage.setItem(
        "zevora-inquiry-product",
        product.name
      );

    });

  } catch (error) {

    console.error(
      "ZEVORA product detail loading failed:",
      error
    );

    root.innerHTML = `
      <div class="catalog-empty catalog-error">

        <strong>
          Product details could not be loaded.
        </strong>

        <span>
          Please refresh the page. If the issue continues,
          check the product ID and public SELECT policy.
        </span>

        <a class="text-link" href="products.html">
          Browse all products ↗
        </a>

      </div>
    `;

    finishProductLoading(root);
  }
}

/* 14. CUSTOMER SUPPORT MESSAGE WIDGET */

function initSupportChatWidget() {
  if (document.getElementById("zv-support-widget")) return;

  const widget = document.createElement("div");
  widget.id = "zv-support-widget";
  widget.className = "zv-support-widget";

  widget.innerHTML = `
    <button
      type="button"
      class="zv-support-launcher"
      id="zv-support-toggle"
      aria-expanded="false"
      aria-controls="zv-support-panel"
    >
      <span class="zv-support-launcher-icon">✉</span>
      <span>Contact Us</span>
    </button>

    <section
      class="zv-support-panel"
      id="zv-support-panel"
      aria-label="Customer support"
    >
      <header class="zv-support-header">
        <div>
          <strong>How can we help?</strong>
          <p>Leave us a message. We'll reply by email.</p>
        </div>

        <button
          type="button"
          id="zv-support-close"
          aria-label="Close"
        >×</button>
      </header>

      <form id="zv-support-form" class="zv-support-form">

        <label>
          Your Name *
          <input name="name" type="text" maxlength="120" required>
        </label>

        <label>
          Country
          <input name="country" type="text" maxlength="100">
        </label>

        <label>
          Email Address *
          <input name="email" type="email" maxlength="254" required>
        </label>

        <label>
          Your Message *
          <textarea
            name="message"
            rows="5"
            maxlength="4000"
            placeholder="Tell us what you need help with..."
            required
          ></textarea>
        </label>

        <div class="zv-support-honeypot" aria-hidden="true">
          <input
            name="website"
            type="text"
            tabindex="-1"
            autocomplete="off"
          >
        </div>

        <p
          class="zv-support-feedback"
          id="zv-support-feedback"
          role="status"
        ></p>

        <button type="submit" class="zv-support-submit">
          Send Message ↗
        </button>

        <small class="zv-support-privacy">
          Your information will only be used to respond to your inquiry.
        </small>
      </form>
    </section>
  `;

  document.body.appendChild(widget);

  const toggle = document.getElementById("zv-support-toggle");
  const close = document.getElementById("zv-support-close");
  const form = document.getElementById("zv-support-form");
  const feedback = document.getElementById("zv-support-feedback");
  const submitButton = form.querySelector('button[type="submit"]');

  function setOpen(open) {
    widget.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", () => {
    setOpen(!widget.classList.contains("is-open"));
  });

  close.addEventListener("click", () => {
    setOpen(false);
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const values = new FormData(form);

    const payload = {
      name: String(values.get("name") || "").trim(),
      country: String(values.get("country") || "").trim(),
      email: String(values.get("email") || "").trim(),
      message: String(values.get("message") || "").trim(),
      website: String(values.get("website") || "").trim()
    };

    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    feedback.textContent = "";
    feedback.classList.remove("error");

    try {
      const { data, error } = await supabase.functions.invoke(
        "submit-support-message",
        { body: payload }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      form.reset();

      feedback.textContent =
        "Thank you! Your message has been received. We'll contact you by email.";

    } catch (error) {
      console.error("ZEVORA support message failed:", error);

      feedback.textContent =
        "Unable to send your message right now. Please try again later.";

      feedback.classList.add("error");

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Send Message ↗";
    }
  });
}

/* 15. INITIALIZE WEBSITE */

setYear();

initNavigation();

initInquiryForm();

initProductCatalogue();

initProductDetail();

initSupportChatWidget();
