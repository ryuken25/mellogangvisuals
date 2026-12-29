// Tes situs publik: node --test site/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = dirname(fileURLToPath(import.meta.url)), F = join(SITE, '..', 'frontend');
execFileSync('node', [join(SITE, 'build.mjs')]);
const { FILM } = await import('./data/film.mjs');
const { T } = await import('./data/teks.mjs');
const daftar = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? daftar(join(d, e.name)) : [join(d, e.name)]));
const halaman = daftar(F).filter((f) => f.endsWith('.html')).map((f) => ({ f: f.slice(F.length), h: readFileSync(f, 'utf8') }));
const css = readFileSync(join(F, 'styles.css'), 'utf8'), js = readFileSync(join(F, 'script.js'), 'utf8');
const ada = (u) => { const p = join(F, decodeURIComponent(u.split(/[?#]/)[0])); return existsSync(p) && (statSync(p).isFile() || existsSync(join(p, 'index.html'))); };

test('setiap teks punya versi Indonesia dan Inggris', () => {
  for (const [k, v] of Object.entries(T)) assert.ok(v.length === 2 && v[0] && v[1], k);
});
test('halaman Indonesia dan Inggris berpasangan', () => {
  const n = halaman.filter((x) => x.f !== '/404.html').map((x) => x.f);
  for (const f of n.filter((x) => !x.startsWith('/en/'))) assert.ok(n.includes('/en' + f), f);
});
test('semua link dan aset internal ada', () => {
  for (const { f, h } of halaman) for (const [, u] of h.matchAll(/(?:href|src|data-klip|data-video|data-video-hp|data-strip|data-hp|data-url)="(\/[^"]*)"/g)) assert.ok(ada(u), `${f} ke ${u}`);
  for (const [, u] of css.matchAll(/url\((\/[^)]+)\)/g)) assert.ok(ada(u), u);
});
test('anchor menuju id yang ada', () => {
  for (const { f, h } of halaman) for (const [, p, id] of h.matchAll(/href="([^"#:]*)#([^"]+)"/g)) {
    const t = p ? readFileSync(join(F, p, 'index.html'), 'utf8') : h;
    assert.ok(t.includes(`id="${id}"`), `${f} ke ${p}#${id}`);
  }
});
test('tombol WhatsApp dan logo ada di setiap halaman', () => {
  for (const { f, h } of halaman) { assert.match(h, /class="wa" href="https:\/\/wa\.me\/6282236004917/, f); assert.match(h, /class="logo"/, f); }
});
test('satu h1, deskripsi, dan canonical per halaman', () => {
  for (const { f, h } of halaman) { assert.equal(h.match(/<h1/g).length, 1, f); assert.match(h, /name="description" content="[^"]+/, f); if (f !== '/404.html') assert.match(h, /rel="canonical"/, f); }
});
test('tidak ada tanda pisah panjang di copy', () => {
  for (const { f, h } of halaman) assert.ok(!/[\u2013\u2014]/.test(h), f);
});
test('kelas di markup punya aturan', () => {
  const k = new Set(halaman.flatMap(({ h }) => [...h.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(' '))));
  for (const c of k) assert.ok(new RegExp(`\\.${c}(?![\\w-])`).test(css + js) , c);
});
test('variabel css terdefinisi dan font sendiri', () => {
  const inline = halaman.map((x) => x.h).join('');
  for (const [, v] of css.matchAll(/var\((--[\w-]+)/g)) assert.ok(css.includes(v + ':') || inline.includes(v + ':') || js.includes(v + ':') || js.includes(`'${v}'`), v);
  assert.ok(!/@import|fonts\.g/.test(css + inline));
});
test('pengalihan alamat lama tidak menimpa halaman hidup', () => {
  const v = JSON.parse(readFileSync(join(F, 'vercel.json'), 'utf8'));
  const s = new Set();
  for (const r of v.redirects) { const a = r.source.replace('/(.*)', ''); assert.ok(!s.has(a), 'dobel ' + a); s.add(a); assert.ok(!ada(a), 'menimpa ' + a); assert.ok(ada(r.destination), r.destination); }
});
test('slug film unik dan punya sumber video', () => {
  assert.equal(new Set(FILM.map((f) => f.slug)).size, FILM.length);
  for (const f of FILM) assert.ok(f.yt || f.ig, f.slug);
});
