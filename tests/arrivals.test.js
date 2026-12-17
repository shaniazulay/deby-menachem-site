import test from 'node:test';
import assert from 'node:assert/strict';
import { arrivedAt } from '../lib/booking/core.js';

test('arrivedAt: counts only for the time it was given for', () => {
  const a = { id: 'x', date: '2026-12-21', startMin: 600 };
  const map = { x: { at: 'T', date: '2026-12-21', startMin: 600 } };
  assert.equal(arrivedAt(map, a), 'T');
  assert.equal(arrivedAt(map, { ...a, startMin: 660 }), null);     // moved → ask again
  assert.equal(arrivedAt(map, { ...a, date: '2026-12-22' }), null);
  assert.equal(arrivedAt({}, a), null);
  assert.equal(arrivedAt(null, a), null);
});
