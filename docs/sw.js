/* UTレベル1 独学帳：電波が無くても開けるように、ページの部品を端末にしまう。
   中身（index.html や *.js）を直したら V を上げる。上げると、次に開いた時に新しい部品へ入れ替わる */
var V = 'ut1-2026-12-17a';
var FONT = 'ut1-fonts';
var FILES = ['./', 'index.html', 'data.js', 'src.js', 'fig.js', 'app.js', 'drill.js', 'mock.js', 'cards.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, {cache: 'reload'}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V && k !== FONT; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* このページの部品は、しまった物を先に使う（無い物だけ取りに行く）。ページを開く時は、いつも index.html */
function fromCache(req, key) {
  return caches.open(V).then(function (c) { return c.match(key || req, {ignoreSearch: true}); })
    .then(function (m) { return m || fetch(req); });
}

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === self.location.origin) {
    e.respondWith(fromCache(r, r.mode === 'navigate' ? 'index.html' : null));
    return;
  }
  /* 字の形（Google Fonts）は、一度取れた物をしまって、電波が無い時はそれを使う */
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT).then(function (c) {
      return c.match(r).then(function (m) {
        var net = fetch(r).then(function (res) {
          if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone());
          return res;
        });
        if (m) { net.catch(function () { /* 電波が無い */ }); return m; }
        return net;
      });
    }));
  }
});
