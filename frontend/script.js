(() => {
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches, en = document.documentElement.lang === 'en';
  document.documentElement.classList.add('js');

  // cuplikan tanpa suara yang jalan sendiri di atas gambarnya, gambarnya tetap dipakai kalau video gagal
  const hemat = navigator.connection && navigator.connection.saveData;
  const cuplikan = (wadah, src) => {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true;
    v.className = 'cuplikan'; v.src = src;
    v.addEventListener('playing', () => v.classList.add('siap'), { once: true });
    wadah.append(v); v.play().catch(() => {});
    return v;
  };

  // menu HP
  const tm = $('.buka-menu'), menu = $('#menu');
  const setMenu = (b) => { menu.classList.toggle('buka', b); document.documentElement.classList.toggle('menu-buka', b); tm.setAttribute('aria-expanded', String(b)); tm.textContent = b ? tm.dataset.tutup : tm.dataset.buka; };
  const tutup = () => setMenu(false);
  tm.onclick = () => setMenu(!menu.classList.contains('buka'));
  menu.onclick = tutup;
  matchMedia('(min-width:861px)').addEventListener('change', tutup);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('buka')) { tutup(); tm.focus(); } });

  // hero: gambar ganti dengan potongan keras seperti di editan, tombol rana kamera ikut turun
  const lensa = $('.lensa');
  if (lensa) {
    const im = $$('img', lensa), jd = $('.sedang a'), jeda = $('.jeda'), kamera = $('.kamera');
    let k = 0, henti = tenang, lihat = true;
    let vid = null;
    const catat = (n) => {
      kamera.classList.remove('jepret'); void kamera.offsetWidth; kamera.classList.add('jepret');
      jd.textContent = im[n].dataset.judul; jd.href = im[n].dataset.url; k = n;
    };
    const mulaiVideo = () => {
      vid = cuplikan(lensa, matchMedia('(max-width:700px)').matches ? lensa.dataset.videoHp : lensa.dataset.video);
      vid.addEventListener('timeupdate', () => { const n = Math.min(im.length - 1, Math.floor(vid.currentTime / 3)); if (vid.classList.contains('siap') && n !== k) catat(n); });
      // titik potong tiap adegan beda, diganti tepat di frame pertamanya
      const potong = (t) => { vid.style.objectPosition = im[Math.min(im.length - 1, Math.floor(t / 3 + 0.001))].style.objectPosition; };
      potong(0);
      if (vid.requestVideoFrameCallback) { const tiap = (_, m) => { potong(m.mediaTime); vid.requestVideoFrameCallback(tiap); }; vid.requestVideoFrameCallback(tiap); }
      else vid.addEventListener('timeupdate', () => potong(vid.currentTime));
      if (henti) vid.pause();
    };
    if (!tenang && !hemat) { if (document.readyState === 'complete') mulaiVideo(); else addEventListener('load', mulaiVideo); }
    const tombol = () => { lensa.classList.toggle('diam', henti); if (vid) { if (henti) vid.pause(); else vid.play().catch(() => {}); } jeda.setAttribute('aria-pressed', String(henti)); jeda.setAttribute('aria-label', henti ? jeda.dataset.lanjut : jeda.dataset.jeda); };
    tombol();
    const ganti = async () => {
      const n = (k + 1) % im.length;
      im[n].loading = 'eager';
      try { await im[n].decode(); } catch { return; }
      if (henti) return;
      im[k].classList.remove('tampil'); im[n].classList.add('tampil'); catat(n);
    };
    new IntersectionObserver(([e]) => { lihat = e.isIntersecting; if (vid && !henti) { if (lihat) vid.play().catch(() => {}); else vid.pause(); } }).observe(lensa);
    setInterval(() => { if (!henti && lihat && !document.hidden && !(vid && vid.classList.contains('siap'))) ganti(); }, 3200);
    jeda.onclick = () => { henti = !henti; tombol(); if (!henti && !vid) ganti(); };
  }

  // karya: kursor (atau scroll di HP) menggeser adegan dari teasernya
  const kursor = matchMedia('(hover:hover)').matches;
  const siap = (a) => {
    if (a.strip) return;
    const n = +a.dataset.n, g = $('.gambar', a);
    a.strip = document.createElement('span'); a.strip.className = 'strip'; a.strip.style.backgroundSize = `100% ${n * 100}%`;
    const t = document.createElement('span'); t.className = 'tik'; t.innerHTML = '<i></i>'.repeat(n); a.tik = [...t.children];
    g.append(a.strip, t);
    const src = kursor ? a.dataset.strip : a.dataset.hp, p = new Image(); p.src = src;
    p.decode().then(() => { a.strip.style.backgroundImage = `url(${src})`; a.ada = true; if (a.k) tampil(a, a.k); }).catch(() => {});
  };
  const tampil = (a, k) => {
    a.k = k; if (!a.ada) return;
    a.classList.add('main'); a.strip.classList.add('siap');
    a.strip.style.backgroundPositionY = (k / (a.dataset.n - 1)) * 100 + '%';
    a.tik.forEach((i, x) => i.classList.toggle('di', x === k));
  };
  // layar sentuh: adegan berganti menurut waktu, bukan jarak scroll, lalu berhenti setelah satu putaran
  let mainKini = null, jamMain = 0, vidKini = null;
  const main = (a) => {
    if (a === mainKini) return;
    clearInterval(jamMain); clearTimeout(jamMain); mainKini = a;
    if (vidKini) { vidKini.pause(); vidKini.remove(); vidKini = null; }
    if (!a || hemat || tenang) return;
    if (a.dataset.klip) { jamMain = setTimeout(() => { vidKini = cuplikan($('.gambar', a), a.dataset.klip); }, 320); return; }
    if (!a.dataset.n) return;
    siap(a);
    const n = +a.dataset.n; let x = 0;
    jamMain = setInterval(() => { if (document.hidden || !a.ada) return; x++; tampil(a, x % n); if (x >= n) clearInterval(jamMain); }, 1500);
  };

  // HP: semua teaser tampil bergantian di satu bingkai yang diam
  const mosaik = $('.beranda .mosaik');
  if (mosaik && !tenang) {
    const hp = matchMedia('(max-width:700px) and (orientation:portrait)'), k = $$('.kartu', mosaik);
    const g = document.createElement('div'); g.className = 'gulungan'; g.append(...mosaik.children); mosaik.append(g);
    const pot = document.createElement('div'); pot.className = 'potongan'; pot.setAttribute('aria-hidden', 'true');
    pot.innerHTML = '<i></i>'.repeat(k.length);
    const bar = [...pot.children]; mosaik.style.setProperty('--n', k.length);
    let kini = -1, dulu = null, minta = 0, terakhir = 0, minta2 = 0;
    const gerak = () => {
      minta = 0; if (!hp.matches) return;
      const r = mosaik.getBoundingClientRect(); if (r.top > innerHeight * 1.1 || r.bottom < 0) { if (vidKini || mainKini) { main(null); kini = -1; } return; }
      const x = Math.max(0, Math.min(0.9999, -r.top / (r.height - g.offsetHeight))) * k.length;
      let i = Math.floor(x);
      // jarak aman supaya tidak bolak-balik di perbatasan, dan tidak berkedip saat di-scroll kencang
      if (kini >= 0 && Math.abs(x - (i > kini ? i : i + 1)) < 0.08 && Math.abs(i - kini) === 1) i = kini;
      if (i !== kini && performance.now() - terakhir < 420) { clearTimeout(minta2); minta2 = setTimeout(gerak, 430); return; }
      if (i !== kini) {
        terakhir = performance.now(); bar.forEach((b, j) => b.style.setProperty('--i', j <= i ? 1 : 0));
        const a = k[i], gb = $('.gambar', a), maju = i > kini;
        k.forEach((c) => c.classList.remove('kini'));
        a.classList.add('kini');
        const w = gb.offsetWidth, h = gb.offsetHeight;
        if (dulu && w) {
          gb.animate([{ clipPath: `inset(${Math.max(0, (h - dulu[1]) / 2)}px ${Math.max(0, (w - dulu[0]) / 2)}px)` }, { clipPath: 'inset(0)' }], { duration: 460, easing: 'cubic-bezier(.7,0,.15,1)' });
          $('.nama', a).animate([{ transform: `translateY(${maju ? 22 : -22}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,.8,.2,1)' });
        }
        dulu = [w, h]; kini = i;
        if (k[i].dataset.n) { k[i].k = 0; if (k[i].strip) k[i].strip.classList.remove('siap'); }
        mainKini = null; main(k[i]); if (!hemat && k[i + 1] && k[i + 1].dataset.n && !k[i + 1].dataset.klip) siap(k[i + 1]);
        [k[i + 1], k[i + 2]].forEach((b) => { if (b) $('img', b).loading = 'eager'; });
      }
    };
    const pasang = () => {
      mosaik.classList.toggle('panggung', hp.matches);
      if (hp.matches) { g.append(pot); k.forEach((a) => a.classList.remove('tunggu')); kini = -1; dulu = null; k.forEach((a) => a.classList.remove('kini')); gerak(); }
      else { pot.remove(); }
    };
    hp.addEventListener('change', pasang); pasang();
    addEventListener('scroll', () => { minta = minta || requestAnimationFrame(gerak); }, { passive: true });
    addEventListener('resize', () => { minta = minta || requestAnimationFrame(gerak); });
  }

  // gerak yang mengikuti scroll dan kursor, dihaluskan, hanya jalan saat ada yang berubah
  if (!tenang) {
    const jalur = [], jepit = (x) => Math.max(0, Math.min(1, x));
    const ikut = (el, prop, target, laju = 0.14, jadi) => { if (el) jalur.push({ el, prop, target, laju, jadi, v: null, lihat: false }); };
    const kotak = (el) => el.getBoundingClientRect(), sempit = matchMedia('(max-width:1000px)');
    let ky = 0, jalan = 0;
    if (lensa) {
      ikut(lensa, '--b', () => jepit((scrollY - 20) / (lensa.offsetTop + lensa.offsetHeight * 0.8)));
      ikut(lensa, '--y', () => ky, 0.07);
      if (matchMedia('(hover:hover)').matches) $('.hero').addEventListener('pointermove', (e) => { ky = (e.clientY / innerHeight - 0.5) * 2; mulai(); });
    }
    const lebar = $('.satu .gambar');
    // hanya kalau belum terlihat saat halaman dibuka
    if (lebar && !lebar.closest('.panggung') && kotak(lebar).top > innerHeight * 0.6) ikut(lebar, '--p', () => jepit((innerHeight - kotak(lebar.parentElement).top) / (innerHeight * 0.72)));
    $$('.layanan li').forEach((li) => {
      const g = $('img', li);
      ikut(g, '--m', () => { const r = kotak(li); if (matchMedia('(hover:none)').matches) li.classList.toggle('tengah', r.top + r.height / 2 < innerHeight * 0.7); return jepit((innerHeight * 0.98 - r.top) / (innerHeight * 0.34)); });
    });
    const garis = $('.garis');
    if (garis) {
      const li = $$('li', garis);
      ikut(garis, '--p', () => { const r = kotak(garis); return sempit.matches ? jepit((innerHeight * 0.62 - r.top) / r.height) : jepit((innerHeight * 0.86 - r.top) / (innerHeight * 0.5)); }, 0.09,
        (v) => li.forEach((x, n) => x.classList.toggle('belum-lewat', v < (sempit.matches ? x.offsetTop / garis.offsetHeight : [0, 0.143, 0.571, 0.97][n]) - 0.004)));
    }
    const io = new IntersectionObserver((es) => { for (const e of es) for (const j of jalur) if (j.el === e.target) j.lihat = e.isIntersecting; mulai(); }, { rootMargin: '15% 0px' });
    new Set(jalur.map((j) => j.el)).forEach((el) => io.observe(el));
    let lalu = 0;
    const putaran = (w) => {
      const dt = Math.min(3, (w - lalu) / 16.7) || 1; lalu = w; jalan = 0;
      const kerja = jalur.filter((j) => j.lihat).map((j) => [j, j.target()]);
      for (const [j, t] of kerja) {
        const d = j.v === null ? 0 : t - j.v;
        const v = j.v === null || Math.abs(d) < 0.0008 ? t : j.v + d * (1 - (1 - j.laju) ** dt);
        if (v !== j.v) { j.v = v; j.el.style.setProperty(j.prop, v.toFixed(4)); if (j.jadi) j.jadi(v); }
        if (v !== t) jalan = 1;
      }
      if (jalan) requestAnimationFrame(putaran);
    };
    const mulai = () => { if (!jalan) { jalan = 1; lalu = performance.now(); requestAnimationFrame(putaran); } };
    addEventListener('scroll', mulai, { passive: true }); addEventListener('resize', mulai);

    // kartu di bawah layar menunggu, lalu dibuka playhead dari kiri ke kanan
    const masuk = new IntersectionObserver((es) => {
      es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left).forEach((e, n) => {
        const a = e.target; masuk.unobserve(a); a.style.setProperty('--d', n * 0.13 + 's'); a.classList.remove('tunggu'); a.classList.add('putar-masuk');
        setTimeout(() => a.classList.remove('putar-masuk'), 1300 + n * 130);
      });
    }, { rootMargin: '0px 0px -14% 0px' });
    $$('.baris:not(.satu) .kartu').forEach((a) => { if (!a.closest('.panggung') && kotak(a).top > innerHeight) { a.classList.add('tunggu'); masuk.observe(a); } });

    const kl = $('.kaki-logo');
    if (kotak(kl).top > innerHeight) { kl.classList.add('tunggu'); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { kl.classList.remove('tunggu'); o.disconnect(); } }, { threshold: 0.7 }).observe(kl); }
  }

  const kartu = $$('.kartu[data-n]'), kartuKlip = $$('.kartu[data-n], .kartu[data-klip]');
  if (kursor) for (const a of kartu) {
    a.onpointermove = (e) => { siap(a); const r = $('.gambar', a).getBoundingClientRect(); tampil(a, Math.max(0, Math.min(a.dataset.n - 1, Math.floor(((e.clientX - r.left) / r.width) * a.dataset.n)))); };
    a.onpointerleave = () => { a.k = 0; if (a.strip) { a.classList.remove('main'); a.strip.classList.remove('siap'); } };
  } else if (!hemat && !tenang && kartu.length) {
    // yang main cuma satu kartu, yang paling dekat ke tengah layar
    const dekat = new Set(); let nanti = 0;
    const pilih = () => { nanti = 0; if ($('.panggung')) return; let b = null, j = innerHeight * 0.32; for (const a of dekat) { const r = $('.gambar', a).getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight * 0.45); if (d < j) { j = d; b = a; } } main(b); };
    const io = new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? dekat.add(e.target) : dekat.delete(e.target); });
    kartuKlip.forEach((a) => { if (!a.closest('.panggung')) io.observe(a); });
    addEventListener('scroll', () => { clearTimeout(nanti); nanti = setTimeout(pilih, 160); }, { passive: true });
  }

  // halaman film: cuplikan langsung jalan. Yang dari YouTube diputar tanpa suara, posternya baru hilang kalau videonya benar-benar jalan
  const layar = $('.layar');
  let latar = null;
  if (layar && !tenang && !hemat) {
    if (layar.dataset.klip) latar = cuplikan(layar, layar.dataset.klip);
    else if (layar.dataset.yt) {
      const id = layar.dataset.yt, f = latar = document.createElement('iframe');
      f.className = 'cuplikan'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = $('h1').textContent; f.allow = 'autoplay; encrypted-media';
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&rel=0&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
      const sapa = setInterval(() => f.contentWindow && f.contentWindow.postMessage('{"event":"listening","id":1}', 'https://www.youtube-nocookie.com'), 300);
      setTimeout(() => clearInterval(sapa), 12000);
      addEventListener('message', (e) => {
        if (e.origin !== 'https://www.youtube-nocookie.com' || e.source !== f.contentWindow) return;
        let d; try { d = JSON.parse(e.data); } catch { return; }
        const i = d.info; if (d.info === 1 || (i && i.playerState === 1)) { clearInterval(sapa); setTimeout(() => f.classList.add('siap'), 350); }
      });
      layar.append(f);
    }
    if (latar && latar.tagName === 'VIDEO') new IntersectionObserver(([e]) => { if (!latar || !latar.isConnected) return; if (e.isIntersecting) latar.play().catch(() => {}); else latar.pause(); }).observe(layar);
  }

  // film penuh: embed baru dimuat setelah tombol ditekan
  const putar = $('.putar[data-embed]');
  if (putar) putar.onclick = (e) => {
    if (e.metaKey || e.ctrlKey) return;
    if (putar.parentElement.classList.contains('tutup')) return e.preventDefault();
    e.preventDefault();
    const l = putar.parentElement, f = document.createElement('iframe');
    f.src = putar.dataset.embed; f.title = $('h1').textContent; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    if (putar.dataset.jenis === 'ig') { const r = Math.max(0.8, getComputedStyle(l).getPropertyValue('--r')); l.style.aspectRatio = 'auto'; // Instagram menampilkan video tegak dalam bingkai 4:5
      const u = () => { if (r < 1.2 && innerWidth > 860) l.style.width = Math.min(innerWidth * 0.52, (innerHeight * 0.8 - 54) * r) + 'px'; else l.style.width = ''; l.style.height = 54 + l.clientWidth / r + 'px'; }; u(); addEventListener('resize', u); }
    if (tenang) { if (latar) latar.remove(); l.append(f); putar.remove(); f.focus(); return; }
    l.classList.add('tutup');
    setTimeout(() => {
      if (latar) latar.remove(); l.append(f); putar.remove(); f.focus();
      const buka = () => l.classList.remove('tutup');
      f.addEventListener('load', buka); setTimeout(buka, 1100);
    }, 300);
  };

  // booking: kalender sendiri dan pratinjau pesan
  const form = $('#form-booking');
  if (form) {
    const lok = en ? 'en-GB' : 'id-ID', kal = $('.kalender', form), out = $('.gelembung');
    const kini = new Date(); kini.setHours(0, 0, 0, 0);
    let bln = new Date(kini.getFullYear(), kini.getMonth(), 1), pilih = null;
    // kotak fokus kamera yang pindah dari tanggal ke tanggal
    let bidik;
    const arah = (b, kunci) => {
      const baru = bidik.style.opacity !== '1', t = `translate(${b.offsetLeft - 3}px,${b.offsetTop - 3}px)`;
      bidik.style.width = b.offsetWidth + 6 + 'px'; bidik.style.height = b.offsetHeight + 6 + 'px';
      if (baru) { bidik.style.transition = 'none'; bidik.style.transform = t; void bidik.offsetWidth; bidik.style.transition = ''; }
      bidik.style.transform = t; bidik.style.opacity = '1';
      if (kunci && !tenang) bidik.animate([{ scale: 1.5 }, { scale: 0.94, offset: 0.6 }, { scale: 1 }], { duration: 340, easing: 'ease-out' });
    };
    kal.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-h]:not(:disabled)'); if (b && e.pointerType === 'mouse') arah(b); });
    kal.addEventListener('pointerleave', () => { const p = $('[aria-pressed=true]', kal); if (p) arah(p); else bidik.style.opacity = '0'; });
    addEventListener('resize', () => { const p = $('[aria-pressed=true]', kal); if (p) arah(p); else bidik.style.opacity = '0'; });
    const gambar = (fokus) => {
      const y = bln.getFullYear(), m = bln.getMonth(), geser = (new Date(y, m, 1).getDay() + 6) % 7, jml = new Date(y, m + 1, 0).getDate();
      const hari = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lok, { weekday: 'short' }));
      kal.innerHTML = `<div class="kal-atas"><button type="button" aria-label="${kal.dataset.sebelum}"${bln <= kini ? ' disabled' : ''}></button><span aria-live="polite">${bln.toLocaleDateString(lok, { month: 'long', year: 'numeric' })}</span><button type="button" aria-label="${kal.dataset.sesudah}"></button></div><div class="kal-hari">${hari.map((h) => `<span aria-hidden="true">${h}</span>`).join('')}${Array.from({ length: jml }, (_, i) => { const d = new Date(y, m, i + 1); return `<button type="button" data-h="${i + 1}" aria-label="${d.toLocaleDateString(lok, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}" aria-pressed="${!!pilih && +pilih === +d}"${d < kini ? ' disabled' : ''}${i ? '' : ` style="grid-column-start:${geser + 1}"`}>${i + 1}</button>`; }).join('')}</div>`;
      const [a, b] = $$('.kal-atas button', kal);
      a.onclick = () => { bln = new Date(y, m - 1, 1); gambar(0); }; b.onclick = () => { bln = new Date(y, m + 1, 1); gambar(1); };
      bidik = document.createElement('span'); bidik.className = 'bidik'; $('.kal-hari', kal).append(bidik);
      const p = $('[aria-pressed=true]', kal); if (p) arah(p);
      if ((fokus === 0 || fokus === 1) && !tenang) $('.kal-hari', kal).animate([{ transform: `translateX(${fokus ? 40 : -40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,.8,.2,1)' });
      if (fokus === 0 || fokus === 1) { const f = [a, b][fokus]; (f.disabled ? b : f).focus({ preventScroll: true }); }
    };
    const pesan = () => {
      const v = (n) => (form.elements[n].value || '').trim(), nama = v('nama'), lokasi = v('lokasi'), catatan = v('catatan');
      const jenis = v('jenis').charAt(0).toLowerCase() + v('jenis').slice(1), lain = form.elements.jenis[5].checked;
      const tgl = pilih && pilih.toLocaleDateString(lok, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      let s;
      if (en) s = `Hi Mellogang Visuals${nama ? `, I'm ${nama}` : ''}. ${tgl ? `Are you free on ${tgl}` : 'I would like to ask about photo and video'}${lain ? '' : ` for ${jenis}`}${lokasi ? ` at ${lokasi}` : ''}${tgl ? '?' : '. I do not have a date yet.'}`;
      else s = `Halo Mellogang Visuals${nama ? `, saya ${nama}` : ''}. ${tgl ? `${tgl} masih kosong` : 'Saya mau tanya foto dan video'}${lain ? '' : ` untuk ${jenis}`}${lokasi ? ` di ${lokasi}` : ''}${tgl ? '?' : '. Tanggalnya belum pasti.'}`;
      return catatan ? s + '\n\n' + catatan : s;
    };
    const wa = $('a.wa'); let disentuh = false;
    const segar = () => { const s = pesan(); out.textContent = s; form.elements.text.value = s; if (disentuh) wa.href = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(s)}`; };
    kal.addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (!b) return; pilih = new Date(bln.getFullYear(), bln.getMonth(), +b.dataset.h); form.elements.belum.checked = false; disentuh = true; $$('[data-h]', kal).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); arah(b, true); segar(); });
    form.elements.belum.onchange = (e) => { disentuh = true; if (e.target.checked) { pilih = null; gambar(); } segar(); };
    form.addEventListener('input', () => { disentuh = true; segar(); });
    form.onsubmit = (e) => { e.preventDefault(); open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(pesan())}`, '_blank', 'noopener'); };
    const pra = $('.pratinjau'), kiri = $('.book-kiri'), kecil = matchMedia('(max-width:1000px)');
    const taruh = () => { if (kecil.matches) form.insertBefore(pra, $('.besar', form)); else kiri.append(pra); };
    kecil.addEventListener('change', taruh); taruh();
    gambar(); segar();
  }
})();
