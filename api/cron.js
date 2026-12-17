// Vercel Cron (see vercel.json):
//   /api/cron              – daily housekeeping: expire old vouchers, drop rate-limit hits older than a day.
//   /api/cron?job=remind   – daily, late afternoon: automatic WhatsApp reminders for tomorrow (when switched on).
import { getStore } from '../lib/booking/store.js';
import { nowIL } from '../lib/booking/core.js';
import { send, fail, apptLink } from '../lib/booking/http.js';
import { runAutoReminders } from '../lib/booking/whatsapp.js';

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return fail(res, 401, 'auth');
  try {
    const job = new URL(req.url, 'http://x').searchParams.get('job');
    if (job === 'remind') {
      const r = await runAutoReminders(getStore(), nowIL(), (a) => apptLink(req, a.token));
      return send(res, 200, r);
    }
    await getStore().cleanup(nowIL().date);
    send(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    fail(res, 500, 'server');
  }
}
