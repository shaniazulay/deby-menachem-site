// Collects ONLY the public files into .cf-dist/ for Cloudflare Workers Assets.
// An explicit allow-list, so server code, secrets (.env*), docs and data can never be uploaded by mistake.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cf-dist');
const PUBLIC = ['index.html', 'styles.css', 'main.js', 'animations.js', 'robots.txt', 'sitemap.xml', 'assets', 'booking', 'privacy'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let n = 0;
for (const name of PUBLIC) {
  const src = path.join(root, name);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(out, name), { recursive: true, filter: (f) => !path.basename(f).startsWith('.') });
  n++;
}
fs.copyFileSync(path.join(root, 'cloudflare', '_headers'), path.join(out, '_headers'));
console.log(`.cf-dist ready (${n} entries)`);
