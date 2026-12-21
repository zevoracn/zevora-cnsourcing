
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

/* ========================================
   2. COMMON PAGE SETTINGS
======================================== */

const $ = (selector) => document.querySelector(selector);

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
   3. INQUIRY FORM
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
  const button = form.querySelector("button");

  if (!form.reportValidity()) return;

  if (SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
    message.textContent =
      "Website setup is incomplete. Please configure the Supabase publishable key.";

    message.classList.add("error");
    return;
  }

  const payload = Object.fromEntries(
    new FormData(form).entries()
  );

  button.disabled = true;
  button.textContent = "Submitting...";

  message.classList.remove("error");

  try {
    const { data, error } = await supabase.functions.invoke(
      "submit-inquiry",
      { body: payload }
    );

    if (error) throw error;

    form.reset();

    message.textContent =
      "Thank you! Your inquiry has been received. Our team will contact you soon.";

  } catch (err) {
    console.error("Inquiry submission error:", err);

    message.textContent =
      "We couldn't submit your inquiry. Please try again or contact us by email.";

    message.classList.add("error");

  } finally {
    button.disabled = false;
    button.textContent = "Submit inquiry ↗";
  }
});

/* ========================================
   4. PRODUCT LIST PAGE
======================================== */

const grid = $("#product-grid");

if (grid) {
  const search = $("#product-search");
  const category = $("#category-filter");

  let products = [];

  // Render product cards
  const render = () => {
    const q = (search?.value || "").toLowerCase().trim();
    const c = category?.value || "";

    const filtered = products.filter((p) => {
      const matchesCategory = !c || p.category === c;

      const searchableText = `
        ${p.name}
        ${p.category}
        ${p.description || ""}
      `.toLowerCase();

      const matchesSearch = searchableText.includes(q);

      return matchesCategory && matchesSearch;
    });

    grid.innerHTML = filtered.length
      ? filtered.map((p) => `
        <article class="product-card">
          <a href="product.html?id=${encodeURIComponent(p.id)}">

            ${
              p.images?.[0]
                ? `<img
                    src="${escapeHtml(p.images[0])}"
                    alt="${escapeHtml(p.name)}"
                    onerror="this.style.display='none'"
                  >`
                : ""
            }

            <div>
              <small>${escapeHtml(p.category || "Product")}</small>

              <h3>${escapeHtml(p.name)}</h3>

              <p>${escapeHtml(p.description || "")}</p>

              <span>View details ↗</span>
            </div>

          </a>
        </article>
      `).join("")
      : `
        <div class="empty-state">
          No published products found.
          Send us an inquiry and we can help source what you need.
        </div>
      `;
  };

  // Load published products from Supabase
  try {
    if (SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
      throw new Error("Supabase Publishable Key is not configured.");
    }

    const { data, error } = await supabase
      .from("products")
      .select("id,name,category,description,images")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    products = data || [];

    // Populate category filter
    if (category) {
      [...new Set(
        products.map((p) => p.category).filter(Boolean)
      )]
        .sort()
        .forEach((c) => {
          category.add(new Option(c, c));
        });
    }

    render();

  } catch (error) {
    console.error("Product catalogue loading error:", error);

    grid.innerHTML = `
      <div class="empty-state">
        Product catalogue is temporarily unavailable.
        Please contact our team.
      </div>
    `;
  }

  // Search and category events
  search?.addEventListener("input", render);
  category?.addEventListener("change", render);
}

/* ========================================
   5. PRODUCT DETAIL PAGE
======================================== */

const detail = $("#product-detail");

if (detail) {
  const id = new URLSearchParams(location.search).get("id");

  try {
    if (!id || SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
      throw new Error("Product ID or Supabase configuration is missing.");
    }

    const { data: p, error } = await supabase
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
      .eq("id", id)
      .eq("is_published", true)
      .single();

    if (error) throw error;

    document.title = `${p.name} | ZEVORA`;

    detail.innerHTML = `
      <div class="detail-grid">

        <div>
          ${
            p.images?.[0]
              ? `<img
                  src="${escapeHtml(p.images[0])}"
                  alt="${escapeHtml(p.name)}"
                >`
              : ""
          }
        </div>

        <div class="detail-copy">

          <span class="eyebrow">
            ${escapeHtml(p.category || "PRODUCT")}
          </span>

          <h1>${escapeHtml(p.name)}</h1>

          <p>${escapeHtml(p.description || "")}</p>

          <div class="detail-meta">

            <p>
              <b>Materials:</b>
              ${escapeHtml(p.materials || "To be confirmed")}
            </p>

            <p>
              <b>Specifications:</b>
              ${escapeHtml(p.specifications || "Available upon inquiry")}
            </p>

            <p>
              <b>Options:</b>
              ${escapeHtml(p.available_options || "Please contact us")}
            </p>

          </div>

          <a
            class="btn btn-orange"
            href="index.html#contact"
            data-inquiry="${escapeHtml(p.name)}"
          >
            Inquire about this product ↗
          </a>

        </div>
      </div>
    `;

    detail
      .querySelector("[data-inquiry]")
      ?.addEventListener("click", () => {
        sessionStorage.setItem(
          "zevora-inquiry-product",
          p.name
        );
      });

  } catch (error) {
    console.error("Product detail loading error:", error);

    detail.innerHTML = `
      <div class="empty-state">
        This product is unavailable or has not been published.
        <a href="products.html">Browse products</a>.
      </div>
    `;
  }
}

/* ========================================
   6. HTML ESCAPE
======================================== */

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]
  );
}
