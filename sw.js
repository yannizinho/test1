/* Offline support. Paths are relative, so this works in any GitHub Pages subfolder. */
importScripts('branding/branding.js');
const APP_VERSION = 1; // raise when you change files outside branding/
const PREFIX = 'demo-wallet:' + self.registration.scope + ':';
const CACHE = PREFIX + APP_VERSION + '.' + ((self.BRANDING || {}).version || 0);
const FILES = [
  './', 'index.html', 'css/styles.css', 'fonts/manrope.woff2',
  'js/brand.js', 'js/qrcode.js', 'js/data.js', 'js/store.js', 'js/market.js', 'js/chart.js', 'js/app.js',
  'branding/branding.js', 'branding/manifest.webmanifest', 'branding/' + ((self.BRANDING || {}).logo || 'logo.svg'),
  'branding/apple-touch-icon.png', 'branding/icon-192.png', 'branding/icon-512.png', 'branding/favicon-32.png',
  ...['btc', 'eth', 'sol', 'xrp', 'doge', 'bnb', 'usdt', 'usdc', 'ada', 'trx', 'avax', 'link', 'ltc', 'dot', 'bch', 'xlm', 'uni', 'atom', 'xmr', 'algo'].map(c => 'coins/' + c + '.svg')
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // prices go straight to the network
  const cached = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }));
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('index.html')).then(r => r || fetch(e.request)));
  } else if (url.pathname.includes('/branding/')) { // newest branding first, saved copy offline
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => (r.ok ? r : cached().then(c => c || r)));
    const slow = new Promise(done => setTimeout(done, 2500)).then(cached).then(c => c || net); // weak signal: do not hold up launch
    e.respondWith(Promise.race([net, slow]).catch(cached).then(r => r || Response.error()));
  } else {
    e.respondWith(cached().then(r => r || fetch(e.request)));
  }
});
