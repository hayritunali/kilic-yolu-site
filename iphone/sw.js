/* Kılıç Yolu iPhone: oyun dosyalarını telefondaki önbellekten veren servis (docs/iphone.md). Android'de bu işi GuncellePlugin.java yapar.
   KABUK = açılış sayfasının dosyaları; tools/iphone_kur.py özetini buraya yazar, değişince telefon yeni kabuğu kendisi alır. */
var KABUK_OZET = 'd09e51d18824548d', KABUK = ['acilis.js', 'fonts/alfa-slab-one-latin-400-normal.woff2', 'fonts/alfa-slab-one-latin-ext-400-normal.woff2', 'fonts/barlow-condensed-latin-500-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2', 'fonts/barlow-condensed-latin-ext-500-normal.woff2', 'fonts/barlow-condensed-latin-ext-600-normal.woff2', 'fonts/barlow-condensed-latin-ext-700-normal.woff2', 'fonts/cinzel-latin-700-normal.woff2', 'fonts/cinzel-latin-900-normal.woff2', 'fonts/cinzel-latin-ext-700-normal.woff2', 'fonts/cinzel-latin-ext-900-normal.woff2', 'fonts/fonts.css', 'index.html', 'kabuk.js', 'kapak.jpg', 'manifest.webmanifest', 'simge-180.png', 'simge-512.png', 'surum.json'];
var KAP = 'ky-oyun-1', KABUK_KAP = 'ky-kabuk-' + KABUK_OZET, KOK = new URL('./', self.location.href).href;
var KAYNAK = ['https://oyun.kilicyolu.com/', 'https://dglclvwmqmlxjqkpdtbn.supabase.co/storage/v1/object/public/oyun/'];
var TUR = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
var liste = null;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(KABUK_KAP).then(function (c) {
    return Promise.all(KABUK.map(function (y) { return fetch(KOK + y, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(y + ' ' + r.status); return c.put(KOK + y, r); }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (L) { return Promise.all(L.map(function (k) { return /^ky-kabuk-/.test(k) && k !== KABUK_KAP ? caches.delete(k) : null; })); }).then(function () { return self.clients.claim(); }));
});

function listeAl(taze) {
  if (liste && !taze) return Promise.resolve(liste);
  return caches.open(KAP).then(function (c) { return c.match(KOK + '__etkin'); }).then(function (r) { return r ? r.json() : null; }).then(function (m) { liste = m && m.dosyalar; return liste; });
}
self.addEventListener('message', function (e) { if (e.data === 'liste') e.waitUntil(listeAl(true).then(function () { if (e.ports[0]) e.ports[0].postMessage(1); })); });
function turu(yol) { return TUR[(yol.split('.').pop() || '').toLowerCase()] || 'application/octet-stream'; }
/* önbellekte yoksa (iOS yer açmış olabilir) sunucudan alınır, özeti denetlenir ve yeniden saklanır */
async function agdan(ozet, boyut) {
  for (var i = 0; i < KAYNAK.length; i++) {
    try {
      var r = await fetch(KAYNAK[i] + 'dosya/' + ozet); if (!r.ok) continue;
      var ab = await r.arrayBuffer(), h = Array.prototype.map.call(new Uint8Array(await crypto.subtle.digest('SHA-256', ab)), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
      if (ab.byteLength !== boyut || h !== ozet) continue;
      try { await (await caches.open(KAP)).put(KOK + '__b/' + ozet, new Response(ab.slice(0))); } catch (e) {}
      return new Response(ab);
    } catch (e) {}
  }
  return null;
}
async function ver(istek, yol) {
  if (yol === '') yol = 'index.html';
  if (KABUK.indexOf(yol) >= 0) return (await (await caches.open(KABUK_KAP)).match(KOK + yol)) || fetch(istek);
  var L = await listeAl(yol === 'oyun.html'), k = L && L[yol];
  if (!k) return yol === 'oyun.html' ? Response.redirect(KOK + 'index.html', 302) : fetch(istek);
  var c = await caches.open(KAP), r = await c.match(KOK + '__b/' + k[0]);
  if (!r) { L = await listeAl(true); k = (L && L[yol]) || k; r = (await c.match(KOK + '__b/' + k[0])) || (await agdan(k[0], k[1])); }      /* liste bu arada yenilenmiş olabilir: ağa gitmeden önce yeniden bakılır */
  if (!r) return new Response('yok', { status: 504 });
  var bas = { 'Content-Type': turu(yol), 'Cache-Control': 'no-store' };
  if (yol !== 'oyun.html') return new Response(r.body, { headers: bas });
  /* oyun sayfası: iPhone köprüsü paket.js'ten önce girer; yazı kutusuna dokununca iOS'un yakınlaştırması kapanır */
  var h = await r.text(), PB = '<script src="paket.js"></script>', GM = '<meta name="viewport" content="width=device-width, initial-scale=1">';
  if (h.indexOf(PB) < 0) return new Response('paket', { status: 500 });
  h = h.replace(PB, '<script src="kabuk.js"></script>\n' + PB).replace(GM, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black">\n<link rel="manifest" href="manifest.webmanifest">');
  return new Response(h, { headers: bas });
}
self.addEventListener('fetch', function (e) {
  var u = e.request.url.split('#')[0].split('?')[0];
  if (e.request.method !== 'GET' || u.indexOf(KOK) !== 0) return;      /* dış adresler (sunucu, yeni dosyalar) doğrudan gider */
  e.respondWith(ver(e.request, decodeURIComponent(u.slice(KOK.length))));
});
