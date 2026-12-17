const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
menuButton?.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));
document.getElementById('year').textContent = new Date().getFullYear();

// Before publishing, replace this with your real business email address.
const BUSINESS_EMAIL = 'YOUR_BUSINESS_EMAIL@example.com';
const form = document.getElementById('inquiry-form');
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const subject = `Sourcing Inquiry - ${data.get('company') || data.get('name')}`;
  const body = [
    `Name: ${data.get('name')}`,
    `Company: ${data.get('company') || 'Not provided'}`,
    `Email: ${data.get('email')}`,
    `Products: ${data.get('products')}`,
    `Estimated quantity: ${data.get('quantity') || 'Not provided'}`,
    `Destination market: ${data.get('market') || 'Not provided'}`,
    '',
    'Project details:',
    data.get('message') || 'Not provided'
  ].join('\n');
  if (BUSINESS_EMAIL.includes('YOUR_BUSINESS_EMAIL')) {
    document.getElementById('form-note').textContent = 'Setup needed: replace YOUR_BUSINESS_EMAIL@example.com in script.js with your real business email before publishing. Your inquiry has not been sent.';
    return;
  }
  window.location.href = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
