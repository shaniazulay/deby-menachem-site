// POST /api/book – create an appointment.
// body: { service, date, startMin, name, phone, voucher?, website? (honeypot) }
import { getStore } from '../lib/booking/store.js';
import { nowIL, cleanName, normalizePhone, normalizeVoucher, newToken, ipHash, publicAppointment } from '../lib/booking/core.js';
import { slotIsFree, isFuture } from '../lib/booking/service.js';
import { syncCalendar, notifyDebi } from '../lib/booking/integrations.js';
import { send, fail, body, clientIp, apptLink, sameOrigin } from '../lib/booking/http.js';

const MAX_ATTEMPTS_PER_IP = 20;

export default async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'method');
  if (!sameOrigin(req)) return fail(res, 403, 'origin');
  try {
    const b = await body(req);
    if (b.website) return fail(res, 400, 'bad'); // honeypot filled → bot

    const store = getStore();
    const ipKey = 'ip:' + ipHash(clientIp(req), process.env.ADMIN_SECRET || 'dev');
    if ((await store.hit(ipKey)) > MAX_ATTEMPTS_PER_IP) return fail(res, 429, 'rate');

    const name = cleanName(b.name);
    const phone = normalizePhone(b.phone);
    const fields = {};
    if (!name) fields.name = 'name';
    if (!phone) fields.phone = 'phone';
    const voucherCode = normalizeVoucher(b.voucher);
    if (voucherCode === null) fields.voucher = 'voucher';
    if (Object.keys(fields).length) return fail(res, 400, 'fields', { fields });

    const startMin = Number(b.startMin);
    const slot = await slotIsFree(String(b.service || ''), String(b.date || ''), startMin);
    if (slot.error) return fail(res, 400, slot.error);
    if (!slot.ok) return fail(res, 409, 'taken');
    const { config, service, now } = slot;

    const mine = (await store.futureByPhone(phone, now.date)).filter((a) => isFuture(a, now));
    if (mine.length >= config.maxFuturePerPhone) return fail(res, 409, 'limit');

    let voucher = null;
    if (voucherCode) {
      voucher = await store.getVoucher(voucherCode);
      const valid = voucher && voucher.status === 'active' && (!voucher.expiresOn || voucher.expiresOn >= now.date) &&
        (!voucher.serviceId || voucher.serviceId === service.id);
      if (!valid) return fail(res, 400, 'fields', { fields: { voucher: voucher && voucher.serviceId && voucher.serviceId !== service.id ? 'voucher_service' : 'voucher' } });
    }

    let appt;
    try {
      appt = await store.insertAppointment({
        token: newToken(), serviceId: service.id, serviceName: service.name, date: b.date, startMin,
        durationMin: service.durationMin, name, phone, voucherCode: voucherCode || null,
        price: voucher ? 0 : service.price, status: 'confirmed', source: 'customer'
      });
    } catch (e) {
      if (e.code === 'SLOT_TAKEN') return fail(res, 409, 'taken');
      throw e;
    }

    if (voucher && !(await store.claimVoucher(voucherCode, appt.id))) {
      await store.updateAppointment(appt.id, { status: 'cancelled', cancelledAt: new Date().toISOString() });
      return fail(res, 400, 'fields', { fields: { voucher: 'voucher' } });
    }

    const link = apptLink(req, appt.token);
    const gcalEventId = await syncCalendar(appt, link);
    if (gcalEventId) appt = await store.updateAppointment(appt.id, { gcalEventId });
    await notifyDebi('new', appt, link);

    send(res, 200, { ok: true, appointment: publicAppointment(appt, config, nowIL()), link, texts: config.texts });
  } catch (e) {
    console.error(e);
    fail(res, e.status || 500, 'server');
  }
}
