/* AMPLIX Pro — Service Worker (Exclusivo Equipe Técnica & Gerência) */
const CACHE_NAME = 'klimatek-pro-v159';
const APP_SHELL = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './site.webmanifest',
  './cliente.webmanifest',
  './favicon.ico',
  './imgamplix/favicon-amplix-32.png',
  './imgamplix/favicon-amplix-192.png',
  './imgamplix/favicon-amplix-512.png',
  './imgamplix/apple-touch-icon-amplix.png',
  './imgamplix/logo-amplix.webp',
  './imgamplix/logo-amplix.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-First com fallback para cache (funciona offline em campo e sempre pega a versão nova online)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Nunca interceptar chamadas ao Firebase / APIs externas de QR Code
  const url = req.url;
  if (url.includes('firebaseio.com') || url.includes('firebasedatabase.app') || url.includes('api.qrserver.com') || url.includes('fotos.klimatek.com.br') || url.includes('viacep.com.br') || url.includes('/api/')) {
    return;
  }

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200 && req.url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
