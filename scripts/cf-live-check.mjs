// Read-mostly checks against a deployed copy: node scripts/cf-live-check.mjs https://<worker>.workers.dev
// Makes ONE test booking and cancels it again. Never needs the admin password.
const B = (process.argv[2] || '').replace(/\/$/, '');
if (!B) { console.error('usage: node scripts/cf-live-check.mjs <site url>'); process.exit(1); }
const _ = 0, H = { 'Content-Type': 'application/json', Origin: B };
const post = async (p, b, h = H) => { const r = await fetch(B + p, { method: 'POST', headers: h, body: JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const get = async (p) => { const r = await fetch(B + p, { redirect: 'manual' }); return { s: r.status, h: r.headers, j: await r.clone().json().catch(() => null) }; };
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
let r = await get('/');
ok('home page', r.s === 200 && /text\/html/.test(r.h.get('content-type')));
ok('security headers', r.h.get('x-frame-options') === 'DENY' && r.h.get('x-content-type-options') === 'nosniff' && /max-age=63072000/.test(r.h.get('strict-transport-security') || ''), 'referrer=' + r.h.get('referrer-policy'));
ok('trial address is noindex', /noindex/.test(r.h.get('x-robots-tag') || ''), r.h.get('x-robots-tag'));
r = await get('/booking/tor/'); ok('personal page: no-referrer', r.s === 200, 'referrer=' + r.h.get('referrer-policy'));
r = await get('/booking'); ok('/booking redirects', [301, 307, 308].includes(r.s), r.s + ' -> ' + r.h.get('location'));
for (const p of ['/lib/booking/store.js', '/api/book.js', '/.dev.vars', '/.env.local', '/wrangler.toml', '/package.json', '/CLAUDE.md', '/cloudflare/schema.sql', '/_headers', '/docs/booking/cloudflare.md', '/marketing/videos/src/promo4.mjs']) { r = await get(p); ok('private 404 ' + p, r.s === 404, String(r.s)); }
r = await get('/api/services'); ok('services from D1 worker', r.j?.ok && r.j.services.length === 4, 'today=' + r.j?.today);
const [S1, S2] = r.j.services.map((s) => s.id);
const today = r.j.today, d = new Date(today + 'T12:00:00Z'); let day, slots;
for (let i = 2; i < 12 && !slots?.length; i++) { const x = new Date(d.getTime() + i * 86400000).toISOString().slice(0, 10); const a = await get(`/api/availability?service=${S1}&from=${x}&to=${x}`); day = x; slots = a.j?.days?.[x]; }
ok('availability', slots?.length > 0, day + ' ' + slots);
const startMin = slots[slots.length - 1];
r = await post('/api/book', { service: S1, date: day, startMin, name: 'בדיקת מערכת', phone: '050-0000000' }, { ...H, Origin: 'https://evil.example' });
ok('foreign origin refused', r.s === 403);
r = await post('/api/book', { service: S1, date: day, startMin, name: 'בדיקת מערכת', phone: '050-0000001' });
ok('book', r.j.ok, JSON.stringify(r.j).slice(0, 70)); const link = r.j.link || '', token = link.split('id=')[1];
ok('link points to this site', link.startsWith(B + '/booking/tor/?id='));
r = await post('/api/book', { service: S2, date: day, startMin, name: 'בדיקה שנייה', phone: '050-0000002' });
ok('same slot refused', r.s === 409 && r.j.error === 'taken');
r = await get(`/api/availability?service=${S1}&from=${day}&to=${day}`); ok('slot left availability', !r.j.days[day].includes(startMin));
r = await get('/api/appointment?id=' + token); ok('customer sees appointment', r.j?.appointment?.startMin === startMin);
r = await get('/api/admin?action=appointments'); ok('admin needs login', r.s === 401);
r = await get('/api/admin?action=me'); ok('admin password is configured', r.j?.configured === true && r.j.admin === false);
r = await get('/api/cron'); ok('cron endpoint closed', r.s === 401);
r = await post('/api/appointment', { id: token, action: 'cancel' }); ok('customer cancels (cleanup)', r.j.ok, JSON.stringify(r.j).slice(0, 80));
r = await get(`/api/availability?service=${S1}&from=${day}&to=${day}`); ok('slot free again', r.j.days[day].includes(startMin));
