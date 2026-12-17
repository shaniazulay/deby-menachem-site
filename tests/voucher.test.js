import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { voucherProblem } from '../lib/booking/core.js';

const today = '2026-12-20';

test('voucherProblem: active, used, expired, other treatment', () => {
  assert.equal(voucherProblem({ status: 'active' }, 'reflex', today), null);
  assert.equal(voucherProblem({ status: 'active', expiresOn: today }, 'reflex', today), null);
  assert.equal(voucherProblem(null, 'reflex', today), 'voucher');
  assert.equal(voucherProblem({ status: 'redeemed' }, 'reflex', today), 'voucher');
  assert.equal(voucherProblem({ status: 'cancelled' }, 'reflex', today), 'voucher');
  assert.equal(voucherProblem({ status: 'active', expiresOn: '2026-12-19' }, 'reflex', today), 'voucher');
  assert.equal(voucherProblem({ status: 'active', serviceId: 'massage' }, 'reflex', today), 'voucher_service');
});

// The admin API on a throw-away file store: the voucher can never be used twice.
async function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-'));
  process.env.BOOKING_DEV_DB = path.join(dir, 'db.json');
  delete process.env.SUPABASE_URL; delete process.env.VERCEL;
  process.env.ADMIN_PASSWORD = 'test-only'; process.env.ADMIN_SECRET = 'test-secret-0123456789abcdef';
  const { getStore } = await import('../lib/booking/store.js?' + Math.random());
  return getStore;
}

test('store: claim once, release only by the same appointment, no two live appointments per code', async () => {
  const getStore = await setup();
  const store = getStore();
  await store.insertVoucher({ code: 'DEBI-TEST01', status: 'active', serviceId: null, expiresOn: null });
  const base = { serviceId: 'reflex', serviceName: 'x', durationMin: 60, name: 'a', phone: '0500000000', price: 0, status: 'confirmed', source: 'admin', voucherCode: 'DEBI-TEST01' };
  const a = await store.insertAppointment({ ...base, token: 't1', date: '2026-12-21', startMin: 540 });
  assert.equal(await store.claimVoucher('DEBI-TEST01', a.id), true);
  assert.equal(await store.claimVoucher('DEBI-TEST01', 'other'), false, 'a used voucher cannot be claimed again');
  // a second live appointment with the same code is refused
  await assert.rejects(store.insertAppointment({ ...base, token: 't2', date: '2026-12-22', startMin: 540 }), (e) => e.code === 'VOUCHER_TAKEN');
  // releasing for another appointment does nothing
  assert.equal(await store.releaseVoucher('DEBI-TEST01', 'other'), false);
  assert.equal((await store.getVoucher('DEBI-TEST01')).status, 'redeemed');
  // cancel A → voucher back; B takes it; A can't come back with the same code
  await store.updateAppointment(a.id, { status: 'cancelled' });
  assert.equal(await store.releaseVoucher('DEBI-TEST01', a.id), true);
  const b = await store.insertAppointment({ ...base, token: 't3', date: '2026-12-22', startMin: 540 });
  assert.equal(await store.claimVoucher('DEBI-TEST01', b.id), true);
  assert.equal(await store.claimVoucher('DEBI-TEST01', a.id), false, 'reviving A must fail');
  await assert.rejects(store.updateAppointment(a.id, { status: 'confirmed' }), (e) => e.code === 'VOUCHER_TAKEN');
  // releasing for A (already cancelled, voucher now on B) leaves B's voucher alone
  assert.equal(await store.releaseVoucher('DEBI-TEST01', a.id), false);
  assert.equal((await store.getVoucher('DEBI-TEST01')).appointmentId, b.id);
});
