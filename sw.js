/* KANTORKU — service worker: menyimpan tampilan aplikasi agar cepat dibuka & bisa di-install.
   Data selalu diambil langsung dari server (tidak di-cache). Naikkan VERSI setiap memperbarui file. */
var VERSI = 'kantorku-v2';
var FILE = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/core.js', 'js/v-auth.js', 'js/v-kerja.js',
  'js/v-poin.js', 'js/v-lain.js', 'js/main.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'img/logo-k.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(FILE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Jaringan dulu (agar selalu versi terbaru), cache bila offline.
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var salin = res.clone();
    caches.open(VERSI).then(function (c) { c.put(e.request, salin); });
    return res;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
