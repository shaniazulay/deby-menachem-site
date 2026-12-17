import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAvailability, DEFAULT_CONFIG, normalizePhone, cleanName, normalizeVoucher, addDays, weekday, ilToUtc, nowIL, minutesUntil, canSelfChange } from '../lib/booking/core.js';

const cfg = { ...DEFAULT_CONFIG, hours: [[540, 600], [540, 600], [540, 600], [540, 600], [540, 600], [], []] };
const now = { date: '2026-12-20', min: 8 * 60 }; // Sunday 08:00
const run = (o = {}) => computeAvailability({ config: cfg, durationMin: 60, from: '2026-12-20', to: '2026-12-26', now, ...o });

test('weekday + dates', () => {
  assert.equal(weekday('2026-12-20'), 0);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('min lead time removes slots too close to now', () => {
  const d = run();
  assert.deepEqual(d['2026-12-20'], []);            // 09:00 is only 60 min away (< 180)
  assert.deepEqual(d['2026-12-21'], [540, 600]);
  assert.deepEqual(d['2026-12-25'], []);            // Friday closed
});

test('booked + blocks + extras', () => {
  const d = run({
    appointments: [{ id: 'a', date: '2026-12-21', startMin: 540, durationMin: 60, status: 'confirmed' },
                   { id: 'b', date: '2026-12-21', startMin: 600, durationMin: 60, status: 'cancelled' }],
    blocks: [{ dateFrom: '2026-12-22', dateTo: '2026-12-22', startMin: 600, endMin: 700 },
             { dateFrom: '2026-12-23', dateTo: '2026-12-24', startMin: null, endMin: null }],
    extras: [{ date: '2026-12-25', startMin: 720 }]
  });
  assert.deepEqual(d['2026-12-21'], [600]);
  assert.deepEqual(d['2026-12-22'], [540]);
  assert.deepEqual(d['2026-12-23'], []);
  assert.deepEqual(d['2026-12-24'], []);
  assert.deepEqual(d['2026-12-25'], [720]);
});

test('moving ignores the appointment itself', () => {
  const appointments = [{ id: 'a', date: '2026-12-21', startMin: 540, durationMin: 60, status: 'confirmed' }];
  assert.deepEqual(run({ appointments, ignoreId: 'a' })['2026-12-21'], [540, 600]);
});

test('horizon', () => {
  const d = computeAvailability({ config: { ...cfg, horizonDays: 2 }, durationMin: 60, from: '2026-12-20', to: '2026-12-31', now });
  assert.deepEqual(Object.keys(d), ['2026-12-20', '2026-12-21', '2026-12-22']);
});

test('validation', () => {
  assert.equal(normalizePhone('050-123 4567'), '0501234567');
  assert.equal(normalizePhone('+972 52 1234567'), '0521234567');
  assert.equal(normalizePhone('123'), null);
  assert.equal(normalizePhone('0312345678'), null);
  assert.equal(cleanName('  ד '), null);
  assert.equal(cleanName('דנה  כהן'), 'דנה כהן');
  assert.equal(normalizeVoucher(''), '');
  assert.equal(normalizeVoucher('debi-k7q3ab'), 'DEBI-K7Q3AB');
  assert.equal(normalizeVoucher('k7q3ab'), 'DEBI-K7Q3AB');
  assert.equal(normalizeVoucher('x'), null);
});

test('Israel time conversion handles winter and summer', () => {
  assert.equal(ilToUtc('2026-12-21', 540).toISOString(), '2026-12-21T07:00:00.000Z'); // UTC+2
  assert.equal(ilToUtc('2026-07-01', 540).toISOString(), '2026-07-01T06:00:00.000Z'); // UTC+3
  assert.deepEqual(nowIL(new Date('2026-12-21T07:00:00Z')), { date: '2026-12-21', min: 540 });
});

test('self-change window', () => {
  const a = { date: '2026-12-21', startMin: 540, status: 'confirmed' };
  assert.equal(minutesUntil(now, a.date, a.startMin), 1440 + 60);
  assert.equal(canSelfChange(a, cfg, now), true);
  assert.equal(canSelfChange(a, cfg, { date: '2026-12-20', min: 600 }), false);
});
