/* iDT Практикум — офлайн-кэш оболочки. Меняй версию CACHE при каждом обновлении файлов. */
const CACHE = 'idt-praktikum-v7';
const ASSETS = ['./', 'index.html', 'course.js', 'blocks.js', 'reels.js', 'cal.js', 'rich/w1.js', 'rich/w2.js', 'rich/w3.js', 'rich/w4.js', 'rich/w5.js', 'rich/w6.js', 'rich/w7.js', 'rich/w8.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;   // шрифты, Telegram — напрямую
  // сначала сеть (чтобы обновления программы приходили сразу), без сети — кэш
  e.respondWith(fetch(e.request).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)).catch(() => {}); return res; })
    .catch(() => caches.match(e.request).then(h => h || caches.match('index.html'))));
});
