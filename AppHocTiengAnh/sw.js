// Service worker: chạy offline & cài được lên điện thoại.
// Khi phát hành bản mới: tăng VERSION để người dùng nhận bản cập nhật.
const VERSION = 'v1.1.1';
const APP_CACHE = 'e6-app-' + VERSION;
const MEDIA_CACHE = 'e6-media';     // âm thanh (ít thay đổi, tên file theo nội dung)

const APP_SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'data/index.js', 'js/core.js', 'js/mindmap.js', 'js/exercises.js', 'js/practice.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png',
];

self.addEventListener('install', e => { e.waitUntil(caches.open(APP_CACHE).then(c => c.addAll(APP_SHELL))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('e6-app-') && k !== APP_CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  const isMedia = (url.origin === self.location.origin && /\/audio\//.test(url.pathname)) || url.origin !== self.location.origin;
  if (isMedia) {
    e.respondWith(caches.open(MEDIA_CACHE).then(async cache => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
      return res;
    }));
    return;
  }
  // Network-first cho file của app: có mạng lấy bản mới, mất mạng dùng bản đã lưu
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(APP_CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
