/* Kılıç Yolu sitesi: dil seçimi, harita şeridi, ön kayıt, destek formu, canlı duyurular. Aslı oyun deposunda site/ klasöründe.
   Dış kitaplık yok. Sunucu adresleri gizli değildir (açık anahtar; yalnız on_kayit_ekle ve deneme_basvur çağrılabilir). */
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

  var AZ = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var gor = function (oge, is, esik) { if (oge && 'IntersectionObserver' in window) new IntersectionObserver(function (g) { is(g[g.length - 1].isIntersecting); }, { threshold: esik || 0 }).observe(oge); };

  /* ── video kapakları ekrana yaklaşınca iner (kapak resmi ve logo onları beklemesin) ── */
  Array.prototype.forEach.call(document.querySelectorAll('video[data-poster]'), function (v) {
    var koy = function () { if (v.hasAttribute('data-poster')) { if (!v.poster) v.poster = v.getAttribute('data-poster'); v.removeAttribute('data-poster'); } };
    if (!('IntersectionObserver' in window)) { koy(); return; }
    var g = new IntersectionObserver(function (x) { if (x[x.length - 1].isIntersecting) { g.disconnect(); koy(); } }, { rootMargin: '500px 0px' }); g.observe(v);
  });

  /* ── üst şerit: inerken gizlenir, çıkarken gelir; telefonda menü düğmeyle açılır ── */
  var ust = document.querySelector('.ust');
  if (ust) {
    var menuDugme = ust.querySelector('.ust-ac'), sonY = 0, ustBekle = false;
    var menuAc = function (ac) {
      if (!menuDugme) return;
      ust.classList.toggle('acik', ac); menuDugme.setAttribute('aria-expanded', ac ? 'true' : 'false'); menuDugme.setAttribute('aria-label', menuDugme.getAttribute(ac ? 'data-kapat' : 'data-ac'));
    };
    var ustYaz = function () {
      ustBekle = false; var y = Math.max(0, window.scrollY);
      ust.classList.toggle('kaydi', y > 24);
      if (Math.abs(y - sonY) > 8) { ust.classList.toggle('gizle', y > sonY && y > 240 && !ust.classList.contains('acik')); sonY = y; }
    };
    window.addEventListener('scroll', function () { if (!ustBekle) { ustBekle = true; requestAnimationFrame(ustYaz); } }, { passive: true });
    if (menuDugme) {
      menuDugme.addEventListener('click', function () { menuAc(!ust.classList.contains('acik')); });
      document.addEventListener('click', function (o) { if (ust.classList.contains('acik') && (!ust.contains(o.target) || (o.target.closest && o.target.closest('.ust-menu a')))) menuAc(false); });
      document.addEventListener('keydown', function (o) { if (o.key === 'Escape' && ust.classList.contains('acik')) { menuAc(false); menuDugme.focus(); } });
    }
    ustYaz();
  }

  /* ── telefonda alttaki ön kayıt şeridi: kapak geçilince gelir, formlar ekrandayken çekilir; ön kayıt yapılınca bir daha çıkmaz ── */
  var yapis = document.querySelector('.yapis'), yapisEngel = {}, yapisHazir = false;
  var yapisYaz = function () { if (!yapis) return; var e = false; for (var k in yapisEngel) if (yapisEngel[k]) e = true; yapis.classList.toggle('gor', yapisHazir && !e); };
  var onKayitli = false; try { onKayitli = localStorage.getItem('ky_onkayit') === '1'; } catch (e) { /* saklanamıyor */ }
  if (yapis && !onKayitli) {
    yapis.hidden = false; document.body.classList.add('yapisli');
    var kapakOge = document.querySelector('.kapak, .r-kapak');
    if (kapakOge) gor(kapakOge, function (v) { yapisEngel.kapak = v; yapisHazir = true; yapisYaz(); }, 0.12); else window.addEventListener('scroll', function () { yapisHazir = window.scrollY > 320; yapisYaz(); }, { passive: true });
    ['.onkayit', '.deneme', '.r-son', 'form[data-destek]'].forEach(function (x) { gor(document.querySelector(x), function (v) { yapisEngel[x] = v; yapisYaz(); }, 0.08); });
  }

  /* ── kapaktaki meşale korları: hafif bir tuval; kapak ekranda değilken ve "hareketi azalt" seçiliyken çalışmaz ── */
  var kor = document.querySelector('.kapak-kor');
  if (kor && kor.getContext && !AZ && !(navigator.connection && navigator.connection.saveData)) {
    var kx = kor.getContext('2d'), K = [], kW = 0, kH = 0, kSon = 0, kAcik = false;
    var kIsik = document.createElement('canvas'), kg = kIsik.getContext('2d'); kIsik.width = kIsik.height = 48;
    var kd = kg.createRadialGradient(24, 24, 0, 24, 24, 24); kd.addColorStop(0, 'rgba(255,226,160,1)'); kd.addColorStop(0.12, 'rgba(255,190,90,.95)'); kd.addColorStop(0.3, 'rgba(255,130,40,.3)'); kd.addColorStop(1, 'rgba(255,90,20,0)'); kg.fillStyle = kd; kg.fillRect(0, 0, 48, 48);
    var kBoy = function () { kW = kor.width = kor.clientWidth; kH = kor.height = kor.clientHeight; };
    var kYeni = function (p, ilk) { p.x = Math.random() * kW; p.y = ilk ? Math.random() * kH : kH + 8; p.h = 14 + Math.random() * 42; p.b = 0.7 + Math.random() * 1.9; p.f = Math.random() * 6.3; p.s = 0.4 + Math.random() * 1.1; return p; };
    var kCiz = function (t) {
      if (!kAcik) return; requestAnimationFrame(kCiz);
      var dt = Math.min(0.05, (t - kSon) / 1000 || 0); kSon = t; kx.clearRect(0, 0, kW, kH); kx.globalCompositeOperation = 'lighter';
      for (var n = 0; n < K.length; n++) {
        var p = K[n]; p.y -= p.h * dt; p.x += Math.sin(t / 900 * p.s + p.f) * 11 * dt; if (p.y < kH * 0.1) kYeni(p);
        var a = Math.min(1, (p.y - kH * 0.1) / (kH * 0.4)) * (0.55 + 0.45 * Math.sin(t / 170 * p.s + p.f));
        var cap = p.b * 9; kx.globalAlpha = Math.max(0, a); kx.drawImage(kIsik, p.x - cap / 2, p.y - cap / 2, cap, cap);
      }
    };
    kBoy(); for (var kn = 0; kn < (kW > 800 ? 54 : 30); kn++) K.push(kYeni({}, true));
    window.addEventListener('resize', kBoy);
    gor(kor, function (v) { if (v && !kAcik) { kAcik = true; requestAnimationFrame(kCiz); } else if (!v) kAcik = false; });
  }

  /* ── sınıf sahnesi: sınıf sekmesi, beceri çubuğu; beceri oyundaki bekleme halkası gibi dolar, bitince sıradaki oynar ── */
  var sekmeler = document.querySelectorAll('.sahne-sec button');
  if (sekmeler.length) {
    var sahneler = [], sahneGor = {};
    Array.prototype.forEach.call(document.querySelectorAll('.sahne'), function (kutu, sira) {
      var v = kutu.querySelector('video'), D = Array.prototype.slice.call(kutu.querySelectorAll('.beceri button')), ack = kutu.querySelector('.beceri-ack'), yol = kutu.getAttribute('data-kok'), simdi = 0, tur = 0, elle = false, yuklu = '';
      var S = { kutu: kutu };
      var yaz = function () { for (var n = 0; n < D.length; n++) { D[n].setAttribute('aria-pressed', n === simdi ? 'true' : 'false'); D[n].style.setProperty('--p', n === simdi && (elle || AZ) ? '360deg' : '0deg'); } ack.textContent = D[simdi].parentNode.querySelector('span').textContent; };
      S.sec = function (n) { simdi = (n + D.length) % D.length; tur = 0; yaz(); S.oyna(); };
      S.oyna = function () {
        var fx = D[simdi].getAttribute('data-fx');
        if (yuklu !== fx) { yuklu = fx; v.poster = yol + 'b-' + fx + '.webp'; v.src = yol + 'b-' + fx + '.mp4'; } else if (v.ended) v.currentTime = 0;
        var s = v.play(); if (s && s.catch) s.catch(function () { /* oynatılamadı: kapak resmi durur */ });
      };
      S.dur = function () { v.pause(); };
      v.addEventListener('timeupdate', function () { if (!elle && !AZ && v.duration) D[simdi].style.setProperty('--p', Math.min(360, 360 * (tur + v.currentTime / v.duration) / 2).toFixed(0) + 'deg'); });
      v.addEventListener('ended', function () { tur++; if (AZ) return; if (!elle && tur >= 2) S.sec(simdi + 1); else { v.currentTime = 0; S.oyna(); } });
      D.forEach(function (b, n) { b.addEventListener('click', function () { elle = true; S.sec(n); }); });
      yaz(); sahneler[sira] = S;
      gor(kutu.querySelector('.sahne-ekran'), function (x) { sahneGor[sira] = x; if (x && !kutu.hidden && !AZ) S.oyna(); else S.dur(); }, 0.35);
    });
    var sinifSec = function (n, odak) {
      for (var i2 = 0; i2 < sekmeler.length; i2++) { var on = i2 === n; sekmeler[i2].setAttribute('aria-selected', on ? 'true' : 'false'); sekmeler[i2].tabIndex = on ? 0 : -1; sahneler[i2].kutu.hidden = !on; if (!on) sahneler[i2].dur(); }
      if (odak) sekmeler[n].focus();
    };
    Array.prototype.forEach.call(sekmeler, function (b, n) {
      b.addEventListener('click', function () { sinifSec(n); });
      b.addEventListener('keydown', function (o) { if (o.key === 'ArrowRight' || o.key === 'ArrowLeft') { o.preventDefault(); sinifSec((n + 1) % sekmeler.length, true); } });
    });
    sinifSec(0);
  }

  /* ── harita şeridi: ilerleme çubuğu, sayaç, ok düğmeleri, ortadaki haritanın rengini alan hava ── */
  var serit = document.querySelector('.yol-serit');
  if (serit) {
    var cubuk = document.querySelector('.yol-cubuk i');
    var sayi = document.querySelector('.yol-sayi b');
    var kartlar = serit.querySelectorAll('.kapi');
    var bekle = false, hava = document.querySelectorAll('.yol-hava i'), havaNo = -1, havaSira = 0;
    var havaYaz = function (n) { if (n === havaNo || !hava.length) return; havaNo = n; var r = kartlar[n].querySelector('img'), y = hava[havaSira ^= 1]; y.style.backgroundImage = 'url("' + (r.currentSrc || r.src) + '")'; y.classList.add('on'); hava[havaSira ^ 1].classList.remove('on'); };
    var havaAcik = false; gor(serit, function (v) { havaAcik = v; if (v) guncelle(); });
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
      sayi.textContent = en + 1; if (havaAcik) havaYaz(en);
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

  /* ── ön kayıt ve deneme başvurusu: aynı gönderme yolu. oku(): gönderilecek veri ya da gösterilecek uyarının adı ── */
  var kaynak = function () {
    try {
      var u = new URLSearchParams(location.search).get('utm_source');
      if (u) return u.slice(0, 60);
      if (document.referrer) { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) return h.slice(0, 60); }
    } catch (e) { /* kaynak bilinmiyor */ }
    return null;
  };
  var EPOSTA = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/;
  var formKur = function (form, islev, oku, bitti) {
    if (!form) return;
    var dugme = form.querySelector('button[type="submit"]'), sonuc = form.querySelector('.onkayit-sonuc'), dugmeYazi = dugme.textContent;
    var goster = function (tur, anahtar) {
      sonuc.textContent = form.getAttribute('data-' + anahtar);
      sonuc.setAttribute('data-tur', tur);
      sonuc.hidden = false;
    };
    form.addEventListener('submit', function (olay) {
      olay.preventDefault();
      var veri = oku(form);
      if (typeof veri === 'string') { goster('hata', veri); return; }
      veri.p_dil = form.getAttribute('data-dil'); veri.p_kaynak = kaynak(); veri.p_tuzak = form.elements.web.value || null;
      dugme.disabled = true; dugme.textContent = form.getAttribute('data-gonder');
      fetch(SB + '/rest/v1/rpc/' + islev, {
        method: 'POST', headers: { apikey: SB_ANAHTAR, 'Content-Type': 'application/json' }, body: JSON.stringify(veri)
      }).then(function (y) {
        if (!y.ok) throw new Error('sunucu ' + y.status);
        return y.json();
      }).then(function (d) {
        dugme.textContent = dugmeYazi;
        if (d === 'tamam') {
          goster('tamam', 'tamam'); if (bitti) bitti();
          for (var n = 0; n < form.elements.length; n++) { var g = form.elements[n]; if (g.tagName === 'INPUT') { if (g.type !== 'radio' && g.type !== 'checkbox') g.value = ''; g.disabled = true; } }
          return;
        }
        goster('hata', d === 'gecersiz' ? 'gecersiz' : d === 'cok' ? 'cok' : 'ag'); dugme.disabled = false;
      }).catch(function () {
        goster('hata', 'ag'); dugme.disabled = false; dugme.textContent = dugmeYazi;
      });
    });
  };
  formKur(document.querySelector('.onkayit-form'), 'on_kayit_ekle', function (f) {
    var g = f.elements.eposta, adres = g.value.trim();
    if (!EPOSTA.test(adres) || adres.length > 254) { g.focus(); return 'gecersiz'; }
    if (!f.elements.izin.checked) { f.elements.izin.focus(); return 'izinsiz'; }
    return { p_eposta: adres };
  }, function () {
    try { localStorage.setItem('ky_onkayit', '1'); } catch (e) { /* saklanamıyor */ }
    if (yapis) { yapisHazir = false; yapisYaz(); yapis.hidden = true; }
    var k = document.querySelector('.kazanc'); if (k && k.showModal) k.showModal();
  });
  var kazanc = document.querySelector('.kazanc');
  if (kazanc) {
    kazanc.addEventListener('click', function (o) { if (o.target === kazanc || o.target.hasAttribute('data-kapat')) kazanc.close(); });
    var paylas = kazanc.querySelector('[data-paylas]');
    paylas.addEventListener('click', function () {
      var soz = paylas.getAttribute('data-paylas'), adr = location.origin + location.pathname + '?utm_source=arkadas';
      if (navigator.share) { navigator.share({ title: 'Kılıç Yolu', text: soz, url: adr }).catch(function () { /* vazgeçti */ }); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(soz + ' ' + adr).then(function () { paylas.textContent = paylas.getAttribute('data-tamam'); });
    });
  }
  formKur(document.querySelector('.deneme-form'), 'deneme_basvur', function (f) {
    var t = f.elements.telefon, i = f.elements.instagram, e = f.elements.eposta, tel = t.value.trim(), ep = e.value.trim(), ig = i.value.trim().replace(/^(https?:\/\/)?((www|m)\.)?instagram\.com\//i, '').replace(/[\/?].*$/, '');
    if (tel.length < 2) { t.focus(); return 'telefonyok'; }
    if (EPOSTA.test(ig) && !ep) { ep = ig; ig = ''; }      /* e-postasını Instagram kutusuna yazan */
    if (!ig && !ep) { i.focus(); return 'iletisimyok'; }
    if (ig && !/^@?[a-z0-9._]{3,30}$/i.test(ig)) { i.focus(); return 'gecersiz'; }
    if (ep && (!EPOSTA.test(ep) || ep.length > 254)) { e.focus(); return 'epostayanlis'; }
    return { p_iletisim: ig || ep, p_eposta: ig && ep ? ep : null, p_sistem: f.elements.sistem.value, p_telefon: tel };
  });

  /* ── tanıtım videosu: ekrana girince iner ve döner, çıkınca durur; "hareketi azalt" seçiliyse yalnız düğmeyle oynar ── */
  var video = document.querySelector('.oynanis-video');
  if (video) {
    var vDugme = document.querySelector('.oynanis-dugme'), elle = AZ;
    var vYaz = function () { vDugme.classList.toggle('durdu', video.paused); vDugme.setAttribute('aria-label', vDugme.getAttribute(video.paused ? 'data-oynat' : 'data-durdur')); };
    var oynat = function () { var s = video.play(); if (s && s.catch) s.catch(vYaz); };
    video.addEventListener('play', vYaz); video.addEventListener('pause', vYaz);
    vDugme.addEventListener('click', function () { elle = !video.paused; if (video.paused) oynat(); else video.pause(); });
    vYaz();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (g) {
        if (g[g.length - 1].isIntersecting) { if (!elle) oynat(); } else if (!video.paused) video.pause();
      }, { threshold: 0.25 }).observe(video);
    }
  }

  /* ── dokununca büyüyen resimler: aynı şeritte ileri geri gezilir ── */
  var buyuk = document.querySelector('dialog.buyuk');
  if (buyuk && buyuk.showModal) {
    var bSerit = [], bSira = 0, bResim = buyuk.querySelector('img'), bYazi = buyuk.querySelector('p');
    var bGoster = function (n) {
      bSira = (n + bSerit.length) % bSerit.length;
      var li = bSerit[bSira], r = li.querySelector('img'), b = document.createElement('b');
      bResim.src = r.src; bResim.alt = r.alt; b.textContent = li.querySelector('div b').textContent;
      bYazi.textContent = ''; bYazi.appendChild(b); bYazi.appendChild(document.createTextNode(li.querySelector('div span').textContent));
    };
    var bKart = document.querySelectorAll('.kart-ac');
    for (var bk = 0; bk < bKart.length; bk++) {
      bKart[bk].addEventListener('click', function () {
        var li = this.parentNode; bSerit = Array.prototype.slice.call(li.parentNode.children); bGoster(bSerit.indexOf(li)); buyuk.showModal();
      });
    }
    buyuk.addEventListener('click', function (o) {
      var yon = o.target.getAttribute && o.target.getAttribute('data-yon');
      if (yon) bGoster(bSira + Number(yon)); else buyuk.close();
    });
    buyuk.addEventListener('keydown', function (o) { if (o.key === 'ArrowLeft') bGoster(bSira - 1); if (o.key === 'ArrowRight') bGoster(bSira + 1); });
    var bX = null;
    buyuk.addEventListener('touchstart', function (o) { bX = o.touches.length === 1 ? o.touches[0].clientX : null; }, { passive: true });
    buyuk.addEventListener('touchend', function (o) { if (bX === null) return; var f = o.changedTouches[0].clientX - bX; bX = null; if (Math.abs(f) > 50) { o.preventDefault(); bGoster(bSira + (f < 0 ? 1 : -1)); } });
  } else { document.documentElement.classList.add('buyutmez'); }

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
  var surumYaz = function (v) { if (/^[0-9.]{1,12}$/.test(v.surum || '')) Array.prototype.forEach.call(document.querySelectorAll('[data-surum]'), function (s) { s.textContent = v.surum; }); };
  var liste = document.querySelector('ul[data-duyuru]');
  if (!liste && window.fetch && document.querySelector('[data-surum]')) fetch(OYUN + '/surum.json', { cache: 'no-cache' }).then(function (y) { return y.json(); }).then(surumYaz).catch(function () { /* gömülü numara kalır */ });
  if (liste && window.fetch) {
    var kisalt = function (s) {
      s = String(s || '').trim();
      if (s.length <= 118) return s;
      var k = s.slice(0, 118); k = k.slice(0, k.lastIndexOf(' ')).replace(/[ ,;:.]+$/, '');
      return k + '…';
    };
    var ciz = function (maddeler) {
      if (!maddeler.length) return;
      var parca = document.createDocumentFragment();
      for (var n = 0; n < maddeler.length; n++) {
        var li = document.createElement('li'), t = document.createElement('time'), b = document.createElement('h3'), p = document.createElement('p'), a = document.createElement('a');
        t.textContent = maddeler[n].t; b.textContent = maddeler[n].b; p.textContent = kisalt(maddeler[n].m);
        a.textContent = liste.getAttribute('data-devam'); a.href = 'yenilikler.html#d-' + encodeURIComponent(maddeler[n].k);
        li.appendChild(t); li.appendChild(b); li.appendChild(p); li.appendChild(a); parca.appendChild(li);
      }
      liste.textContent = ''; liste.appendChild(parca);
    };
    var yukle = function () {
      var dil = liste.getAttribute('data-duyuru');
      fetch(OYUN + '/surum.json', { cache: 'no-cache' }).then(function (y) { return y.json(); }).then(function (surum) {
        surumYaz(surum);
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
          if (dil === 'en') { var c = v[1] && v[1][d.k]; if (c && c.b && c.m) secilen.push({ k: d.k, t: c.t || d.t, b: c.b, m: c.m }); }
          else if (d.b && d.m) secilen.push({ k: d.k, t: d.t, b: d.b, m: d.m });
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
