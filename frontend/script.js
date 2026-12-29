(() => {
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches, en = document.documentElement.lang === 'en';
  document.documentElement.classList.add('js');

  // menu HP
  const tm = $('.buka-menu'), menu = $('#menu');
  const tutup = () => { menu.classList.remove('buka'); tm.setAttribute('aria-expanded', 'false'); };
  tm.onclick = () => tm.setAttribute('aria-expanded', String(menu.classList.toggle('buka')));
  menu.onclick = tutup;
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('buka')) { tutup(); tm.focus(); } });

  // hero: gambar ganti dengan potongan keras seperti di editan, tombol rana kamera ikut turun
  const lensa = $('.lensa');
  if (lensa) {
    const im = $$('img', lensa), jd = $('.sedang a'), jeda = $('.jeda'), kamera = $('.kamera');
    let k = 0, henti = tenang, lihat = true;
    const tombol = () => { jeda.setAttribute('aria-pressed', String(henti)); jeda.setAttribute('aria-label', henti ? jeda.dataset.lanjut : jeda.dataset.jeda); };
    tombol();
    const ganti = async () => {
      const n = (k + 1) % im.length;
      im[n].loading = 'eager';
      try { await im[n].decode(); } catch { return; }
      if (henti) return;
      kamera.classList.add('jepret'); setTimeout(() => kamera.classList.remove('jepret'), 130);
      im[k].classList.remove('tampil'); im[n].classList.add('tampil'); k = n;
      jd.textContent = im[k].dataset.judul; jd.href = im[k].dataset.url;
    };
    new IntersectionObserver(([e]) => { lihat = e.isIntersecting; }).observe(lensa);
    setInterval(() => { if (!henti && lihat && !document.hidden) ganti(); }, 3200);
    jeda.onclick = () => { henti = !henti; tombol(); if (!henti) ganti(); };
  }

  // karya: kursor (atau scroll di HP) menggeser adegan dari teasernya
  const kursor = matchMedia('(hover:hover)').matches, hemat = navigator.connection && navigator.connection.saveData;
  const siap = (a) => {
    if (a.strip) return;
    const n = +a.dataset.n, g = $('.gambar', a);
    a.strip = document.createElement('span'); a.strip.className = 'strip'; a.strip.style.backgroundSize = `100% ${n * 100}%`;
    const t = document.createElement('span'); t.className = 'tik'; t.innerHTML = '<i></i>'.repeat(n); a.tik = [...t.children];
    g.append(a.strip, t);
    const p = new Image(); p.src = a.dataset.strip;
    p.decode().then(() => { a.strip.style.backgroundImage = `url(${a.dataset.strip})`; a.ada = true; if (a.k) tampil(a, a.k); }).catch(() => {});
  };
  const tampil = (a, k) => {
    a.k = k; if (!a.ada) return;
    a.classList.add('main'); a.strip.classList.add('siap');
    a.strip.style.backgroundPositionY = (k / (a.dataset.n - 1)) * 100 + '%';
    a.tik.forEach((i, x) => i.classList.toggle('di', x === k));
  };
  const kartu = $$('.kartu[data-n]');
  if (kursor) for (const a of kartu) {
    a.onpointermove = (e) => { siap(a); const r = $('.gambar', a).getBoundingClientRect(); tampil(a, Math.max(0, Math.min(a.dataset.n - 1, Math.floor(((e.clientX - r.left) / r.width) * a.dataset.n)))); };
    a.onpointerleave = () => { a.k = 0; if (a.strip) { a.classList.remove('main'); a.strip.classList.remove('siap'); } };
  } else if (!hemat && !tenang && kartu.length) {
    const aktif = new Set();
    const hitung = () => { nanti = 0; for (const a of aktif) { const r = $('.gambar', a).getBoundingClientRect(), p = (innerHeight * 0.92 - r.top - r.height / 2) / (innerHeight * 0.8); tampil(a, Math.max(0, Math.min(a.dataset.n - 1, Math.floor(p * a.dataset.n)))); } };
    let nanti = 0;
    const io = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) { siap(e.target); aktif.add(e.target); } else aktif.delete(e.target); } }, { rootMargin: '30% 0px' });
    kartu.forEach((a) => io.observe(a));
    addEventListener('scroll', () => { nanti = nanti || requestAnimationFrame(hitung); }, { passive: true });
  }

  // film: embed baru dimuat setelah tombol ditekan
  const putar = $('.putar[data-embed]');
  if (putar) putar.onclick = (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const l = putar.parentElement, f = document.createElement('iframe');
    f.src = putar.dataset.embed; f.title = $('h1').textContent; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    if (putar.dataset.jenis === 'ig') { const r = Math.max(0.8, getComputedStyle(l).getPropertyValue('--r')); l.style.aspectRatio = 'auto'; // Instagram menampilkan video tegak dalam bingkai 4:5
      const u = () => { if (r < 1.2 && innerWidth > 860) l.style.width = Math.min(innerWidth * 0.52, (innerHeight * 0.8 - 54) * r) + 'px'; else l.style.width = ''; l.style.height = 54 + l.clientWidth / r + 'px'; }; u(); addEventListener('resize', u); }
    l.append(f); putar.remove(); f.focus();
  };

  // booking: kalender sendiri dan pratinjau pesan
  const form = $('#form-booking');
  if (form) {
    const lok = en ? 'en-GB' : 'id-ID', kal = $('.kalender', form), out = $('.gelembung');
    const kini = new Date(); kini.setHours(0, 0, 0, 0);
    let bln = new Date(kini.getFullYear(), kini.getMonth(), 1), pilih = null;
    const gambar = (fokus) => {
      const y = bln.getFullYear(), m = bln.getMonth(), geser = (new Date(y, m, 1).getDay() + 6) % 7, jml = new Date(y, m + 1, 0).getDate();
      const hari = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lok, { weekday: 'short' }));
      kal.innerHTML = `<div class="kal-atas"><button type="button" aria-label="${kal.dataset.sebelum}"${bln <= kini ? ' disabled' : ''}></button><span aria-live="polite">${bln.toLocaleDateString(lok, { month: 'long', year: 'numeric' })}</span><button type="button" aria-label="${kal.dataset.sesudah}"></button></div><div class="kal-hari">${hari.map((h) => `<span aria-hidden="true">${h}</span>`).join('')}${Array.from({ length: jml }, (_, i) => { const d = new Date(y, m, i + 1); return `<button type="button" data-h="${i + 1}" aria-label="${d.toLocaleDateString(lok, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}" aria-pressed="${!!pilih && +pilih === +d}"${d < kini ? ' disabled' : ''}${i ? '' : ` style="grid-column-start:${geser + 1}"`}>${i + 1}</button>`; }).join('')}</div>`;
      const [a, b] = $$('.kal-atas button', kal);
      a.onclick = () => { bln = new Date(y, m - 1, 1); gambar(0); }; b.onclick = () => { bln = new Date(y, m + 1, 1); gambar(1); };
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
    const segar = () => { const s = pesan(); out.textContent = s; form.elements.text.value = s; };
    kal.addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (!b) return; pilih = new Date(bln.getFullYear(), bln.getMonth(), +b.dataset.h); form.elements.belum.checked = false; $$('[data-h]', kal).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); segar(); });
    form.elements.belum.onchange = (e) => { if (e.target.checked) { pilih = null; gambar(); } segar(); };
    form.addEventListener('input', segar);
    form.onsubmit = (e) => { e.preventDefault(); open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(pesan())}`, '_blank', 'noopener'); };
    gambar(); segar();
  }
})();
