/* أُلغي رابط التجربة: يحذف ذاكرته المؤقتة فقط، ولا يمس البرامج الأخرى */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('dcm-beta-')).map((x) => caches.delete(x)))).then(() => self.registration.unregister())));
