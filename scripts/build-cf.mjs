// Collects ONLY the public files into .cf-dist/ for Cloudflare Workers Assets.
// An explicit allow-list, so server code, secrets (.env*), docs and data can never be uploaded by mistake.
// Files are written one by one (not fs.cpSync, which fails on this Windows path), and stale files are removed.
//
// Brand: with no brand this builds Debi's site as it is. With a brand (env BRAND, or `BRAND = "name"` under [vars]
// in wrangler.toml) it builds another business from brands/<name>/: brand.json + public/ (its own home page and
// artwork). Debi's home page, photos and logo are then NOT copied, and the build fails if her details are found.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cf-dist');
const toml = fs.readFileSync(path.join(root, 'wrangler.toml'), 'utf8');
const brandName = (process.env.BRAND ?? (toml.match(/^\s*BRAND\s*=\s*"([a-z0-9-]*)"/m) || [])[1] ?? '').trim();
const brandDir = brandName ? path.join(root, 'brands', brandName) : null;
const brand = brandDir ? JSON.parse(fs.readFileSync(path.join(brandDir, 'brand.json'), 'utf8')) : null;

const TEXT = /\.(html|js|css|svg|txt|xml|json)$/i;
const wanted = new Set();
function put(rel, data) {
  const dest = path.join(out, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data);
  wanted.add(path.normalize(rel));
}
function copy(src, rel, transform) {
  if (path.basename(src).startsWith('.')) return;
  if (fs.statSync(src).isDirectory()) { for (const name of fs.readdirSync(src)) copy(path.join(src, name), path.join(rel, name), transform); return; }
  const buf = fs.readFileSync(src);
  put(rel, transform && TEXT.test(src) ? transform(buf.toString('utf8'), rel.replace(/\\/g, '/')) : buf);
}
/** Removes anything in .cf-dist that is not in this build, then makes sure nothing else is left
 *  (fs.rmSync fails silently on this Windows path, so unlinkSync; a leftover could be another business's file). */
function prune(dir, rel = '') {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name), r = path.join(rel, name);
    if (fs.statSync(full).isDirectory()) { prune(full, r); try { fs.rmdirSync(full); } catch { /* not empty */ } }
    else if (!wanted.has(path.normalize(r))) { try { fs.unlinkSync(full); } catch { /* checked below */ } }
  }
}
function leftovers(dir, rel = '') {
  return fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name), r = path.join(rel, name);
    return fs.statSync(full).isDirectory() ? leftovers(full, r) : wanted.has(path.normalize(r)) ? [] : [r];
  });
}

/* ---------- another business ---------- */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function recolor(t) {
  for (const [from, to] of Object.entries(brand.palette || {})) {
    t = t.replace(new RegExp(from, 'gi'), to);
    t = t.replace(new RegExp(rgb(from).join('\\s*,\\s*'), 'g'), rgb(to).join(', '));
  }
  return t;
}
const jsBrand = (t) => {
  const re = /\/\* brand:start[\s\S]*?\/\* brand:end \*\//;
  if (!re.test(t)) throw new Error('brand block not found in a script');
  return t.replace(re, () => `var BR = ${JSON.stringify(brand.client)};`).replace(/^\/\*[\s\S]*?\*\/\s*/, '');
};
function htmlBrand(t) {
  const h = brand.html, c = brand.client;
  return t
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${h.description}">`)
    .replace(/\s*<link rel="apple-touch-icon"[^>]*>/g, '')
    .replace(/assets\/img\/logo\.webp/g, `assets/${c.logo}`)
    .replace(/alt="דבי מנחם[^"]*"/g, `alt="${h.logoAlt}"`)
    .replace(/רגע של שקט,<br>במועד שנוח לך\./g, h.asideTitle)
    .replace(/972584502900/g, c.wa).replace(/058-450-2900/g, h.phoneDisplay)
    .replace(/דבורה \(דבי\) מנחם|דבורה מנחם|דבי מנחם/g, h.name).replace(/מגדל העמק/g, h.city);
}
/** A business may have its own look for the admin screens: brand.json → "admin": { "fonts": "<Google Fonts css2 address>", "css": "theme.css?v=1" }
 *  (the css file sits in brands/<name>/public/booking/admin/). Without it the admin looks the same as for everyone. */
function adminLook(t, rel) {
  const a = brand.admin;
  if (!a || !/admin[\\/]index\.html$/.test(rel)) return t;
  if (a.fonts) t = t.replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, `<link href="${a.fonts}" rel="stylesheet">`);
  if (a.themeColor) t = t.replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${a.themeColor}">`);
  if (a.css) t = t.replace(/(<link rel="stylesheet" href="\.\.\/booking\.css[^"]*">)/, `$1\n  <link rel="stylesheet" href="${a.css}">`);
  return t;
}
function bookingFile(t, rel) {
  if (rel.endsWith('.js')) return jsBrand(t);
  if (rel.endsWith('.css')) return recolor(t.replace(/^\/\*[\s\S]*?\*\/\s*/, ''));
  if (rel.endsWith('.html')) return adminLook(htmlBrand(t), rel);
  return t;
}

fs.mkdirSync(out, { recursive: true });
if (!brand) {
  for (const name of ['index.html', 'styles.css', 'main.js', 'animations.js', 'robots.txt', 'sitemap.xml', 'assets', 'booking', 'privacy']) {
    if (fs.existsSync(path.join(root, name))) copy(path.join(root, name), name);
  }
} else {
  copy(path.join(root, 'booking'), 'booking', bookingFile);
  for (const name of brand.assets || []) copy(path.join(root, 'assets', name), path.join('assets', name), recolor);
  copy(path.join(brandDir, 'public'), '');
  // Nothing of Debi's may reach another business's site.
  const LEAK = /דבי|דבורה|מנחם|מגדל העמק|בוסקילה|584502900|058-450|DEBI|deby|רפלקסולוג/;
  const bad = [...wanted].filter((r) => TEXT.test(r) && LEAK.test(fs.readFileSync(path.join(out, r), 'utf8')));
  if (bad.length) { console.error('Build stopped: details of another business were found in', bad.join(', ')); process.exit(1); }
}
copy(path.join(root, 'cloudflare', '_headers'), '_headers');
prune(out);
const extra = leftovers(out);
if (extra.length) { console.error('Build stopped: old files could not be removed from .cf-dist:', extra.join(', ')); process.exit(1); }
// What the Worker itself says (names in messages, default treatments). Empty = Debi.
fs.writeFileSync(path.join(root, 'cloudflare', 'brand.generated.json'), JSON.stringify(brand ? brand.server : {}));
console.log(`.cf-dist ready (${wanted.size} files, brand: ${brandName || 'default'})`);
