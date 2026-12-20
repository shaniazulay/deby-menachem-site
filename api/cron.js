// Daily housekeeping (Vercel Cron, see vercel.json): expire old vouchers, drop rate-limit hits older than a day.
import { getStore } from '../lib/booking/store.js';
import { nowIL } from '../lib/booking/core.js';
import { send, fail } from '../lib/booking/http.js';

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return fail(res, 401, 'auth');
  try {
    await getStore().cleanup(nowIL().date);
    send(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    fail(res, 500, 'server');
  }
}
