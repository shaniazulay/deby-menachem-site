// GET /api/availability?service=reflex&month=2026-12[&id=<appointment token, when moving>]
// Returns only free start times – never anything about other clients.
import { getStore } from '../lib/booking/store.js';
import { nowIL } from '../lib/booking/core.js';
import { availability, monthRange } from '../lib/booking/service.js';
import { send, fail, query } from '../lib/booking/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return fail(res, 405, 'method');
  try {
    const q = query(req);
    const store = getStore();
    const config = await store.getConfig();
    let ignoreId = null;
    if (q.id) {
      const a = await store.getByToken(String(q.id));
      if (a) ignoreId = a.id;
    }
    const { from, to } = monthRange(q.month, nowIL(), config.horizonDays);
    if (from > to) return send(res, 200, { ok: true, days: {} });
    const r = await availability(String(q.service || ''), from, to, ignoreId);
    if (r.error) return fail(res, 400, r.error);
    send(res, 200, { ok: true, from, to, days: r.days });
  } catch (e) {
    console.error(e);
    fail(res, e.status || 500, 'server');
  }
}
