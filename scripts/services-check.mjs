// Checks the treatments editor API (add, edit, picture, order, delete) against a LOCAL server only.
// usage: node scripts/services-check.mjs http://127.0.0.1:3000 .env.local   (the password is read from the file, never printed)
import fs from 'node:fs';
const B = process.argv[2] || 'http://127.0.0.1:3000';
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(B)) { console.error('local servers only'); process.exit(1); }
const pw = (fs.readFileSync(process.argv[3] || '.env.local', 'utf8').match(/^ADMIN_PASSWORD\s*=\s*"?([^"\r\n]+)/m) || [])[1];
let cookie = '';
const post = async (body) => { const r = await fetch(B + '/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) }); const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; return { s: r.status, j: await r.json().catch(() => ({})) }; };
const get = async (p) => { const r = await fetch(B + p, { headers: cookie ? { Cookie: cookie } : {} }); return (await r.json()); };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + String(x).slice(0, 90) : '')); };
const ids = async () => (await get('/api/admin?action=settings')).services.sort((a, b) => a.sort - b.sort).map((s) => s.id);
const pub = async () => (await get('/api/services')).services;

let r = await post({ action: 'login', password: pw }); ok('login', r.j.ok);
const before = await ids(), pubBefore = (await pub()).map((s) => s.id);
r = await post({ action: 'service', service: { name: 'טיפול בדיקה', active: false } }); ok('add treatment', r.j.ok && r.j.created, r.j.service?.id);
const id = r.j.service.id;
ok('new one is last and switched off', (await ids()).at(-1) === id && r.j.service.active === false);
ok('hidden from customers while off', !(await pub()).some((s) => s.id === id));
r = await post({ action: 'service', service: { id, blurb: 'תיאור קצר לבדיקה' } }); ok('partial save keeps the rest', r.j.service.blurb === 'תיאור קצר לבדיקה' && r.j.service.name === 'טיפול בדיקה' && r.j.service.active === false);
r = await post({ action: 'service', service: { id, name: '  ' } }); ok('empty name keeps the old name', r.j.service?.name === 'טיפול בדיקה');
const img = 'data:image/webp;base64,' + 'A'.repeat(4000);
r = await post({ action: 'service', service: { id, image: img, price: 123, durationMin: 45, active: true } }); ok('picture, price, length, on', r.j.ok && r.j.service.image === img && r.j.service.price === 123 && r.j.service.durationMin === 45);
const p = (await pub()).find((s) => s.id === id); ok('customers see it with picture and description', p?.image === img && p.blurb === 'תיאור קצר לבדיקה');
r = await post({ action: 'service', service: { id, image: 'data:image/svg+xml;base64,PHN2Zz4=' } }); ok('svg upload refused', r.s === 400 && r.j.error === 'image');
r = await post({ action: 'service', service: { id, image: 'javascript:alert(1)' } }); ok('bad picture value refused', r.s === 400);
r = await post({ action: 'service', service: { id, image: 'data:image/png;base64,' + 'A'.repeat(170000) } }); ok('oversized picture refused', r.s === 400 || r.j.ok === false, r.s);
const order = [id, ...before]; r = await post({ action: 'serviceOrder', ids: order }); ok('reorder', r.j.ok && (await ids()).join() === order.join());
ok('customers see the new order', (await pub())[0].id === id);
r = await post({ action: 'serviceOrder', ids: before }); ok('partial order list refused', r.s === 400);
const day = (await get('/api/services')).today; let d2, av = [];
for (let i = 2; i < 12 && !av.length; i++) { d2 = new Date(new Date(day + 'T12:00:00Z').getTime() + i * 86400000).toISOString().slice(0, 10); av = (await get(`/api/availability?service=${id}&from=${d2}&to=${d2}`)).days?.[d2] || []; }
if (av.length) {
  r = await post({ action: 'create', serviceId: id, date: d2, startMin: av[0], name: 'בדיקת מחיקה', phone: '052-9999999' }); ok('book the test treatment', r.j.ok, JSON.stringify(r.j).slice(0, 60));
  const apptId = r.j.appointment?.id;
  r = await post({ action: 'serviceDelete', id }); ok('delete refused while it has a future appointment', r.s === 409 && r.j.error === 'service_booked');
  r = await post({ action: 'status', id: apptId, status: 'cancelled' }); ok('cancel that appointment', r.j.ok, JSON.stringify(r.j).slice(0, 60));
} else console.log('SKIP booking check (no free slot on ' + d2 + ')');
r = await post({ action: 'serviceDelete', id }); ok('delete', r.j.ok);
ok('list is back to what it was', (await ids()).join() === before.join() && (await pub()).map((s) => s.id).join() === pubBefore.join());
r = await post({ action: 'serviceDelete', id }); ok('deleting again → not found', r.s === 404);
cookie = ''; r = await post({ action: 'serviceDelete', id: before[0] }); ok('needs login', r.s === 401);
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
