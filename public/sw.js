// Frota Periódica — funciona offline contra o computador e no modo sala de aula
const CACHE = 'frota-v10';
const ARQ = ['/', '/index.html', '/estilo.css', '/app.js', '/acesso.js', '/particulas.js', '/modelo.js', '/motor.js', '/elementos.js', '/som.js', '/favicon-64.png', '/logo-frota-azul.png', '/icone-192.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQ)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('/index.html'))));
});
