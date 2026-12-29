#!/usr/bin/env node
// Situs publik Mellogang Visuals. `node site/build.mjs` menulis HTML, sitemap, robots, dan vercel.json ke frontend/.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILM, JENIS, BARIS_BERANDA, BARIS_KARYA, ARSIP, PINDAH } from './data/film.mjs';
import { SITUS, T, LAYANAN, PILIHAN } from './data/teks.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'frontend');
const LOCKUP = readFileSync(join(ROOT, 'site/data/logo-lockup.txt'), 'utf8').trim();
const MARK = readFileSync(join(ROOT, 'site/data/logo-mark.txt'), 'utf8').trim();
const v = (f) => `/${f}?v=${createHash('sha1').update(readFileSync(join(OUT, f))).digest('hex').slice(0, 8)}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const dari = (dir) => { const f = FILM.find((x) => x.dir === dir); if (!f) throw new Error('film tidak ada ' + dir); return f; };

const IKON = {
  wa: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z',
};
const ikonWa = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${IKON.wa}"/></svg>`;

// kata ulang jangan terpotong di tanda hubungnya
const utuh = (s) => esc(s).replace(/ogoh-ogoh/gi, '<span class="utuh">$&</span>');
const klip = (d) => (existsSync(join(OUT, 'assets/film', d, 'klip.mp4')) ? ` data-klip="/assets/film/${d}/klip.mp4"` : '');

function situs(L) {
  const i = L === 'id' ? 0 : 1, awal = i ? '/en' : '';
  const t = (k) => { if (!T[k]) throw new Error('teks tidak ada ' + k); return T[k][i]; };
  const judul = (f) => (i ? f.en : f.judul), alt = (f) => (i ? f.altEn : f.alt), ket = (f) => (i ? f.ketEn : f.ket);
  const url = (f) => `${awal}/portfolio/${f.slug}/`;
  const wa = (s) => `https://wa.me/${SITUS.wa}?text=${encodeURIComponent(s)}`;

  const kartu = (dir, sendiri) => {
    const f = dari(dir), [w, h] = f.r, r = w / h;
    return `<a class="kartu${r < 1 ? ' tegak' : ''}${sendiri ? ' sendiri' : ''}" href="${url(f)}" style="--r:${r.toFixed(4)};--rf:${r < 1 ? r.toFixed(4) : r > 2 ? 1.44 : 1}"${f.n > 1 ? ` data-n="${f.n}" data-strip="/assets/film/${dir}/strip.webp" data-hp="/assets/film/${dir}/hp.webp"` : ''}${klip(dir)}>
<span class="gambar" style="view-transition-name:film-${dir}"><picture><source media="(max-width:700px)" srcset="/assets/film/${dir}/1-sm.webp"><img src="/assets/film/${dir}/1.webp" alt="${esc(alt(f))}" width="${w}" height="${h}" loading="lazy" decoding="async"></picture></span>
<span class="nama">${utuh(judul(f))}</span><span class="info">${JENIS[f.jenis][i]}, ${f.th}</span></a>`;
  };
  // di HP film tegak berjajar dua, yang ganjil sendirian ditemani judulnya di samping
  const ganjil = (rows) => { const g = rows.flat().filter((d) => dari(d).r[0] < dari(d).r[1]); return g.length % 2 ? g.at(-1) : ''; };
  const baris = (rows) => rows.map((b) => `<div class="baris${b.length === 1 ? ' satu' : ''}">${b.map((d) => kartu(d, d === ganjil(rows))).join('')}</div>`).join('\n');

  const layout = ({ jalur, judul: jd, ket: kt, isi, gambar = '/assets/brand/mellogang-share.jpg', kelas = '', noindex }) => {
    const lain = i ? jalur : '/en' + jalur;
    return `<!doctype html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(jd)}</title>
<meta name="description" content="${esc(kt)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITUS.asal}${awal}${jalur}">
<link rel="alternate" hreflang="id" href="${SITUS.asal}${jalur}">
<link rel="alternate" hreflang="en" href="${SITUS.asal}/en${jalur}">
<link rel="alternate" hreflang="x-default" href="${SITUS.asal}${jalur}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Mellogang Visuals">
<meta property="og:url" content="${SITUS.asal}${awal}${jalur}">
<meta property="og:title" content="${esc(jd)}">
<meta property="og:description" content="${esc(kt)}">
<meta property="og:image" content="${SITUS.asal}${gambar}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${kelas.includes('gelap') ? '#29292f' : '#00f5b8'}">
<link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v('styles.css')}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'Mellogang Visuals', url: SITUS.asal + '/', image: SITUS.asal + '/assets/brand/mellogang-share.jpg', logo: SITUS.asal + '/assets/brand/mellogang-lockup.svg', email: SITUS.email, telephone: '+' + SITUS.wa, address: { '@type': 'PostalAddress', addressLocality: 'Denpasar', addressRegion: 'Bali', addressCountry: 'ID' }, areaServed: 'Bali', sameAs: [SITUS.ig, SITUS.yt] })}</script>
</head>
<body class="${kelas}">
<a class="lewati" href="#isi">${t('lewati')}</a>
<header class="atas">
<a class="logo" href="${awal}/" aria-label="Mellogang Visuals"><svg viewBox="0 0 894 234" aria-hidden="true"><g fill="currentColor">${LOCKUP}</g></svg></a>
<nav class="menu" id="menu" aria-label="${t('nav.menu')}"><a href="${awal}/portfolio/">${t('nav.karya')}</a><a href="${awal}/#layanan">${t('nav.layanan')}</a><a href="${awal}/#cara">${t('nav.cara')}</a><a href="${awal}/#booking">${t('nav.booking')}</a><p class="menu-kaki"><a href="${SITUS.ig}" rel="noopener" target="_blank">Instagram</a><a href="${SITUS.yt}" rel="noopener" target="_blank">YouTube</a><a href="${wa(t('wa.sapa'))}" rel="noopener" target="_blank">${SITUS.waTampil}</a></p></nav>
<a class="bahasa" href="${noindex ? (i ? '/' : '/en/') : lain}" hreflang="${i ? 'id' : 'en'}" lang="${i ? 'id' : 'en'}">${i ? 'Indonesia' : 'English'}</a>
<button class="buka-menu" type="button" aria-expanded="false" aria-controls="menu" data-buka="${t('nav.menu')}" data-tutup="${t('nav.tutup')}">${t('nav.menu')}</button>
</header>
<main id="isi">
${isi}
</main>
<footer class="kaki">
<svg class="kaki-logo" viewBox="0 0 894 234" role="img" aria-label="Mellogang Visuals"><g fill="currentColor">${LOCKUP}</g></svg>
<ul><li><a href="${SITUS.ig}" rel="noopener" target="_blank">Instagram</a></li><li><a href="${SITUS.yt}" rel="noopener" target="_blank">YouTube</a></li><li><a href="${wa(t('wa.sapa'))}" rel="noopener" target="_blank">${SITUS.waTampil}</a></li><li><a href="mailto:${SITUS.email}">${SITUS.email}</a></li></ul>
<p>${t('kaki')}</p>
</footer>
<a class="wa" href="${wa(t('wa.sapa'))}" target="_blank" rel="noopener" aria-label="${t('wa.tombol')}">${ikonWa}<span>${t('wa.tombol')}</span></a>
<script src="${v('script.js')}" defer></script>
</body>
</html>
`;
  };

  // angka ketiga: bagian gambar yang harus terlihat (persen dari atas) saat lensanya pendek dan lebar
  const HERO = [['ngebejiang', 1, 70], ['putra-rasma', 4, 55], ['giri-nata', 1, 62], ['yamaha', 7, 33], ['ryan-muspita', 4, 45], ['miss-universe', 4, 42]];
  const beranda = `<section class="hero">
<div class="kamera">
<svg class="badan" viewBox="8 8 196.5 213.500" aria-hidden="true"><path class="rana" d="M28.500 8H75V21.500H28.500Z"/><defs><mask id="tarik" maskUnits="userSpaceOnUse" x="0" y="0" width="220" height="230"><path class="goresan" pathLength="1" d="M194 112V36H18.500V211H132"/></mask><mask id="tarik-m" maskUnits="userSpaceOnUse" x="100" y="110" width="120" height="120"><path class="goresan m" pathLength="1" d="M108 108L161 186 208 112M194 120V226"/></mask></defs><path mask="url(#tarik)" d="M8 26H204.500V108H184V46.500H29.500V200.500H115L127 221.500H8Z"/><path mask="url(#tarik-m)" d="M115 126H139L161 161 183 126H204.500V221.500H184V168L161 200.500Z"/></svg>
<h1>${t('hero.judul')}</h1>
</div>
<div class="lensa" data-video="/assets/film/sorotan/besar.mp4" data-video-hp="/assets/film/sorotan/hp.mp4">${HERO.map(([d, n, y], x) => `<img style="object-position:50% ${y}%" src="/assets/film/${d}/${n}.webp" alt="" ${x ? 'data-tunda loading="lazy"' : 'class="tampil" fetchpriority="high"'} decoding="async" data-judul="${esc(judul(dari(d)))}" data-url="${url(dari(d))}">`).join('')}</div>
<p class="sedang"><a href="${url(dari(HERO[0][0]))}">${esc(judul(dari(HERO[0][0])))}</a><button type="button" class="jeda" aria-pressed="false" aria-label="${t('hero.jeda')}" data-lanjut="${t('hero.lanjut')}" data-jeda="${t('hero.jeda')}"><i></i></button></p>
<div class="hero-kaki"><p>${t('hero.teks')}</p><p class="hero-aksi"><a class="tombol" href="#booking">${t('nav.booking')}</a><a class="taut" href="#karya">${t('hero.karya')}</a></p></div>
</section>

<section class="karya" id="karya">
<div class="kepala"><h2>${t('karya.judul')}</h2><p class="petunjuk-kursor">${t('karya.teks')}</p><p class="petunjuk-hp">${t('karya.teksHp')} <a href="${awal}/portfolio/">${t('karya.semua')}</a></p></div>
<div class="mosaik">
${baris(BARIS_BERANDA)}
</div>
<p class="semua"><a class="tombol mint" href="${awal}/portfolio/">${t('karya.semua')}</a></p>
</section>

<section class="layanan" id="layanan">
<h2>${t('layanan.judul')}</h2>
<ul>
${LAYANAN.map(([nm, kt, d, g]) => `<li><a href="${url(dari(d))}"><h3>${nm[i]}</h3><p>${utuh(kt[i])} <span class="tonton">${t('layanan.tonton')} ${utuh(judul(dari(d)))}</span></p><img src="/assets/film/${d}/${g ?? '1-sm'}.webp" alt="" loading="lazy" decoding="async"></a></li>`).join('\n')}
</ul>
<p class="lain">${t('layanan.lain')}</p>
</section>

<section class="cara" id="cara">
<div class="cara-atas"><h2>${t('cara.judul')}</h2><div><p>${t('cara.awal')}</p><p>${t('cara.tim')}</p></div></div>
<ol class="garis">${[['a', 0], ['b', 14.3], ['c', 57.1], ['d', 100]].map(([k, x]) => `<li${"ab".includes(k) ? "" : ` class="t-${k}"`} style="--x:${x}"><strong>${t('cara.' + k)}</strong><span>${t('cara.' + k + 'T')}</span></li>`).join('')}</ol>
</section>

<section class="booking" id="booking">
<div class="book-kiri"><h2>${t('book.judul')}</h2><p>${t('book.teks')}</p>
<div class="pratinjau"><p class="pra-label" id="pra">${t('book.pesan')}</p><output class="gelembung" aria-labelledby="pra" form="form-booking"></output></div></div>
<form id="form-booking" action="https://wa.me/${SITUS.wa}" method="get" target="_blank" data-wa="${SITUS.wa}">
<input type="hidden" name="text" value="${esc(t('wa.sapa'))}">
<fieldset class="jenis"><legend>${t('book.jenis')}</legend><div>${PILIHAN.map((p, x) => `<label><input type="radio" name="jenis" value="${p[i]}"${x === 1 ? ' checked' : ''}><span>${p[i]}</span></label>`).join('')}</div></fieldset>
<fieldset class="tanggal"><legend>${t('book.tanggal')}</legend><label class="belum"><input type="checkbox" name="belum"><span>${t('book.belum')}</span></label><div class="lipat"><div class="kalender" data-sebelum="${t('book.sebelum')}" data-sesudah="${t('book.sesudah')}"></div></div></fieldset>
<label class="isian"><span>${t('book.lokasi')}</span><input name="lokasi" autocomplete="off" maxlength="120" placeholder="${t('book.lokasiP')}"></label>
<label class="isian"><span>${t('book.nama')}</span><input name="nama" autocomplete="name" maxlength="80"></label>
<label class="isian lebar"><span>${t('book.catatan')}</span><textarea name="catatan" rows="3" maxlength="600"></textarea></label>
<button class="tombol besar" type="submit">${ikonWa}${t('book.kirim')}</button>
</form>
</section>`;

  const hal = [['/', layout({ jalur: '/', judul: t('meta.judul'), ket: t('meta.ket'), isi: beranda, kelas: 'beranda' })]];

  hal.push(['/portfolio/', layout({ jalur: '/portfolio/', judul: `${t('porto.judul')}, Mellogang Visuals`, ket: t('porto.ket'), kelas: 'gelap', isi: `<section class="karya porto">
<h1>${t('porto.judul')}</h1>
<p class="lompat">${Object.keys(BARIS_KARYA).map((k) => `<a href="#${k}">${JENIS[k][i]}</a>`).join('')}</p>
${Object.entries(BARIS_KARYA).map(([k, b]) => `<div class="kelompok" id="${k}"><h2>${JENIS[k][i]}</h2><div class="mosaik">${baris(b)}</div></div>`).join('\n')}
<div class="kelompok arsip"><h2>${t('porto.arsip')}</h2><ul>${ARSIP.map((a) => `<li><a href="https://www.youtube.com/watch?v=${a[1]}" target="_blank" rel="noopener">${esc(i ? a[3] : a[2])}</a><span>${a[4]}</span></li>`).join('')}</ul></div>
</section>` })]);

  FILM.forEach((f, x) => {
    const nx = FILM[(x + 1) % FILM.length], [w, h] = f.r, r = w / h;
    const sumber = f.yt ? `https://www.youtube-nocookie.com/embed/${f.yt}?autoplay=1&rel=0` : `https://www.instagram.com/reel/${f.ig}/embed/`;
    const igUrl = `https://www.instagram.com/reel/${f.ig}/`;
    const main = f.luar
      ? `<a class="putar" href="${igUrl}" target="_blank" rel="noopener"><i></i>${t('film.ig')}</a>`
      : `<a class="putar" href="${f.yt ? 'https://www.youtube.com/watch?v=' + f.yt : igUrl}" target="_blank" rel="noopener" data-embed="${esc(sumber)}" data-jenis="${f.yt ? 'yt' : 'ig'}"><i></i>${t(f.yt ? 'film.putar' : 'film.putarIg')}</a>`;
    hal.push([`/portfolio/${f.slug}/`, layout({ jalur: `/portfolio/${f.slug}/`, judul: `${judul(f)}, Mellogang Visuals`, ket: ket(f), gambar: `/assets/film/${f.dir}/og.jpg`, kelas: 'gelap', isi: `<article class="film${r < 1.2 ? ' berdiri' : ''}">
<h1>${utuh(judul(f))}</h1>
<div class="layar${r < 1 ? ' tegak' : ''}" style="--r:${r.toFixed(4)};view-transition-name:film-${f.dir}"${klip(f.dir)}${f.yt ? ` data-yt="${f.yt}"` : ''}><img src="/assets/film/${f.dir}/1.webp" alt="${esc(alt(f))}" width="${w}" height="${h}" fetchpriority="high">${main}</div>
<div class="film-ket"><p>${esc(ket(f))}</p><p class="film-info">${JENIS[f.jenis][i]}, ${f.th}${f.ig && !f.luar ? `<br><a href="${igUrl}" target="_blank" rel="noopener">${t('film.igLihat')}</a>` : ''}</p></div>
${f.n > 1 ? `<h2>${t('film.adegan')}</h2><div class="adegan${r < 1 ? ' tegak' : ''}">${Array.from({ length: f.n - 1 }, (_, n) => `<img src="/assets/film/${f.dir}/${n + 2}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`).join('')}</div>` : ''}
<div class="film-kaki"><a class="ajak" href="${awal}/#booking"><span>${t('film.ajak')}</span><b class="tombol mint">${t('nav.booking')}</b></a><a class="lanjut" href="${url(nx)}"><span>${t('film.lanjut')}</span><b>${esc(judul(nx))}</b><img src="/assets/film/${nx.dir}/1-sm.webp" alt="" loading="lazy"></a></div>
</article>` })]);
  });
  const h404 = layout({ jalur: '/', judul: `${t('404.judul')}, Mellogang Visuals`, ket: t('404.teks'), noindex: true, kelas: 'beranda', isi: `<section class="hilang"><svg viewBox="0 0 304 230" aria-hidden="true"><path fill="currentColor" d="${MARK}"/></svg><div><h1>${t('404.judul')}</h1><p>${t('404.teks')}</p><a class="tombol" href="${awal}/portfolio/">${t('nav.karya')}</a></div></section>` });
  return { hal: hal.map(([p, h]) => [awal + p, h]), h404 };
}

const id = situs('id'), en = situs('en');
for (const d of ['about', 'book', 'en', 'portfolio']) rmSync(join(OUT, d), { recursive: true, force: true });
for (const [p, h] of [...id.hal, ...en.hal]) { const d = join(OUT, p); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'index.html'), h); }
writeFileSync(join(OUT, '404.html'), id.h404);

writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${id.hal.map(([p]) => ['', '/en'].map((a) => `<url><loc>${SITUS.asal}${a}${p}</loc><xhtml:link rel="alternate" hreflang="id" href="${SITUS.asal}${p}"/><xhtml:link rel="alternate" hreflang="en" href="${SITUS.asal}/en${p}"/></url>`).join('\n')).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITUS.asal}/sitemap.xml\n`);

const alih = [];
const tambah = (s, d) => { for (const a of ['', '/en']) alih.push({ source: `${a}${s}/(.*)`, destination: a + d, permanent: true }); };
tambah('/packages', '/#layanan'); tambah('/workflow', '/#cara'); tambah('/about', '/#cara'); tambah('/contact', '/#booking'); tambah('/book', '/#booking');
for (const f of FILM) for (const s of f.lama ?? []) tambah(`/portfolio/${s}`, `/portfolio/${f.slug}/`);
for (const [s, k] of Object.entries(PINDAH)) tambah(`/portfolio/${s}`, `/portfolio/${k}/`);
for (const a of ARSIP) tambah(`/portfolio/${a[0]}`, '/portfolio/');
writeFileSync(join(OUT, 'vercel.json'), JSON.stringify({
  cleanUrls: true, trailingSlash: true, redirects: alih,
  headers: [
    { source: '/(.*)', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] },
    { source: '/assets/fonts/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    { source: '/assets/(film|brand)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
  ],
}, null, 2) + '\n');
console.log(`${id.hal.length + en.hal.length} halaman, ${alih.length} pengalihan`);
