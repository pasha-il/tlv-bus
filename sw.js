// Оболочка приложения работает без сети. Данные Stride кэширует само приложение (js/stride.js).
const CACHE = 'shell-3';
const SHELL = ['./', 'style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png',
  'vendor/leaflet.css', 'vendor/leaflet.js', 'js/app.js', 'js/core.js', 'js/live.js', 'js/store.js', 'js/stride.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Сначала сеть (свежая версия), через 3 секунды или при ошибке — сохранённая копия.
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const network = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    network.catch(() => {});
    const saved = await cache.match(e.request, { ignoreSearch: true });
    if (!saved) return network;
    return Promise.race([network.catch(() => saved), new Promise(r => setTimeout(r, 3000, saved))]);
  })());
});
