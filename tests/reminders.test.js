import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { intlPhone, reminderParams, runAutoReminders, waConfigured } from '../lib/booking/whatsapp.js';

test('intlPhone + template variables', () => {
  assert.equal(intlPhone('052-1234567'), '972521234567');
  assert.equal(intlPhone('0521234567'), '972521234567');
  delete process.env.WA_BUTTON;
  const p = reminderParams({ name: 'דנה כהן', serviceName: 'רפלקסולוגיה', date: '2026-12-21', startMin: 600 }, 'https://x/booking/tor/?id=t');
  assert.deepEqual(p, ['דנה', 'רפלקסולוגיה', 'מחר, יום שני, 21 בדצמבר', '10:00', 'https://x/booking/tor/?id=t']);
});

test('not configured without env vars', () => {
  delete process.env.WA_TOKEN; delete process.env.WA_PROVIDER;
  assert.equal(waConfigured(), false);
});

test('runAutoReminders: only tomorrow, only confirmed, never twice, respects the switch', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-'));
  process.env.BOOKING_DEV_DB = path.join(dir, 'db.json');
  delete process.env.SUPABASE_URL; delete process.env.VERCEL;
  const { getStore } = await import('../lib/booking/store.js?' + Math.random());
  const store = getStore();
  const base = { serviceId: 'reflex', serviceName: 'רפלקסולוגיה', durationMin: 60, price: 250, source: 'admin' };
  const now = { date: '2026-12-20', min: 900 };
  const a = await store.insertAppointment({ ...base, token: 'ta', date: '2026-12-21', startMin: 540, name: 'אורית', phone: '0501111111', status: 'confirmed' });
  const b = await store.insertAppointment({ ...base, token: 'tb', date: '2026-12-21', startMin: 600, name: 'מיכל', phone: '0502222222', status: 'confirmed' });
  await store.insertAppointment({ ...base, token: 'tc', date: '2026-12-21', startMin: 660, name: 'בוטלה', phone: '0503333333', status: 'cancelled' });
  await store.insertAppointment({ ...base, token: 'td', date: '2026-12-22', startMin: 540, name: 'מחרתיים', phone: '0504444444', status: 'confirmed' });
  // b already got a manual reminder
  await store.saveReminders({ [b.id]: { at: '2026-12-20T10:00:00Z', date: '2026-12-21' } });

  const sent = [];
  const fake = async (x, link) => { sent.push([x.name, link]); return { ok: true, id: 'm' }; };
  const link = (x) => 'https://x/booking/tor/?id=' + x.token;

  assert.equal((await runAutoReminders(store, now, link, { send: fake })).skipped, 'off');
  assert.equal(sent.length, 0);

  await store.saveMeta('autoRemind', { enabled: true });
  const r = await runAutoReminders(store, now, link, { send: fake });
  assert.deepEqual([r.total, r.sent, r.already, r.failed.length], [2, 1, 1, 0]);
  assert.deepEqual(sent, [['אורית', 'https://x/booking/tor/?id=ta']]);
  const map = await store.getReminders();
  assert.equal(map[a.id].auto, true);

  const r2 = await runAutoReminders(store, now, link, { send: fake });   // a second run sends nothing
  assert.equal(r2.sent, 0);
  assert.equal(sent.length, 1);
  assert.equal((await store.getMeta('autoRemindLast')).already, 2);
});
