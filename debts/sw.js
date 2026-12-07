/* دقّة للديون — عامل الخدمة: يشغّل البرنامج بدون إنترنت.
   عند كل تحديث: غيّر رقم VERSION حتى تستلم كل الأجهزة النسخة الجديدة تلقائياً */
const VERSION = 'diqqa-debts-2.3.1';
const CORE = ['./', './index.html', './manifest.webmanifest', './fonts/cairo.woff',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // صفحة البرنامج: من الإنترنت أولاً (حتى يصل التحديث)، وعند انقطاع الإنترنت فمن النسخة المحفوظة
  if (req.mode === 'navigate') {
    // نحفظ نسخة الصفحة الرئيسية فقط، وفقط إذا وصلت سليمة (لا نحفظ صفحة خطأ أو صفحة أخرى مكانها)
    const isApp = url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname);
    e.respondWith(fetch(req).then(r => {
      if (isApp && r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); }
      return r;
    }).catch(() => isApp ? caches.match('./index.html') : caches.match(req).then(h => h || caches.match('./index.html'))));
    return;
  }
  // مكتبات Firebase وملفات البرنامج: من المحفوظ أولاً
  if (url.origin === location.origin || url.host === 'www.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
      return r;
    })));
  }
});
