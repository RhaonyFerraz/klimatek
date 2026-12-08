/* KLIMATEK Pro — Service Worker (Exclusivo Equipe Técnica & Gerência) */
const CACHE_NAME = 'klimatek-pro-v102';
const APP_SHELL = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './site.webmanifest',
  './cliente.webmanifest',
  './img/favicon-klimatek.svg',
  './img/favicon-klimatek-32.png',
  './img/favicon-klimatek-192.png',
  './img/favicon-klimatek-512.png',
  './img/apple-touch-icon.png',
  './img/Logo%20KlimaTek%20em%20azul%20met%C3%A1lico%20e%20swooshes%20brilhantes.png'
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
