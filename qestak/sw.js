/* دقّة قسطك — عامل الخدمة: يشغّل البرنامج بدون إنترنت بعد أول فتح.
   كل تحديث يُبنى برقم نسخة جديد فتستلمه كل الأجهزة تلقائياً (بدون ملف تثبيت جديد) */
const VERSION = 'diqqa-qestak-1.2.10';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // صفحة البرنامج: من الإنترنت أولاً (حتى يصل التحديث)، وبدون إنترنت من النسخة المحفوظة
  if (req.mode === 'navigate') {
    const isApp = url.origin === location.origin && /\/qestak\/(index\.html)?$/.test(url.pathname);
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    e.respondWith(fetch(req, { signal: ctl.signal }).then(r => {
      clearTimeout(t);
      if (isApp && r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // مكتبات Firebase وملفات البرنامج: من المحفوظ أولاً
  if (url.origin === location.origin || url.host === 'www.gstatic.com') {
    if (/manifest\.webmanifest\?t=/.test(req.url)) return;   // فحص وقت الخادم — دائماً من الإنترنت
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok && url.pathname.indexOf('.apk') < 0) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
      return r;
    })));
  }
});
