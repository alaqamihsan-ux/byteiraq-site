/* دقّة كاشير برو موبايل — يعمل بلا إنترنت بعد أول فتح، ويصل التحديث تلقائياً عند توفر الإنترنت */
const VERSION = 'diqqa-cashier-mobile-1.1.5', PREFIX = 'diqqa-cashier-mobile-';
const CORE = ['./', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './zx/reader.js', './zx/reader.wasm', './fb/cloud.js', './fonts/ku.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
/* لا نحذف إلا نسخ هذا البرنامج، لأن الديون وقسطك على الموقع نفسه */
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith(PREFIX) && x !== VERSION).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
    e.respondWith(fetch(req.url, { signal: ctl.signal, cache: 'no-cache' }).then(async (r) => { const b = await r.blob(); clearTimeout(t); if (!r.ok) throw 0; const res = new Response(b, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); const c = await caches.open(VERSION); await c.put('./', res.clone()); return res; }).catch(() => caches.open(VERSION).then((c) => c.match('./'))));
  } else e.respondWith(caches.open(VERSION).then((c) => c.match(req)).then((h) => h || fetch(req)));
});
