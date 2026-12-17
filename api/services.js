// GET /api/services – public catalogue, texts and booking rules for the booking page.
import { getStore } from '../lib/booking/store.js';
import { publicServices, nowIL } from '../lib/booking/core.js';
import { send, fail } from '../lib/booking/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return fail(res, 405, 'method');
  try {
    const store = getStore();
    const [config, services] = await Promise.all([store.getConfig(), store.listServices()]);
    send(res, 200, {
      ok: true,
      today: nowIL().date,
      services: publicServices(services),
      rules: { horizonDays: config.horizonDays, cancelWindowH: config.cancelWindowH, minLeadMin: config.minLeadMin },
      texts: config.texts
    });
  } catch (e) {
    console.error(e);
    fail(res, e.status || 500, 'server');
  }
}
