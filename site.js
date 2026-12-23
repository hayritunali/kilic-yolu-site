/* Kılıç Yolu sitesi: dil seçimi, harita şeridi, ön kayıt, destek formu, canlı duyurular. Aslı oyun deposunda site/ klasöründe.
   Dış kitaplık yok. Sunucu adresleri gizli değildir (açık anahtar; yalnız on_kayit_ekle çağrılabilir). */
(function () {
  'use strict';
  var SB = 'https://dglclvwmqmlxjqkpdtbn.supabase.co';
  var SB_ANAHTAR = 'sb_publishable_DHt9rqkJSbyaWCW65JBf0w_XytWtDtn';
  var OYUN = 'https://oyun.kilicyolu.com';

  /* ── dil seçimi: seçilen dil tarayıcıda saklanır; sayfa başındaki küçük betik ona göre yönlendirir ── */
  var diller = document.querySelectorAll('.dil-sec a[data-dil]');
  for (var i = 0; i < diller.length; i++) {
    diller[i].addEventListener('click', function () {
      try { localStorage.setItem('ky_dil', this.getAttribute('data-dil')); } catch (e) { /* saklanamazsa bağlantı yine çalışır */ }
    });
  }

  /* ── harita şeridi: ilerleme çubuğu, sayaç, ok düğmeleri ── */
  var serit = document.querySelector('.yol-serit');
  if (serit) {
    var cubuk = document.querySelector('.yol-cubuk i');
    var sayi = document.querySelector('.yol-sayi b');
    var kartlar = serit.querySelectorAll('.kapi');
    var bekle = false;
    var guncelle = function () {
      bekle = false;
      var enfazla = serit.scrollWidth - serit.clientWidth;
      var oran = enfazla > 0 ? serit.scrollLeft / enfazla : 0;
      cubuk.style.transform = 'scaleX(' + Math.max(0.05, oran).toFixed(3) + ')';
      var orta = serit.scrollLeft + serit.clientWidth / 2, en = 0, yakin = 1e9;
      for (var k = 0; k < kartlar.length; k++) {
        var m = Math.abs(kartlar[k].offsetLeft + kartlar[k].offsetWidth / 2 - orta);
        if (m < yakin) { yakin = m; en = k; }
      }
      if (oran > 0.995) en = kartlar.length - 1;
      if (oran < 0.005) en = 0;
      sayi.textContent = en + 1;
    };
    serit.addEventListener('scroll', function () { if (!bekle) { bekle = true; requestAnimationFrame(guncelle); } }, { passive: true });
    var oklar = document.querySelectorAll('.yol-ok button');
    for (var o = 0; o < oklar.length; o++) {
      oklar[o].addEventListener('click', function () {
        serit.scrollBy({ left: Number(this.getAttribute('data-yon')) * serit.clientWidth * 0.8, behavior: 'smooth' });
      });
    }
    guncelle();
  }

  /* ── ön kayıt ── */
  var form = document.querySelector('.onkayit-form');
  if (form) {
    var giris = form.querySelector('input[name="eposta"]');
    var tuzak = form.querySelector('input[name="web"]');
    var dugme = form.querySelector('button[type="submit"]');
    var sonuc = form.querySelector('.onkayit-sonuc');
    var dugmeYazi = dugme.textContent;
    var goster = function (tur, anahtar) {
      sonuc.textContent = form.getAttribute('data-' + anahtar);
      sonuc.setAttribute('data-tur', tur);
      sonuc.hidden = false;
    };
    var kaynak = function () {
      try {
        var u = new URLSearchParams(location.search).get('utm_source');
        if (u) return u.slice(0, 60);
        if (document.referrer) { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) return h.slice(0, 60); }
      } catch (e) { /* kaynak bilinmiyor */ }
      return null;
    };
    form.addEventListener('submit', function (olay) {
      olay.preventDefault();
      var adres = giris.value.trim();
      if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/.test(adres) || adres.length > 254) { goster('hata', 'gecersiz'); giris.focus(); return; }
      dugme.disabled = true; dugme.textContent = form.getAttribute('data-gonder');
      fetch(SB + '/rest/v1/rpc/on_kayit_ekle', {
        method: 'POST',
        headers: { apikey: SB_ANAHTAR, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_eposta: adres, p_dil: form.getAttribute('data-dil'), p_kaynak: kaynak(), p_tuzak: tuzak.value || null })
      }).then(function (y) {
        if (!y.ok) throw new Error('sunucu ' + y.status);
        return y.json();
      }).then(function (d) {
        if (d === 'tamam') { goster('tamam', 'tamam'); giris.value = ''; giris.disabled = true; dugme.textContent = dugmeYazi; return; }
        goster('hata', d === 'gecersiz' ? 'gecersiz' : d === 'cok' ? 'cok' : 'ag');
        dugme.disabled = false; dugme.textContent = dugmeYazi;
      }).catch(function () {
        goster('hata', 'ag'); dugme.disabled = false; dugme.textContent = dugmeYazi;
      });
    });
  }

  /* ── destek formu: yazılanı hazır bir e-postaya çevirir, ziyaretçinin posta uygulamasını açar (sunucuya bir şey gitmez) ── */
  var destek = document.querySelector('form[data-destek]');
  if (destek) {
    var dSonuc = destek.querySelector('.destek-sonuc');
    var dGoster = function (tur, anahtar) {
      dSonuc.textContent = destek.getAttribute('data-m-' + anahtar);
      dSonuc.setAttribute('data-tur', tur);
      dSonuc.hidden = false;
    };
    destek.addEventListener('submit', function (olay) {
      olay.preventDefault();
      var mesaj = destek.elements.mesaj.value.trim();
      if (mesaj.length < 10) { dGoster('hata', 'kisa'); destek.elements.mesaj.focus(); return; }
      var satirlar = [mesaj, ''];
      var karakter = destek.elements.karakter.value.trim();
      var sunucu = destek.elements.sunucu.value.replace(/\D/g, '');
      if (karakter) satirlar.push(destek.getAttribute('data-e-karakter') + ': ' + karakter);
      if (sunucu) satirlar.push(destek.getAttribute('data-e-sunucu') + ': ' + sunucu);
      var adres = 'mailto:' + destek.getAttribute('data-adres') +
        '?subject=' + encodeURIComponent('Kılıç Yolu: ' + destek.elements.konu.value) +
        '&body=' + encodeURIComponent(satirlar.join('\r\n'));
      destek.setAttribute('data-son', adres);
      dGoster('tamam', 'hazir');
      location.href = adres;
    });
  }
  var kopyalar = document.querySelectorAll('button[data-kopya]');
  for (var kp = 0; kp < kopyalar.length; kp++) {
    kopyalar[kp].addEventListener('click', function () {
      var dugmeK = this, yazi = dugmeK.getAttribute('data-kopya');
      var bitti = function () { dugmeK.textContent = dugmeK.getAttribute('data-tamam'); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(yazi).then(bitti, function () { /* kopyalanamadı: adres yanında yazıyor */ }); return; }
      try {
        var gecici = document.createElement('textarea'); gecici.value = yazi; document.body.appendChild(gecici);
        gecici.select(); document.execCommand('copy'); document.body.removeChild(gecici); bitti();
      } catch (e) { /* kopyalanamadı: adres yanında yazıyor */ }
    });
  }

  /* ── canlı duyurular ve sürüm: oyunun dosya sunucusundan okunur; okunamazsa sayfadaki gömülü hâl kalır ── */
  var liste = document.querySelector('ul[data-duyuru]');
  if (liste && window.fetch) {
    var kisalt = function (s) {
      s = String(s || '').trim();
      if (s.length <= 170) return s;
      var k = s.slice(0, 170); k = k.slice(0, k.lastIndexOf(' ')).replace(/[ ,;:.]+$/, '');
      return k + '…';
    };
    var ciz = function (maddeler) {
      if (!maddeler.length) return;
      var parca = document.createDocumentFragment();
      for (var n = 0; n < maddeler.length; n++) {
        var li = document.createElement('li'), t = document.createElement('time'), b = document.createElement('h3'), p = document.createElement('p');
        t.textContent = maddeler[n].t; b.textContent = maddeler[n].b; p.textContent = kisalt(maddeler[n].m);
        li.appendChild(t); li.appendChild(b); li.appendChild(p); parca.appendChild(li);
      }
      liste.textContent = ''; liste.appendChild(parca);
    };
    var yukle = function () {
      var dil = liste.getAttribute('data-duyuru');
      fetch(OYUN + '/surum.json', { cache: 'no-cache' }).then(function (y) { return y.json(); }).then(function (surum) {
        var s = document.querySelector('[data-surum]');
        if (s && /^[0-9.]{1,12}$/.test(surum.surum || '')) s.textContent = surum.surum;
        var ozet = surum.dosyalar && surum.dosyalar['duyuru.json'] && surum.dosyalar['duyuru.json'][0];
        if (!/^[0-9a-f]{64}$/.test(ozet || '')) return null;
        var istekler = [fetch(OYUN + '/dosya/' + ozet).then(function (y) { return y.json(); })];
        if (dil === 'en') istekler.push(fetch('duyuru.json', { cache: 'no-cache' }).then(function (y) { return y.json(); }));
        return Promise.all(istekler);
      }).then(function (v) {
        if (!v || !Array.isArray(v[0])) return;
        var secilen = [];
        for (var n = 0; n < v[0].length && secilen.length < 3; n++) {
          var d = v[0][n];
          if (!d || !d.k) continue;
          if (dil === 'en') { var c = v[1] && v[1][d.k]; if (c && c.b && c.m) secilen.push({ t: c.t || d.t, b: c.b, m: c.m }); }
          else if (d.b && d.m) secilen.push({ t: d.t, b: d.b, m: d.m });
        }
        ciz(secilen);
      }).catch(function () { /* gömülü duyurular kalır */ });
    };
    if ('IntersectionObserver' in window) {
      var goz = new IntersectionObserver(function (g) {
        if (g[0].isIntersecting) { goz.disconnect(); yukle(); }
      }, { rootMargin: '600px 0px' });
      goz.observe(liste);
    } else { yukle(); }
  }
})();
