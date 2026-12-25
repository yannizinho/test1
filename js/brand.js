/* Applies branding/branding.js to the page. Runs in <head>, before first paint. */
(function () {
  'use strict';
  const b = self.BRANDING || {};
  const hex = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : fallback);
  self.BRAND = {
    name: String(b.name || 'Wallet').trim() || 'Wallet',
    logo: 'branding/' + (b.logo || 'logo.svg')
  };
  const root = document.documentElement.style;
  root.setProperty('--primary', hex(b.primaryColor, '#5B74FF'));
  root.setProperty('--secondary', hex(b.secondaryColor, '#9A5BFF'));
  document.title = self.BRAND.name;
  const meta = document.createElement('meta');
  meta.name = 'apple-mobile-web-app-title';
  meta.content = self.BRAND.name;
  document.head.appendChild(meta);
})();
