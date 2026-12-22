
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";

/* ========================================
   1. SUPABASE CONFIGURATION
======================================== */

export const SUPABASE_URL =
  "https://hgsaxmzwpqgashdjxjjy.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_XXp5EIXArnFAiQESZ42xxg__1XnfHc0";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const $ = (selector) => document.querySelector(selector);

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* ========================================
   2. COMMON PAGE SETTINGS
======================================== */

// Footer year
const year = $("#year");
if (year) {
  year.textContent = new Date().getFullYear();
}

// Mobile navigation
const menu = $(".menu-btn");
const nav = $(".nav");

menu?.addEventListener("click", () => {
  nav?.classList.toggle("open");
});


/* ========================================
   3. SUCCESS MODAL
======================================== */

function createSuccessModal() {
  if ($("#success-modal")) return;

  const style = document.createElement("style");

  style.textContent = `
    .success-modal {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(20, 35, 25, .55);
      justify-content: center;
      align-items: center;
      padding: 20px;
      box-sizing: border-box;
    }

    .success-modal.show {
      display: flex;
    }

    .success-modal-content {
      width: min(420px, 100%);
      box-sizing: border-box;
      background: #fff;
      border-radius: 20px;
      padding: 38px 30px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,.18);
      animation: successModalIn .25s ease;
    }

    .success-modal-icon {
      width: 58px;
      height: 58px;
      margin: 0 auto 18px;
      border-radius: 50%;
      background: #e5f2e5;
      color: #477c50;
      font-size: 32px;
      line-height: 58px;
      font-weight: 700;
    }

    .success-modal-content h2 {
      margin: 0 0 12px;
      color: #263b2d;
      font-size: 25px;
    }

    .success-modal-content p {
      color: #68756b;
      line-height: 1.7;
      margin: 0 0 24px;
      font-size: 15px;
    }

    .success-modal-content button {
      border: 0;
      border-radius: 30px;
      padding: 12px 38px;
      background: #527c59;
      color: #fff;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }

    .success-modal-content button:hover {
      background: #3f6747;
    }

    @keyframes successModalIn {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (max-width: 480px) {
      .success-modal-content {
        padding: 32px 24px;
      }

      .success-modal-content h2 {
        font-size: 23px;
      }
    }
  `;

  document.head.appendChild(style);

  const modal = document.createElement("div");
  modal.id = "success-modal";
  modal.className = "success-modal";

  modal.innerHTML = `
    <div class="success-modal-content"
         role="dialog"
         aria-modal="true"
         aria-labelledby="success-modal-title">

      <div class="success-modal-icon">✓</div>

      <h2 id="success-modal-title"></h2>

      <p id="success-modal-message"></p>

      <button type="button" id="success-modal-close">
        OK
      </button>

    </div>
  `;

  document.body.appendChild(modal);

  const closeModal = () => {
    modal.classList.remove("show");
    document.body.style.overflow = "";
  };

  modal.querySelector("#success-modal-close")
    ?.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      modal.classList.contains("show")
    ) {
      closeModal();
    }
  });
}

function showSuccessModal(isExisting = false) {
  createSuccessModal();

  const modal = $("#success-modal");

  if (!modal) return;

  const title = modal.querySelector("#success-modal-title");
  const message = modal.querySelector("#success-modal-message");

  if (isExisting) {
    title.textContent = "Email Already Registered";
    message.textContent =
      "This email is already registered. Your information has been updated successfully. Thank you for staying in touch with ZEVORA.";
  } else {
    title.textContent = "Registration Successful!";
    message.textContent =
      "This email address has already been used to submit information to ZEVORA. Thank you for your interest. Our team will be in touch if further information is needed.";
  }

  modal.classList.add("show");
  document.body.style.overflow = "hidden";

  modal.querySelector("#success-modal-close")?.focus();
}

/* ========================================
   4. INQUIRY FORM
======================================== */

const form = $("#inquiry-form");

// Restore preselected product
const preselectedProduct = sessionStorage.getItem(
  "zevora-inquiry-product"
);

if (preselectedProduct && form?.elements.products) {
  form.elements.products.value = preselectedProduct;
  sessionStorage.removeItem("zevora-inquiry-product");
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = $("#form-message");
  const button = form.querySelector('button[type="submit"]');

  if (!form.reportValidity()) return;

  // Prevent repeated clicks while submitting
  if (button?.disabled) return;

  const payload = Object.fromEntries(
    new FormData(form).entries()
  );

  Object.keys(payload).forEach((key) => {
    payload[key] = String(payload[key] || "").trim();
  });

  if (
    !payload.name ||
    !payload.country ||
    !payload.email ||
    !payload.products
  ) {
    if (message) {
      message.textContent = "Please complete all required fields.";
      message.classList.add("error");
    }
    return;
  }

  const originalButtonText = button?.textContent;

  if (button) {
    button.disabled = true;
    button.textContent = "Submitting...";
  }

  if (message) {
    message.textContent = "Submitting your information...";
    message.classList.remove("error");
  }

  try {
    const { data, error } = await supabase.functions.invoke(
      "submit-inquiry",
      { body: payload }
    );

    if (error) {
      throw error;
    }

    if (data?.error || !data?.success) {
      throw new Error(
        data?.error || "Submission failed."
      );
    }

    console.log("Form submitted successfully:", data);

    // Reset form only after successful submission
    form.reset();

    if (message) {
      message.textContent = "";
      message.classList.remove("error");
    }

    // Show different messages for new and existing customers
    showSuccessModal(data.customer_exists === true);

  } catch (error) {
    console.error("Form submission error:", error);

    if (message) {
      message.textContent =
        error.message ||
        "We couldn't submit your information. Please try again.";

      message.classList.add("error");
    }

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent =
        originalButtonText || "Submit inquiry ↗";
    }
  }
});


/* ========================================
   5. PRODUCT IMAGE HELPER
======================================== */

function getProductImages(images) {
  if (!images) return [];

  if (Array.isArray(images)) {
    return images.filter(Boolean);
  }

  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);

      if (Array.isArray(parsed)) {
        return parsed.filter(Boolean);
      }

      return parsed ? [parsed] : [];
    } catch {
      return images.trim() ? [images.trim()] : [];
    }
  }

  return [];
}

/* ========================================
   6. PRODUCT LIST PAGE
======================================== */

const productGrid = $("#product-grid");

if (productGrid) {
  loadProducts();
}

async function loadProducts() {
  const searchInput = $("#product-search");
  const categoryFilter = $("#category-filter");

  productGrid.innerHTML = "<p>Loading products...</p>";

  const { data, error } = await supabase
    .from("products")
    .select("id,name,category,description,images")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Product loading error:", error);
    productGrid.innerHTML =
      "<p>Unable to load products. Please try again later.</p>";
    return;
  }

  const products = data || [];

  // Build category options
  if (categoryFilter) {
    const categories = [
      ...new Set(
        products
          .map((product) => product.category)
          .filter(Boolean)
      )
    ].sort();

    const currentCategory =
      new URLSearchParams(window.location.search).get("category") || "";

    categoryFilter.innerHTML = `
      <option value="">All Categories</option>
      ${categories.map((category) => `
        <option value="${escapeHtml(category)}">
          ${escapeHtml(category)}
        </option>
      `).join("")}
    `;

    if (categories.includes(currentCategory)) {
      categoryFilter.value = currentCategory;
    }
  }

  function renderProducts() {
    const keyword = (searchInput?.value || "")
      .trim()
      .toLowerCase();

    const selectedCategory = categoryFilter?.value || "";

    const filtered = products.filter((product) => {
      const searchable = [
        product.name,
        product.category,
        product.description
      ].join(" ").toLowerCase();

      const matchesKeyword = searchable.includes(keyword);

      const matchesCategory =
        !selectedCategory ||
        product.category === selectedCategory;

      return matchesKeyword && matchesCategory;
    });

    if (!filtered.length) {
      productGrid.innerHTML =
        "<p>No products found. Please try another search.</p>";
      return;
    }

    productGrid.innerHTML = filtered.map((product) => {
      const images = getProductImages(product.images);
      const image = images[0];

      return `
        <a class="product-card"
           href="product.html?id=${encodeURIComponent(product.id)}">

          ${image ? `
            <img
              src="${escapeHtml(image)}"
              alt="${escapeHtml(product.name)}"
              loading="lazy"
            >
          ` : ""}

          <div class="product-card-info">
            <span>${escapeHtml(product.category || "Outdoor Products")}</span>
            <h3>${escapeHtml(product.name)}</h3>
          </div>

        </a>
      `;
    }).join("");
  }

  searchInput?.addEventListener("input", renderProducts);
  categoryFilter?.addEventListener("change", renderProducts);

  renderProducts();
}

/* ========================================
   7. PRODUCT TEXT FORMATTER
======================================== */

function formatProductText(value) {
  if (!value) return "";

  const lines = String(value).split(/\r?\n/);
  let html = "";
  let listOpen = false;

  function closeList() {
    if (listOpen) {
      html += "</ul>";
      listOpen = false;
    }
  }

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      closeList();
      return;
    }

    const headingMatch = line.match(/^\*\*(.*?)\*\*$/);

    if (headingMatch) {
      closeList();
      html += `<h3>${escapeHtml(headingMatch[1])}</h3>`;
      return;
    }

    if (/^[-•]\s+/.test(line)) {
      if (!listOpen) {
        html += "<ul>";
        listOpen = true;
      }

      const item = line.replace(/^[-•]\s+/, "");

      html += `<li>${formatInlineText(item)}</li>`;
      return;
    }

    closeList();
    html += `<p>${formatInlineText(line)}</p>`;
  });

  closeList();

  return html;
}

function formatInlineText(value) {
  const escaped = escapeHtml(value);

  return escaped.replace(
    /\*\*(.*?)\*\*/g,
    "<strong>$1</strong>"
  );
}

/* ========================================
   8. PRODUCT DETAIL PAGE
======================================== */

const detailContainer = $("#product-detail");

if (detailContainer) {
  loadProductDetail();
}

async function loadProductDetail() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  if (!productId) {
    showProductError("Product not found.");
    return;
  }

  detailContainer.innerHTML = "<p>Loading product details...</p>";

  const { data: product, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      category,
      description,
      specifications,
      materials,
      available_options,
      images
    `)
    .eq("id", productId)
    .eq("is_published", true)
    .single();

  if (error || !product) {
    console.error("Product detail error:", error);
    showProductError("This product is currently unavailable.");
    return;
  }

  const images = getProductImages(product.images);

  const mainImage = images[0] || "";

  const imageHtml = mainImage
    ? `
      <div class="detail-image">
        <img
          src="${escapeHtml(mainImage)}"
          alt="${escapeHtml(product.name)}"
        >
      </div>
    `
    : `
      <div class="detail-image">
        <div class="image-placeholder">ZEVORA</div>
      </div>
    `;

  const galleryHtml = images.length > 1
    ? `
      <div class="detail-gallery">
        ${images.map((image) => `
          <img
            src="${escapeHtml(image)}"
            alt="${escapeHtml(product.name)}"
            loading="lazy"
          >
        `).join("")}
      </div>
    `
    : "";

  detailContainer.innerHTML = `
    <div class="detail-grid">

      <div class="detail-media">
        ${imageHtml}
        ${galleryHtml}
      </div>

      <div class="detail-copy">

        <span class="eyebrow">
          ${escapeHtml(product.category || "OUTDOOR PRODUCTS")}
        </span>

        <h1>${escapeHtml(product.name)}</h1>

        <div class="detail-description">
          ${formatProductText(product.description)}
        </div>

        <div class="detail-sections">

          ${product.materials ? `
            <section>
              <h3>Materials</h3>
              ${formatProductText(product.materials)}
            </section>
          ` : ""}

          ${product.specifications ? `
            <section>
              <h3>Specifications</h3>
              ${formatProductText(product.specifications)}
            </section>
          ` : ""}

          ${product.available_options ? `
            <section>
              <h3>Available Options</h3>
              ${formatProductText(product.available_options)}
            </section>
          ` : ""}

        </div>

        <a class="btn btn-orange detail-inquiry"
           href="index.html#contact"
           data-product-name="${escapeHtml(product.name)}">
          Inquire About This Product ↗
        </a>

      </div>
    </div>
  `;

  const inquiryLink = detailContainer.querySelector(
    ".detail-inquiry"
  );

  inquiryLink?.addEventListener("click", () => {
    sessionStorage.setItem(
      "zevora-inquiry-product",
      product.name
    );
  });
}

function showProductError(message) {
  detailContainer.innerHTML = `
    <div class="product-error">
      <h2>${escapeHtml(message)}</h2>
      <a class="btn btn-orange" href="products.html">
        Browse Products
      </a>
    </div>
  `;
}
