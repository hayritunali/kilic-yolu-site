/* Kılıç Yolu Android paketi: AÇILIŞ (pakette index.html budur; oyun oyun.html'dir). Görünüşü oyunun yükleme ekranıyla aynıdır
   (aynı kapak resmi ve biçem: tools/paket_www.py oyunun biçem bloğunu buraya koyar), böylece açılış → oyun tek ekran gibi akar.
   Yaptıkları (docs/guncelleme.md):
   1. APK'NIN KENDİNİ GÜNCELLEMESİ: sunucuda daha yeni bir APK varsa indirir, doğrular, Android'in kurulum penceresini açar.
   2. OYUN DOSYALARI: APK'da oyun dosyası yoktur. İlk açılışta hepsi, sonra yalnız değişenler indirilir; her dosyanın SHA-256 özeti
      denetlenir, kabuk (GuncellePlugin.java, window.KYGuncel) saklar. Yarıda kalan indirme kaldığı dosyadan sürer.
   3. GİRİŞ (kabuk 4): oyun dosyalarından bulut.js yüklenir ve KYGirisAkis çağrılır (Google ile giriş + kaydın hesapla eşitlenmesi; docs/giris.md).
      bulut.js oyun dosyası olduğu için giriş akışı yeni APK gerektirmeden güncellenir; dosya yoksa ya da hata verirse adım atlanır.
   4. oyun.html'e geçer.
   KURAL: oyun dosyaları telefonda varsa hiçbir hata oyunu açmaya engel olmaz (internet yoksa eldeki sürüm açılır).
   Kabuk işlevleri eşzamanlıdır; sınamada (test/paket_guncelle.py) eşzamansız sahteleri kullanıldığı için hepsi await ile çağrılır. */
(function () {
  /* İKİ KAYNAK (22 Aralık 2026, docs/cloudflare.md): asıl Cloudflare, yedek Supabase; ikisinde hep aynı dosyalar ve aynı liste durur.
     Biri yanıt vermezse öbürüne geçilir ve o açılışta oradan sürülür (ILK = sıradaki ilk denenecek kaynak). */
  var KAYNAK = window.__kyKok ? [window.__kyKok].concat(window.__kyKok2 || []) : ['https://oyun.kilicyolu.com/', 'https://dglclvwmqmlxjqkpdtbn.supabase.co/storage/v1/object/public/oyun/'], ILK = 0;
  var YEDEK_MS = window.__kyYedekMs || 2500;      /* asıl kaynak bu sürede listeyi vermediyse yedeğe de sorulur; önce gelen kullanılır */
  var DENETIM_MS = 4000, DURAKSAMA_MS = 25000, PARCA = 393216, ESZAMAN = 4;      /* PARCA 3'ün katı: base64 parçaları uç uca eklenebilir */
  var N = window.KYGuncel, gitti = false;
  var el = function (id) { return document.getElementById(id); };
  function oyna() { if (gitti) return; gitti = true; location.replace('oyun.html'); }
  function mb(b) { return (b / 1048576).toFixed(1).replace('.', ','); }

  /* ---- ekran ---- */
  function goster(asama, oran, alt, ipucu) {      /* oran: 0-1 = çubuk; -1 = belirsiz çubuk; null = çubuk yok */
    el('alt').classList.add('gor'); el('bootStage').textContent = asama;
    el('bootBar').hidden = oran == null; el('bootBar').classList.toggle('belirsiz', oran === -1);
    if (oran != null && oran >= 0) el('bootFill').style.width = (Math.max(0, Math.min(1, oran)) * 100).toFixed(1) + '%';
    el('bootPct').textContent = oran != null && oran >= 0 ? '%' + Math.round(Math.max(0, Math.min(1, oran)) * 100) : '';
    el('bootMb').textContent = alt || ''; el('altSatir').hidden = oran == null;
    if (ipucu != null) el('bootTip').textContent = ipucu;
  }
  function dugmeler(b1, b2) {      /* [yazı, işlev] çiftleri; dokununca gizlenir */
    return new Promise(function (bitti) {
      var kur = function (d, v) { d.hidden = !v; if (!v) return; d.textContent = v[0]; d.onclick = function () { if (v[2]) { v[1](); return; } el('dugmeler').hidden = true; bitti(v[1]); }; };
      el('dugmeler').hidden = false; kur(el('btn1'), b1); kur(el('btn2'), b2);
    });
  }
  if (!N || !window.fetch || !window.crypto || !crypto.subtle || !window.AbortController) { oyna(); return; }

  /* ---- indirme ---- */
  function jsonAl(adres, sure) {
    var k = new AbortController(), z = setTimeout(function () { k.abort(); }, sure);
    return fetch(adres, { cache: 'no-store', signal: k.signal }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .finally(function () { clearTimeout(z); });
  }
  function listeAl(sure) {      /* sürüm listesi: asıl kaynak, gecikirse ya da hata verirse yedek */
    return new Promise(function (tamam, olmadi) {
      var biten = 0, bitti = false, istendi = {}, z = 0;
      var sor = function (i) {
        if (istendi[i] || bitti) return; istendi[i] = 1;
        jsonAl(KAYNAK[i] + 'surum.json?t=' + Date.now(), sure).then(function (m) {
          if (!m || !m.dosyalar || !m.kimlik) throw new Error('liste bozuk');
          if (!bitti) { bitti = true; clearTimeout(z); ILK = i; tamam(m); }
        }).catch(function (e) { biten++; if (bitti) return; if (biten >= KAYNAK.length) { bitti = true; olmadi(e); } else sor((i + 1) % KAYNAK.length); });
      };
      var bas = ILK; sor(bas);
      if (KAYNAK.length > 1) z = setTimeout(function () { sor((bas + 1) % KAYNAK.length); }, YEDEK_MS);
    });
  }
  /* bir dosyayı indirir; veri gelmeden DURAKSAMA_MS geçerse bırakır; özeti tutmazsa hata */
  async function indir(adres, ozet, boyut, ilerle) {
    var k = new AbortController(), z = 0, kur = function () { clearTimeout(z); z = setTimeout(function () { k.abort(); }, DURAKSAMA_MS); };
    try {
      kur();
      var r = await fetch(adres, { cache: 'no-store', signal: k.signal });
      if (!r.ok) throw new Error('http ' + r.status);
      var veri = new Uint8Array(boyut), n = 0, okur = r.body.getReader();
      for (;;) {
        var p = await okur.read(); if (p.done) break;
        if (n + p.value.length > boyut) throw new Error('boyut fazla');
        veri.set(p.value, n); n += p.value.length; kur(); ilerle(p.value.length);
      }
      if (n !== boyut) throw new Error('boyut eksik');
      var h = new Uint8Array(await crypto.subtle.digest('SHA-256', veri)), s = '';
      for (var i = 0; i < h.length; i++) s += (h[i] < 16 ? '0' : '') + h[i].toString(16);
      if (s !== ozet) throw new Error('ozet tutmadi');
      return veri;
    } finally { clearTimeout(z); }
  }
  async function uckez(yol, ozet, boyut, ilerle) {      /* üç deneme, her birinde öbür kaynak; başarısız denemenin saydığı baytlar geri alınır */
    for (var d = 0; ; d++) {
      var sayilan = 0, i = ILK;
      try { return await indir(KAYNAK[i] + yol, ozet, boyut, function (n) { sayilan += n; ilerle(n); }); }
      catch (e) { ilerle(-sayilan); if (ILK === i) ILK = (i + 1) % KAYNAK.length; if (d === 2) throw e; await new Promise(function (s) { setTimeout(s, 900); }); }
    }
  }
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); }
  async function parcala(veri, yaz) {
    if (veri.length === 0) { if (!(await yaz('', false))) throw new Error('yazilamadi'); return; }
    for (var i = 0; i < veri.length; i += PARCA) if (!(await yaz(b64(veri.subarray(i, i + PARCA)), i > 0))) throw new Error('yazilamadi');
  }

  /* ---- 1. APK'nın kendini güncellemesi. 'devam' döner (güncellenince uygulama zaten yeniden başlar) ---- */
  async function apkGuncelle(apk, zorunlu) {
    var IPUCU = 'Açılan pencerede "Güncelle"ye dokun. Karakterin ve oyun dosyaların silinmez.';
    for (;;) {
      try {
        if (!(await N.apkVar(apk.boyut))) {
          var inen = 0;
          var veri = await uckez(apk.yol, apk.ozet, apk.boyut, function (n) { inen += n; goster('Yeni sürüm indiriliyor', inen / apk.boyut, mb(inen) + ' / ' + mb(apk.boyut) + ' MB', ''); });
          await parcala(veri, function (p, ekle) { return N.apkYaz(p, ekle); });
        }
        var sonuc = await N.apkKur(apk.ozet, apk.boyut);
        if (sonuc) throw new Error(sonuc);
        goster('Yeni sürüm hazır', null, '', IPUCU);
        var kur = function () { N.apkKur(apk.ozet, apk.boyut); };
        var secim = await dugmeler(['Güncelle', kur, true], zorunlu ? null : ['Şimdilik devam et', 'devam']);
        if (secim === 'devam') return 'devam';
      } catch (e) {
        if (!zorunlu) return 'devam';
        goster('Güncelleme indirilemedi', null, '', 'İnternet bağlantını denetle.');
        await dugmeler(['Yeniden dene', 'yine'], null);
      }
    }
  }

  /* ---- 2. oyun dosyaları ---- */
  async function icerik(uzak, paket, ilk) {
    var ust = [], is = {}, sira = [], toplam = 0, inen = 0, yol;
    for (yol in uzak.dosyalar) {
      if (paket.dosyalar[yol]) continue;      /* açılış sayfasının kendi dosyaları hep APK'dan gelir */
      var k = uzak.dosyalar[yol]; ust.push(yol);
      if (is[k[0]]) continue; is[k[0]] = k; toplam += k[1];
      if (await N.sakli(k[0], k[1])) inen += k[1]; else sira.push(k);
    }
    var asama = ilk ? 'Oyun dosyaları indiriliyor' : 'Güncelleniyor', ipucu = ilk ? 'İlk açılışta oyun dosyaları iner; sonraki açılışlarda beklemezsin. Wi-Fi önerilir.' : '';
    var son = 0, ciz = function (hemen) { var t = Date.now(); if (!hemen && t - son < 120) return; son = t; goster(asama, toplam ? inen / toplam : 1, mb(inen) + ' / ' + mb(toplam) + ' MB', ipucu); };
    ciz(true);
    sira.sort(function (a, b) { return b[1] - a[1]; });      /* büyükler önce: sona küçükler kalır, çubuk sonda takılmaz */
    var hata = null;
    async function isci() {
      for (;;) {
        var k = sira.shift(); if (!k || hata) return;
        try {
          var veri = await uckez('dosya/' + k[0], k[0], k[1], function (n) { inen += n; ciz(false); });
          await parcala(veri, function (p, ekle) { return N.yaz(k[0], p, ekle); });
          if (!(await N.bitir(k[0], k[1]))) throw new Error('saklanamadi');
        } catch (e) { hata = e; return; }
      }
    }
    var isciler = []; for (var i = 0; i < ESZAMAN; i++) isciler.push(isci());
    await Promise.all(isciler);
    if (hata) throw hata;
    ciz(true);
    var liste = { surum: uzak.surum, sira: uzak.sira, kimlik: uzak.kimlik, kabuk: uzak.kabuk, kabuk_enaz: uzak.kabuk_enaz, dosyalar: uzak.dosyalar, apk: uzak.apk, imza: uzak.imza, ust: ust };      /* apk ve imza: kabuk imzayı yeniden denetler */
    var sonuc = await N.etkinlestir(JSON.stringify(liste));
    if (sonuc) throw new Error('etkinlesmedi: ' + sonuc);
  }

  async function calis() {
    var d = JSON.parse(await N.durum());
    var paket = await jsonAl('surum.json', 8000);      /* APK'nın kendi listesi (kabuk bu dosyayı hep APK'dan verir) */
    var etkin = d.etkin ? JSON.parse(d.etkin) : null;
    el('bootVer').textContent = etkin ? 'Sürüm ' + etkin.surum : '';
    for (;;) {
      var bekle = setTimeout(function () { goster('Güncelleme denetleniyor', -1, '', ''); }, etkin ? 700 : 0);
      var uzak = null;
      try { uzak = await listeAl(etkin ? DENETIM_MS : 12000); } catch (e) { uzak = null; }
      clearTimeout(bekle);
      /* LİSTE İMZASI (kabuk 6): bizim imzamızı taşımayan liste yok sayılır; oyun dosyaları telefondaysa eldeki sürüm açılır. Olay sonraki oyunda Hata Merkezi'ne gider (bulut.js). */
      var imza = uzak ? await N.listeDogrula(JSON.stringify(uzak)) : '';
      if (imza) { uzak = null; try { localStorage.setItem('ky_acilis_hata', 'güncelleme listesi: ' + imza); } catch (e) {} }
      if (uzak && uzak.dosyalar && uzak.kimlik) {
        var zorunlu = (uzak.kabuk_enaz | 0) > (d.kabuk | 0);
        if (uzak.apk && uzak.apk.yol && uzak.apk.kabuk_ozet !== paket.kabuk_ozet && uzak.apk.sira > paket.sira) await apkGuncelle(uzak.apk, zorunlu);
        if (!zorunlu && (!etkin || (uzak.kimlik !== etkin.kimlik && uzak.sira > etkin.sira))) {
          try { await icerik(uzak, paket, !etkin); return; }
          catch (e) { try { console.warn('guncelleme: ' + (e && e.message || e)); } catch (x) {} if (etkin) return; }
        } else if (etkin) return;
      } else if (etkin) return;
      /* buraya yalnız oyun dosyaları telefonda YOKKEN düşülür: indirmeden oyun açılamaz */
      goster(imza ? 'Güncelleme doğrulanamadı' : uzak ? 'İndirme tamamlanamadı' : 'İnternet bağlantısı gerekiyor', null, '', imza ? 'Güvenliğin için indirilmedi. Biraz sonra yeniden dene.' : uzak ? 'İnenler durur; kaldığı yerden sürer.' : 'Oyun dosyaları ilk açılışta indirilir.');
      await dugmeler(['Yeniden dene', 'yine'], null);
    }
  }
  function giris() {
    return new Promise(function (bitti) {
      var s = document.createElement('script'); s.src = 'bulut.js';
      s.onerror = function () { bitti(); };
      s.onload = function () {
        try { Promise.resolve(window.KYGirisAkis ? window.KYGirisAkis({ goster: goster, dugmeler: dugmeler }) : null).then(bitti, bitti); } catch (e) { bitti(); }
      };
      document.head.appendChild(s);
    });
  }
  calis().catch(function (e) { try { console.warn('acilis: ' + (e && e.message || e)); } catch (x) {} }).then(giris).then(oyna);
})();
