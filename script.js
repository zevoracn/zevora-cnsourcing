// ZEVORA CHINA SOURCING interactions
document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.querySelector(".menu-toggle");
  const mainNav = document.querySelector(".main-nav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
      });
    });

    document.addEventListener("click", (event) => {
      if (!mainNav.contains(event.target) && !menuToggle.contains(event.target)) {
        mainNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
      }
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const form = document.getElementById("inquiry-form");
  const formNote = document.getElementById("form-note");

  // IMPORTANT: Replace this with your real business email address.
  const businessEmail = "zinnal17@outlook.com";

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!form.reportValidity()) return;

      if (businessEmail === "YOUR_EMAIL_HERE" || !businessEmail.includes("@")) {
        if (formNote) {
          formNote.textContent = "The inquiry form is not ready yet. Please add your business email address in script.js.";
          formNote.classList.add("form-note-error");
        }
        return;
      }

      const data = new FormData(form);
      const subject = `Sourcing Inquiry - ${data.get("product")}`;
      const body = [
        `Name: ${data.get("name")}`,
        `Email: ${data.get("email")}`,
        `Products: ${data.get("product")}`,
        "",
        "Project details:",
        data.get("details") || "Not provided"
      ].join("\n");

      const mailto = `mailto:${businessEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
    });
  }
});
