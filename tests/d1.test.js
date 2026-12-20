// The Cloudflare D1 store, run against the real cloudflare/schema.sql on SQLite (node:sqlite),
// through a tiny stand-in for the D1 prepare/bind/all/run API.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { makeD1Store } from '../lib/booking/store.js';

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(new URL('../cloudflare/schema.sql', import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      let params = [];
      const st = { bind(...p) { params = p; return st; },
        async all() { return { results: db.prepare(sql).all(...params) }; },
        async run() { const r = db.prepare(sql).run(...params); return { meta: { changes: Number(r.changes) } }; } };
      return st;
    }
  };
}
const appt = (o = {}) => ({ token: 't' + Math.random(), serviceId: 'reflex', serviceName: 'רפלקסולוגיה', date: '2026-12-22', startMin: 600,
  durationMin: 60, name: 'דנה', phone: '0521111111', voucherCode: null, price: 250, status: 'confirmed', source: 'customer', ...o });

test('d1: appointments, double booking guard, move and cancel', async () => {
  const s = makeD1Store(fakeD1());
  const a = await s.insertAppointment(appt());
  assert.equal(a.startMin, 600); assert.ok(a.id && a.createdAt);
  await assert.rejects(s.insertAppointment(appt()), { code: 'SLOT_TAKEN' });
  const b = await s.insertAppointment(appt({ startMin: 660 }));
  await assert.rejects(s.updateAppointment(b.id, { startMin: 600 }), { code: 'SLOT_TAKEN' });
  assert.equal((await s.updateAppointment(a.id, { status: 'cancelled', cancelledAt: new Date().toISOString() })).status, 'cancelled');
  assert.equal((await s.updateAppointment(b.id, { startMin: 600 })).startMin, 600); // freed by the cancel
  assert.equal((await s.getByToken(b.token)).id, b.id);
  assert.equal((await s.listAppointments('2026-12-01', '2026-12-31')).length, 2);
  assert.equal((await s.futureByPhone('0521111111', '2026-12-20')).length, 1);
  assert.equal((await s.listCreatedSince('2000-01-01T00:00:00.000Z')).length, 2);
});

test('d1: voucher can be claimed once and only on one live appointment', async () => {
  const s = makeD1Store(fakeD1());
  await s.insertVoucher({ code: 'DEBI-AAAAAA', serviceId: null, status: 'active', expiresOn: '2027-01-01' });
  const a = await s.insertAppointment(appt({ voucherCode: 'DEBI-AAAAAA', price: 0 }));
  await assert.rejects(s.insertAppointment(appt({ startMin: 720, voucherCode: 'DEBI-AAAAAA' })), { code: 'VOUCHER_TAKEN' });
  assert.equal(await s.claimVoucher('DEBI-AAAAAA', a.id), true);
  assert.equal(await s.claimVoucher('DEBI-AAAAAA', a.id), false);
  assert.equal((await s.getVoucher('DEBI-AAAAAA')).status, 'redeemed');
  assert.equal(await s.releaseVoucher('DEBI-AAAAAA', 'someone-else'), false);
  assert.equal(await s.releaseVoucher('DEBI-AAAAAA', a.id), true);
  await s.updateVoucher('DEBI-AAAAAA', { expiresOn: '2026-01-01' });
  await s.cleanup('2026-12-20');
  assert.equal((await s.listVouchers())[0].status, 'expired');
});

test('d1: settings, services, blocks, extra slots and rate hits', async () => {
  const s = makeD1Store(fakeD1());
  assert.ok((await s.getConfig()).texts);
  await s.saveConfig({ maxFuturePerPhone: 5 });
  assert.equal((await s.getConfig()).maxFuturePerPhone, 5);
  assert.equal(await s.getMeta('seenAt'), null);
  await s.saveMeta('arrivals', { x: 1 }); await s.saveMeta('arrivals', { x: 2 });
  assert.deepEqual(await s.getMeta('arrivals'), { x: 2 });
  const defaults = (await s.listServices()).length; assert.ok(defaults >= 1); // defaults while the table is empty
  await s.saveService({ id: 'facial', name: 'טיפול פנים', durationMin: 45, price: 300, active: true, sort: 1 });
  await s.saveService({ id: 'facial', active: false });
  const after = await s.listServices();
  assert.equal(after.length, defaults + 1); // the defaults became rows, nothing disappeared
  assert.deepEqual(after.filter((x) => x.id === 'facial').map((x) => [x.name, x.price, x.active]), [['טיפול פנים', 300, false]]);
  const blk = await s.addBlock({ dateFrom: '2026-12-25', dateTo: '2026-12-26', note: 'חופשה' });
  assert.equal((await s.listBlocks('2026-12-20')).length, 1);
  await s.removeBlock(blk.id); assert.equal((await s.listBlocks('2026-12-20')).length, 0);
  const ex = await s.addExtra({ date: '2026-12-24', startMin: 1200 });
  assert.equal((await s.listExtras('2026-12-20'))[0].startMin, 1200);
  await s.removeExtra(ex.id);
  assert.equal(await s.hit('k'), 1); assert.equal(await s.hit('k'), 2); assert.equal(await s.countHits('k'), 2); assert.equal(await s.countHits('other'), 0);
});
