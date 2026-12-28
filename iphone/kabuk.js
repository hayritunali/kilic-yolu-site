/* Kılıç Yolu iPHONE KABUĞU (docs/iphone.md). Ana ekrana eklenen web uygulaması: https://kilicyolu.com/iphone/
   Oyun kodu DEĞİŞMEZ: bu dosya Android kabuğunun (paket/android) oyuna verdiği köprüleri tarayıcı araçlarıyla kurar.
     window.KYNative   kayıt        KayitPlugin.java    -> localStorage
     window.KYGuncel   oyun dosyası GuncellePlugin.java -> Cache Storage ('ky-oyun-1'); dosyaları sayfaya sw.js verir
     Capacitor.Plugins App (duraklat / devam), KyGiris (Google girişi: aynı sekmede gidip gelir)
   İki sayfada da oyunun ve açılışın kodundan ÖNCE çalışır: index.html (açılış) ve oyun.html (sw.js araya koyar).
   Kaynağı iphone/ klasörüdür; site/iphone/ tools/iphone_kur.py ile ÜRETİLİR, elle düzenlenmez. */
(function () {
  if (window.KYGuncel || window.KYNative) return;      /* Android kabuğunda hiçbir şey yapmaz */
  var LISTE_ANAHTAR = ['MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyGki7wu0NVI/oHOJtRNRPPpQOkf+k7HUIzAO3dFUHZZx5oHr9KM2JcGP2Nem96Q2XAGXh3TN/Pk5QHTuNC+/URDENDLYTIM2iMhXpcMyMaluaGvWHB02SjiKqL2AT0zgEmT6iDW28eOQ023qkjc496mdKhp3opXxauGK+8XkIozCwKWLokUC6H3Z1YTBhf5koZntxEvaPoZvXTZxFMy+dy0jjEOfOSJCN4f4qHR7Vv8yiBZhSnFv1Fwxgm4C8GPZwMZu37EdUwDFvCtDyEmvFBUC/l+sr0AsA2eGF8vXzhDiCi4Kwj2glkbw0W6nXXfkPhRtPoEM1VFGRvMZXP7buQIDAQAB'];           /* liste imzasının açık anahtarı (tools/liste_imza.py); GuncellePlugin.java ile aynı */
  var KAP = 'ky-oyun-1', ETKIN = new URL('__etkin', location.href).href, BLOK = new URL('__b/', location.href).href;
  var ACILIS = !!document.getElementById('kurulum');   /* açılış sayfasındayız */
  var deneme = window.__kyIphone || {};                /* yalnız sınama (test/iphone.py) */

  /* ---- 1. KAYIT: eşzamanlı köprü. paket.js localStorage'ın işlevlerini değiştirir; burada ASILLARI saklanır ---- */
  var SP = Storage.prototype, asilOku = SP.getItem, asilKoy = SP.setItem, asilSil = SP.removeItem, LS = window.localStorage;
  function yerAc() {      /* yer kalmadıysa yalnız YEDEK kayıtlar silinir; oynanan karaktere dokunulmaz */
    var L = [], i; for (i = 0; i < LS.length; i++) { var k = LS.key(i); if (/^ky_yerel_yedek/.test(k)) L.push(k); }
    L.forEach(function (k) { asilSil.call(LS, k); }); return L.length > 0;
  }
  window.KYNative = {
    oku: function (k) { return asilOku.call(LS, k) || ''; },
    yaz: function (k, v) {
      try { asilKoy.call(LS, k, String(v)); return true; }
      catch (e) { try { if (!yerAc()) return false; asilKoy.call(LS, k, String(v)); return true; } catch (x) { return false; } }
    },
    sil: function (k) { asilSil.call(LS, k); return true; }
  };

  /* ---- 2. OYUN DOSYALARI ---- */
  var varlar = null, parca = {};      /* varlar: önbellekteki özetler */
  function kap() { return caches.open(KAP); }
  function hazir() {
    if (varlar) return Promise.resolve(varlar);
    return kap().then(function (c) { return c.keys(); }).then(function (L) {
      varlar = {}; L.forEach(function (q) { if (q.url.indexOf(BLOK) === 0) varlar[q.url.slice(BLOK.length)] = 1; }); return varlar;
    });
  }
  function onalti(ab) { return Array.prototype.map.call(new Uint8Array(ab), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }
  function b64(s) { var h = atob(s), u = new Uint8Array(h.length); for (var i = 0; i < h.length; i++) u[i] = h.charCodeAt(i); return u; }
  /* imzalanan metin: tools/liste_imza.py `metin`, GuncellePlugin.java `imzaMetni`, islev/yayin `listeImzali` ile AYNI kurulur */
  function imzaMetni(m) {
    var a = m.apk, s = ['KY-LISTE-1', 'sira ' + m.sira, 'surum ' + m.surum, 'kimlik ' + m.kimlik, 'kabuk_enaz ' + m.kabuk_enaz, 'apk ' + (a ? [a.yol, a.ozet, a.boyut, a.kabuk_ozet, a.sira].join(' ') : '-')];
    Object.keys(m.dosyalar).sort().forEach(function (y) { s.push(y + ' ' + m.dosyalar[y][0] + ' ' + m.dosyalar[y][1]); });
    return s.join('\n') + '\n';
  }
  async function imzaBak(m) {
    if (!m || !m.imza) return 'imza yok';
    try {
      var veri = new TextEncoder().encode(imzaMetni(m)), imza = b64(m.imza);
      for (var i = 0; i < LISTE_ANAHTAR.length; i++) {
        var k = await crypto.subtle.importKey('spki', b64(LISTE_ANAHTAR[i]), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
        if (await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, imza, veri)) return '';
      }
      return 'imza tutmuyor';
    } catch (e) { return 'imza okunamadi: ' + (e && e.name); }
  }
  async function etkinOku() { var r = await (await kap()).match(ETKIN); return r ? r.text() : null; }
  function servisTazele() {
    return new Promise(function (ok) {
      var s = navigator.serviceWorker && navigator.serviceWorker.controller; if (!s) return ok();
      var k = new MessageChannel(); k.port1.onmessage = function () { ok(); }; setTimeout(ok, 3000); s.postMessage('liste', [k.port2]);
    });
  }
  window.KYGuncel = {
    durum: async function () {      /* eksik dosya görülürse liste bırakılır: açılış yalnız eksikleri yeniden indirir */
      var e = await etkinOku(), v = await hazir();
      if (e) { try { var m = JSON.parse(e); if (m.ust.some(function (y) { return !v[m.dosyalar[y][0]]; })) e = null; } catch (x) { e = null; } }
      return JSON.stringify({ kabuk: 1000, etkin: e });      /* 1000: Android kabuk sürümü iPhone'u hiç kilitlemez */
    },
    listeDogrula: async function (metin) {
      var m = JSON.parse(metin), s = await imzaBak(m); if (s) return s;
      var e = await etkinOku(); if (e) { try { if (JSON.parse(e).sira > m.sira) return 'eski liste'; } catch (x) {} }
      return '';
    },
    sakli: async function (ozet) { return !!(await hazir())[ozet]; },
    yaz: function (ozet, p, ekle) { if (!ekle || !parca[ozet]) parca[ozet] = []; parca[ozet].push(b64(p)); return true; },
    bitir: async function (ozet, boyut) {
      var L = parca[ozet] || []; delete parca[ozet];
      var blob = new Blob(L), ab = await blob.arrayBuffer();
      if (ab.byteLength !== boyut || onalti(await crypto.subtle.digest('SHA-256', ab)) !== ozet) return false;
      await (await kap()).put(BLOK + ozet, new Response(ab, { headers: { 'Content-Type': 'application/octet-stream' } }));
      (await hazir())[ozet] = 1; return true;
    },
    etkinlestir: async function (metin) {
      var m = JSON.parse(metin), s = await imzaBak(m); if (s) return s;
      var v = await hazir(), gerek = {}, i;
      for (i = 0; i < m.ust.length; i++) { var o = m.dosyalar[m.ust[i]][0]; if (!v[o]) return 'eksik dosya: ' + m.ust[i]; gerek[o] = 1; }
      var c = await kap(); await c.put(ETKIN, new Response(metin, { headers: { 'Content-Type': 'application/json' } }));
      await servisTazele();      /* önce servis yeni listeyi okur, sonra eski dosyalar silinir */
      for (var x in v) if (!gerek[x]) { await c.delete(BLOK + x); delete v[x]; }
      return '';
    },
    apkVar: function () { return true; }, apkYaz: function () { return false; }, apkKur: function () { return 'iPhone'; }
  };

  /* ---- 3. GOOGLE GİRİŞİ: bulut.js'in "tarayıcıdan giriş" yolu (kabuk 8) aynı sekmede işler:
     Google -> kilicyolu.com/giris.html -> iphone/#giris?durum&jeton. Jeton adresten hemen silinir, saklanmaz. ---- */
  var donus = null;
  if (/^#giris\?/.test(location.hash)) {
    try { var q = new URLSearchParams(location.hash.slice(7)); donus = { durum: q.get('durum') || '', jeton: q.get('jeton') || '', hata: q.get('hata') || '' }; } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  var dinleyen = {};
  function duyur(ad) { (dinleyen[ad] || []).forEach(function (f) { try { f({}); } catch (e) {} }); }
  window.Capacitor = { Plugins: {
    App: { addListener: function (ad, f) { (dinleyen[ad] = dinleyen[ad] || []).push(f); return Promise.resolve({ remove: function () {} }); }, exitApp: function () { location.replace('index.html'); } },
    KyGiris: {
      girisYap: function () { return Promise.reject({ code: 'iPhone', message: 'no provider dependencies' }); },      /* bulut.js bunu "hesap penceresi yok, tarayıcıdan gir" diye okur */
      tarayici: function (o) {
        if (!/^https:\/\/accounts\.google\.com\//.test(o.adres)) return Promise.reject({ code: 'adres' });
        location.assign(deneme.giris ? deneme.giris(o.adres) : o.adres); return new Promise(function (ok) { setTimeout(ok, 4000); });      /* gidilemezse "yeniden aç / vazgeç" çıkar */
      },
      donusAl: function () { var d = donus; donus = null; return Promise.resolve(d || {}); },
      cikis: function () { return Promise.resolve({}); }
    }
  } };
  /* geri kaydırıp dönünce yarım kalmış sayfa değil, temiz açılış gelsin */
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });

  /* ---- 4. EKRAN: arka plan / öne gelme, ekranın kararmaması, yakınlaştırma ve kaymanın kapatılması ---- */
  document.addEventListener('visibilitychange', function () { if (document.hidden) duyur('pause'); else { duyur('resume'); uyanik(); } });
  addEventListener('pagehide', function () { duyur('pause'); });
  var kilit = null;
  function uyanik() {
    if (!navigator.wakeLock || document.hidden || kilit) return;
    navigator.wakeLock.request('screen').then(function (k) { kilit = k; k.addEventListener('release', function () { kilit = null; }); }).catch(function () {});
  }
  addEventListener('touchend', uyanik, { passive: true });
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(function (ad) { document.addEventListener(ad, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('focusout', function () { setTimeout(function () { try { window.scrollTo(0, 0); } catch (e) {} }, 60); });      /* klavye kapanınca iOS sayfayı kaymış bırakabilir */
  var bicem = document.createElement('style');
  bicem.textContent = 'html,body{overscroll-behavior:none;-webkit-touch-callout:none;-webkit-text-size-adjust:100%;touch-action:manipulation}' +
    '#kyYan{display:none}@media (orientation:landscape) and (max-height:480px){#kyYan{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:#0b0805;color:#f4d48a;font:700 24px/1.3 "Barlow Condensed","Arial Narrow",sans-serif}}';
  document.head.appendChild(bicem);
  function yan() { if (document.getElementById('kyYan')) return; var d = document.createElement('div'); d.id = 'kyYan'; d.textContent = 'Telefonu dik tut'; document.body.appendChild(d); }
  if (document.body) yan(); else addEventListener('DOMContentLoaded', yan);

  /* ALT ÇİZGİ: çentikli iPhone'larda sayfa ekranın en altına kadar uzanır, menünün yazıları ana ekran çizgisinin altında kalıyordu (gerçek iPhone, 29 Aralık 2026).
     Oyun sayfası bütünüyle 14 puan yukarıda biter: bütün menüler ve pencereler birlikte kurtulur. Ana ekran düğmesi olan iPhone'da (812'den kısa) pay yoktur. */
  if (!ACILIS && Math.max(screen.width, screen.height) >= 812) { document.documentElement.classList.add('kyAlt'); bicem.textContent += 'html.kyAlt{background:#0c0905}html.kyAlt body{height:calc(100% - 14px)}'; }

  /* SES: iOS ses aygıtını o an veremezse resume() sözü reddedilir ("Failed to start the audio device"); hata sayılmaz, oyun sonraki dokunuşta yeniden dener.
     Telefon görüşmesi, Siri gibi kesintiden sonra ses 'interrupted' kalır (oyun yalnız 'suspended' tanır): ilk dokunuşta geri açılır. */
  (function () {
    var AS = window.AudioContext || window.webkitAudioContext, sp = AS && AS.prototype, asilDevam = sp && sp.resume, sesler = []; if (!asilDevam) return;
    sp.resume = function () { if (sesler.indexOf(this) < 0) sesler.push(this); var s; try { s = asilDevam.call(this); } catch (e) {} return Promise.resolve(s).catch(function () {}); };
    function kesinti() { sesler.forEach(function (a) { if (a.state === 'interrupted') a.resume(); }); }
    addEventListener('touchend', kesinti, { passive: true }); document.addEventListener('visibilitychange', function () { if (!document.hidden) kesinti(); });
  })();

  /* ---- 5. AÇILIŞ SAYFASI: iPhone değilse yönlendir, ana ekranda değilse nasıl ekleneceğini göster, ekrandaysa oyunu başlat ---- */
  if (!ACILIS) return;
  var IPHONE = /iPhone|iPod/.test(navigator.userAgent) || !!deneme.iphone, EKRANDA = navigator.standalone === true || !!deneme.ekranda;
  function goster(id) { document.getElementById('kurulum').hidden = false; document.getElementById(id).hidden = false; }
  if (!IPHONE) { goster('kDegil'); return; }
  if (!EKRANDA) { goster('kEkle'); return; }
  function sorun(m) { document.getElementById('kSorunM').textContent = m; document.getElementById('kSorunB').onclick = function () { location.reload(); }; goster('kSorun'); }
  if (!navigator.serviceWorker || !window.caches || !(window.crypto && crypto.subtle)) { sorun('iPhone\'unun sürümü eski. Ayarlar > Genel > Yazılım Güncelleme\'den güncelle.'); return; }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}      /* iOS yer açarken bizi silmesin */
  var basladi = false;
  function basla() { if (basladi) return; basladi = true; var s = document.createElement('script'); s.src = 'acilis.js'; document.body.appendChild(s); }
  navigator.serviceWorker.addEventListener('controllerchange', basla);
  navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function () { return navigator.serviceWorker.ready; }).then(function () { if (navigator.serviceWorker.controller) basla(); })
    .catch(function () { if (navigator.serviceWorker.controller) basla(); else sorun('Bağlantı kurulamadı. İnternetini denetleyip yeniden dene.'); });
  setTimeout(function () { if (!basladi) sorun('Oyun başlatılamadı. Yeniden dene.'); }, 20000);
})();
