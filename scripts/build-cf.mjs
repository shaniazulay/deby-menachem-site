// Collects ONLY the public files into .cf-dist/ for Cloudflare Workers Assets.
// An explicit allow-list, so server code, secrets (.env*), docs and data can never be uploaded by mistake.
// Files are copied one by one (not fs.cpSync, which fails on this Windows path), and stale files are removed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cf-dist');
const PUBLIC = ['index.html', 'styles.css', 'main.js', 'animations.js', 'robots.txt', 'sitemap.xml', 'assets', 'booking', 'privacy'];

const wanted = new Set();
function copy(src, rel) {
  if (path.basename(src).startsWith('.')) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) { for (const name of fs.readdirSync(src)) copy(path.join(src, name), path.join(rel, name)); return; }
  const dest = path.join(out, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, fs.readFileSync(src));
  wanted.add(path.normalize(rel));
}
/** Removes anything in .cf-dist that is not in this build (never fatal: a leftover public file is harmless). */
function prune(dir, rel = '') {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name), r = path.join(rel, name);
    if (fs.statSync(full).isDirectory()) { prune(full, r); try { fs.rmdirSync(full); } catch { /* not empty */ } }
    else if (!wanted.has(path.normalize(r))) { try { fs.rmSync(full, { force: true }); } catch (e) { console.warn('could not remove stale', r, e.code || ''); } }
  }
}

fs.mkdirSync(out, { recursive: true });
for (const name of PUBLIC) if (fs.existsSync(path.join(root, name))) copy(path.join(root, name), name);
copy(path.join(root, 'cloudflare', '_headers'), '_headers');
prune(out);
console.log(`.cf-dist ready (${wanted.size} files)`);
