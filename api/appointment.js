// Personal appointment link.
// GET  /api/appointment?id=<token>[&format=ics]
// POST /api/appointment { id, action: 'cancel' | 'move', date?, startMin? }
import { getStore } from '../lib/booking/store.js';
import { nowIL, publicAppointment, canSelfChange, ilToUtc } from '../lib/booking/core.js';
import { slotIsFree } from '../lib/booking/service.js';
import { syncCalendar, notifyDebi } from '../lib/booking/integrations.js';
import { send, fail, body, query, apptLink, sameOrigin } from '../lib/booking/http.js';

const ics = (a, link, address) => {
  const s = ilToUtc(a.date, a.startMin), e = new Date(s.getTime() + a.durationMin * 60000);
  const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const t = (x) => String(x).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Debi Menachem//Booking//HE', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${a.id}@debi-booking`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`,
    `SUMMARY:${t(`${a.serviceName} אצל דבי מנחם`)}`, `LOCATION:${t(address)}`, `DESCRIPTION:${t(`פרטי התור ושינוי מועד:\n${link}`)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', 'DESCRIPTION:תזכורת לטיפול', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
};

export default async function handler(req, res) {
  try {
    const store = getStore();
    const config = await store.getConfig();
    const isPost = req.method === 'POST';
    if (!isPost && req.method !== 'GET') return fail(res, 405, 'method');
    if (isPost && !sameOrigin(req)) return fail(res, 403, 'origin');
    const input = isPost ? await body(req) : query(req);
    const token = String(input.id || '');
    const appt = token.length >= 20 ? await store.getByToken(token) : null;
    if (!appt) return fail(res, 404, 'notfound');
    const link = apptLink(req, appt.token);

    if (!isPost) {
      if (input.format === 'ics') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="debi-appointment.ics"');
        res.setHeader('Cache-Control', 'no-store');
        return res.end(ics(appt, link, config.texts.address));
      }
      return send(res, 200, { ok: true, appointment: publicAppointment(appt, config, nowIL()), link, texts: config.texts, cancelWindowH: config.cancelWindowH });
    }

    if (!canSelfChange(appt, config, nowIL())) return fail(res, 409, 'window');

    let updated;
    if (input.action === 'cancel') {
      updated = await store.updateAppointment(appt.id, { status: 'cancelled', cancelledAt: new Date().toISOString() });
      if (appt.voucherCode) await store.updateVoucher(appt.voucherCode, { status: 'active', appointmentId: null, redeemedAt: null });
    } else if (input.action === 'move') {
      const startMin = Number(input.startMin);
      const slot = await slotIsFree(appt.serviceId, String(input.date || ''), startMin, appt.id);
      if (slot.error) return fail(res, 400, slot.error);
      if (!slot.ok) return fail(res, 409, 'taken');
      try {
        updated = await store.updateAppointment(appt.id, { date: input.date, startMin });
      } catch (e) {
        if (e.code === 'SLOT_TAKEN') return fail(res, 409, 'taken');
        throw e;
      }
    } else {
      return fail(res, 400, 'action');
    }

    const gcalEventId = await syncCalendar(updated, link);
    if (gcalEventId !== updated.gcalEventId) updated = await store.updateAppointment(updated.id, { gcalEventId });
    await notifyDebi(input.action, updated, link);
    send(res, 200, { ok: true, appointment: publicAppointment(updated, config, nowIL()), link, texts: config.texts });
  } catch (e) {
    console.error(e);
    fail(res, e.status || 500, 'server');
  }
}
