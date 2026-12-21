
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

  // Render simple product cards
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
            <div class="product-image">
              ${
                p.images?.[0]
                  ? `<img
                      src="${escapeHtml(p.images[0])}"
                      alt="${escapeHtml(p.name)}"
                      onerror="this.style.display='none'"
                    >`
                  : `<div class="product-image-placeholder">ZEVORA</div>`
              }
            </div>

            <h3>${escapeHtml(p.name)}</h3>
          </a>
        </article>
      `).join("")
      : `
        <div class="empty-state">
          No published products found.
        </div>
      `;
  };

  // Load published products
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

  search?.addEventListener("input", render);
  category?.addEventListener("change", render);
}



/* ========================================
   5. PRODUCT DETAIL PAGE
======================================== */

const detail = $("#product-detail");

if (detail) {
  const id = new URLSearchParams(location.search).get("id");

  // Format product content
  function formatProductText(value) {
    const lines = String(value || "")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean);

    let html = "";
    let listOpen = false;

    const closeList = () => {
      if (listOpen) {
        html += "</ul>";
        listOpen = false;
      }
    };

    lines.forEach(line => {
      const content = escapeHtml(line).replace(
        /\*\*(.+?)\*\*/g,
        "<strong>$1</strong>"
      );

      // Section heading
      if (/^\*\*.+\*\*$/.test(line)) {
        closeList();
        html += `<h4>${content.replace(/\*\*/g, "")}</h4>`;
      }
      // Bullet points
      else if (/^[-•]\s+/.test(line)) {
        if (!listOpen) {
          html += "<ul>";
          listOpen = true;
        }
        html += `<li>${content.replace(/^[-•]\s+/, "")}</li>`;
      }
      // Normal text
      else {
        closeList();
        html += `<p>${content}</p>`;
      }
    });

    closeList();
    return html;
  }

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

        <div class="detail-image">
          ${
            p.images?.[0]
              ? `<img src="${escapeHtml(p.images[0])}"
                     alt="${escapeHtml(p.name)}">`
              : `<div class="detail-image-placeholder">ZEVORA</div>`
          }
        </div>

        <div class="detail-copy">

          <span class="eyebrow">
            ${escapeHtml(p.category || "PRODUCT")}
          </span>

          <h1>${escapeHtml(p.name)}</h1>

          <p class="detail-description">
            ${escapeHtml(p.description || "")}
          </p>

          <div class="detail-sections">

            <section class="detail-section">
              <h3>Materials</h3>
              <div class="detail-content">
                ${formatProductText(p.materials || "To be confirmed")}
              </div>
            </section>

            <section class="detail-section">
              <h3>Specifications</h3>
              <div class="detail-content">
                ${formatProductText(p.specifications || "Available upon inquiry")}
              </div>
            </section>

            <section class="detail-section">
              <h3>Options</h3>
              <div class="detail-content">
                ${formatProductText(p.available_options || "Please contact us")}
              </div>
            </section>

          </div>

          <a
            class="btn btn-orange detail-inquiry"
            href="index.html#contact"
            data-inquiry="${escapeHtml(p.name)}"
          >
            Inquire about this product ↗
          </a>

        </div>
      </div>
    `;

    detail.querySelector("[data-inquiry]")?.addEventListener("click", () => {
      sessionStorage.setItem("zevora-inquiry-product", p.name);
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
