// ZEVORA CHINA SOURCING — navigation and inquiry form
document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = navigation.classList.toggle("is-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navigation.classList.remove("is-open");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
      });
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const form = document.getElementById("inquiry-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      // Replace this placeholder with your real business email before publishing.
      const recipient = "YOUR_EMAIL_HERE";
      if (recipient === "YOUR_EMAIL_HERE") {
        const note = document.getElementById("form-note");
        if (note) {
          note.textContent = "The website layout is ready. Before using this form, open script.js and replace YOUR_EMAIL_HERE with your business email address.";
          note.classList.add("form-note-warning");
        }
        return;
      }

      const data = new FormData(form);
      const subject = encodeURIComponent("Sourcing Inquiry - " + data.get("product"));
      const body = encodeURIComponent(
        "Name: " + data.get("name") + "\n" +
        "Email: " + data.get("email") + "\n" +
        "Products: " + data.get("product") + "\n\n" +
        "Project details:\n" + (data.get("details") || "Not provided")
      );
      window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
    });
  }
});
