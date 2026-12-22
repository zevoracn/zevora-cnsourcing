```javascript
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
   3. SUCCESS MODAL
   Dynamically generated - no HTML/CSS editing needed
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
      background: rgba(20, 35, 25, 0.55);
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
      background: #ffffff;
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
      font-size: 26px;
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
      color: #ffffff;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: background .2s ease;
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
        font-size: 24px;
      }
    }
  `;

  document.head.appendChild(style);

  const modal = document.createElement("div");
  modal.id = "success-modal";
  modal.className = "success-modal";

  modal.innerHTML = `
    <div class="success-modal-content" role="dialog"
         aria-modal="true" aria-labelledby="success-modal-title">

      <div class="success-modal-icon">✓</div>

      <h2 id="success-modal-title">Thank You!</h2>

      <p>
        Your inquiry has been successfully submitted.
        Our team will contact you soon.
      </p>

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
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("show")) {
      closeModal();
    }
  });
}

function showSuccessModal() {
  createSuccessModal();

  const modal = $("#success-modal");

  if (modal) {
    modal.classList.add("show");
    document.body.style.overflow = "hidden";

    modal.querySelector("#success-modal-close")?.focus();
  }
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
  const button = form.querySelector("button");

  if (!form.reportValidity()) return;

  if (SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
    message.textContent =
      "Website setup is incomplete. Please configure the Supabase publishable key.";

    message.classList.add("error");
    return;
  }

  const payload = Object.fromEntries(
    new FormData(form
