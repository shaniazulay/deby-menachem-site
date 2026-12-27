// Admin API for Debi. Every action except `me` and `login` needs the signed session cookie.
// GET  /api/admin?action=me|appointments|settings|vouchers|news|clients|client
// POST /api/admin { action: login|logout|create|status|move|config|service|reminder|autoRemind|remindNow|remindTest|seen|addBlock|removeBlock|addExtra|removeExtra|voucher|voucherStatus, ... }
import { getStore } from '../lib/booking/store.js';
import { arrivedAt, nowIL, isDate, cleanName, normalizePhone, normalizeVoucher, voucherProblem, newToken, newVoucherCode, ipHash, addDays, cleanServiceImage, summarizeClients } from '../lib/booking/core.js';
import { syncCalendar } from '../lib/booking/integrations.js';
import { remindChannel, sendAutoReminder, runAutoReminders, autoPreview } from '../lib/booking/reminders.js';
import { send, fail, body, query, clientIp, apptLink, sameOrigin, adminConfigured, checkPassword, isAdmin, sessionCookie, clearCookie } from '../lib/booking/http.js';

const okMin = (m) => Number.isInteger(m) && m >= 0 && m < 1440;
const STATUSES = ['confirmed', 'cancelled', 'no_show'];

export default async function handler(req, res) {
  try {
    const isPost = req.method === 'POST';
    if (!isPost && req.method !== 'GET') return fail(res, 405, 'method');
    if (isPost && !sameOrigin(req)) return fail(res, 403, 'origin');
    const input = isPost ? await body(req) : query(req);
    const action = String(input.action || '');
    const store = getStore();

    if (action === 'me') return send(res, 200, { ok: true, admin: isAdmin(req), configured: adminConfigured() });

    if (action === 'login' && isPost) {
      if (!adminConfigured()) return fail(res, 503, 'not_configured');
      // Only wrong passwords count: 10 per hour per IP (a successful login never locks Debi out).
      const key = 'loginfail:' + ipHash(clientIp(req), process.env.ADMIN_SECRET);
      if ((await store.countHits(key, 3600000)) >= 10) return fail(res, 429, 'rate');
      if (!checkPassword(input.password)) { await store.hit(key); return fail(res, 401, 'password'); }
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req) });
    }
    if (action === 'logout' && isPost) return send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie() });

    if (!isAdmin(req)) return fail(res, 401, 'auth');
    const now = nowIL();

    /* ---------- reads ---------- */
    if (!isPost) {
      if (action === 'appointments') {
        const from = isDate(input.from) ? input.from : now.date;
        const to = isDate(input.to) && input.to >= from ? input.to : addDays(from, 6);
        const [list, rem, arr] = await Promise.all([store.listAppointments(from, to), store.getReminders(), store.getMeta('arrivals')]);
        return send(res, 200, { ok: true, today: now.date, nowMin: now.min, appointments: list.map((a) => ({ ...a, link: apptLink(req, a.token), reminderAt: rem[a.id]?.at || null, reminderAuto: !!rem[a.id]?.auto, reminderVia: rem[a.id]?.via || null, arrivedAt: arrivedAt(arr, a) })) });
      }
      if (action === 'settings') {
        const [config, services, blocks, extras, ar, arLast] = await Promise.all([store.getConfig(), store.listServices(), store.listBlocks(now.date), store.listExtras(now.date), store.getMeta('autoRemind'), store.getMeta('autoRemindLast')]);
        const sample = { name: 'דנה כהן', serviceName: services[0]?.name || 'רפלקסולוגיה', date: addDays(now.date, 1), startMin: 600, token: 'sample' };
        const channel = remindChannel();
        const autoRemind = { enabled: !!ar?.enabled, configured: !!channel, channel, provider: channel, last: arLast || null, preview: autoPreview(sample, apptLink(req, 'sample')) };
        return send(res, 200, { ok: true, today: now.date, config, services, blocks, extras, autoRemind });
      }
      if (action === 'news') {   // online bookings Debi has not seen yet (first time: the last 3 days)
        const seenAt = await store.getMeta('seenAt');
        const since = seenAt || new Date(Date.now() - 3 * 86400000).toISOString();
        const list = (await store.listCreatedSince(since)).filter((a) => a.status === 'confirmed');
        return send(res, 200, { ok: true, seenAt: since, appointments: list.map((a) => ({ ...a, link: apptLink(req, a.token) })) });
      }
      // clients are not a table: they are read out of the appointments (2 years back, a year ahead), keyed by phone
      if (action === 'clients' || action === 'client') {
        const all = await store.listAppointments(addDays(now.date, -730), addDays(now.date, 400));
        const notes = (await store.getMeta('clientNotes')) || {};
        if (action === 'clients') return send(res, 200, { ok: true, today: now.date, clients: summarizeClients(all, now).map((c) => ({ ...c, note: notes[c.phone] || '' })) });
        const phone = normalizePhone(input.phone);
        if (!phone) return fail(res, 400, 'fields');
        const mine = all.filter((a) => a.phone === phone);
        const [rem, arr] = await Promise.all([store.getReminders(), store.getMeta('arrivals')]);
        return send(res, 200, { ok: true, today: now.date, nowMin: now.min, client: summarizeClients(mine, now)[0] || null, note: notes[phone] || '',
          appointments: mine.map((a) => ({ ...a, link: apptLink(req, a.token), reminderAt: rem[a.id]?.at || null, arrivedAt: arrivedAt(arr, a) })) });
      }
      if (action === 'vouchers') {
        const [vouchers, services] = await Promise.all([store.listVouchers(), store.listServices()]);
        return send(res, 200, { ok: true, today: now.date, vouchers, services });
      }
      return fail(res, 400, 'action');
    }

    /* ---------- writes ---------- */
    switch (action) {
      case 'create': {
        const services = await store.listServices();
        const s = services.find((x) => x.id === input.serviceId);
        const name = cleanName(input.name), phone = normalizePhone(input.phone);
        const startMin = Number(input.startMin);
        if (!s || !name || !phone || !isDate(input.date) || !okMin(startMin)) return fail(res, 400, 'fields');
        let voucherCode = null;
        if (input.voucher) {
          voucherCode = normalizeVoucher(input.voucher);
          const problem = voucherCode ? voucherProblem(await store.getVoucher(voucherCode), s.id, nowIL().date) : 'voucher';
          if (problem) return fail(res, 400, problem);
        }
        try {
          let a = await store.insertAppointment({
            token: newToken(), serviceId: s.id, serviceName: s.name, date: input.date, startMin, durationMin: s.durationMin,
            name, phone, voucherCode, price: voucherCode ? 0 : s.price, status: 'confirmed', source: 'admin',
            note: String(input.note || '').slice(0, 300) || null
          });
          // claim atomically; if someone else got it a moment earlier, undo the appointment
          if (voucherCode && !(await store.claimVoucher(voucherCode, a.id))) {
            await store.updateAppointment(a.id, { status: 'cancelled', cancelledAt: new Date().toISOString() });
            return fail(res, 400, 'voucher');
          }
          const id = await syncCalendar(a, apptLink(req, a.token));
          if (id) a = await store.updateAppointment(a.id, { gcalEventId: id });
          return send(res, 200, { ok: true, appointment: { ...a, link: apptLink(req, a.token) } });
        } catch (e) {
          if (e.code === 'SLOT_TAKEN') return fail(res, 409, 'taken');
          if (e.code === 'VOUCHER_TAKEN') return fail(res, 400, 'voucher');
          throw e;
        }
      }
      case 'status':
      case 'move': {
        const a = await store.getById(String(input.id || ''));
        if (!a) return fail(res, 404, 'notfound');
        let patch;
        if (action === 'status') {
          if (!STATUSES.includes(input.status)) return fail(res, 400, 'fields');
          patch = { status: input.status, cancelledAt: input.status === 'cancelled' ? new Date().toISOString() : null };
        } else {
          const startMin = Number(input.startMin);
          if (!isDate(input.date) || !okMin(startMin)) return fail(res, 400, 'fields');
          patch = { date: input.date, startMin };
        }
        // a cancelled appointment with a voucher comes back only if its voucher can be taken again
        const revive = action === 'status' && a.voucherCode && a.status === 'cancelled' && input.status !== 'cancelled';
        if (revive && !(await store.claimVoucher(a.voucherCode, a.id))) return fail(res, 409, 'voucher_used');
        let u;
        try { u = await store.updateAppointment(a.id, patch); } catch (e) {
          if (revive) await store.releaseVoucher(a.voucherCode, a.id);
          if (e.code === 'SLOT_TAKEN') return fail(res, 409, 'taken');
          if (e.code === 'VOUCHER_TAKEN') return fail(res, 409, 'voucher_used');
          throw e;
        }
        if (action === 'status' && a.voucherCode && a.status !== 'cancelled' && input.status === 'cancelled') await store.releaseVoucher(a.voucherCode, a.id);
        const id = await syncCalendar(u, apptLink(req, u.token));
        if (id !== u.gcalEventId) u = await store.updateAppointment(u.id, { gcalEventId: id });
        return send(res, 200, { ok: true, appointment: { ...u, link: apptLink(req, u.token) } });
      }
      case 'config': {
        const c = input.config || {};
        const cur = await store.getConfig();
        const hours = Array.isArray(c.hours) && c.hours.length === 7 && c.hours.every((d) => Array.isArray(d) && d.every(okMin))
          ? c.hours.map((d) => [...new Set(d)].sort((x, y) => x - y)) : cur.hours;
        const num = (v, lo, hi, dflt) => (Number.isInteger(v) && v >= lo && v <= hi ? v : dflt);
        const texts = {};
        for (const k of ['address', 'prep', 'policy']) texts[k] = String(c.texts?.[k] ?? cur.texts[k]).slice(0, 600);
        const next = {
          hours, texts,
          horizonDays: num(c.horizonDays, 7, 365, cur.horizonDays),
          minLeadMin: num(c.minLeadMin, 0, 2880, cur.minLeadMin),
          cancelWindowH: num(c.cancelWindowH, 0, 168, cur.cancelWindowH),
          maxFuturePerPhone: num(c.maxFuturePerPhone, 1, 20, cur.maxFuturePerPhone)
        };
        await store.saveConfig(next);
        return send(res, 200, { ok: true, config: next });
      }
      case 'service': {
        // { service: { id?, ...fields } } – no id = a new treatment. Only the fields that were sent change.
        const s = input.service || {};
        const services = await store.listServices();
        const cur = s.id ? services.find((x) => x.id === s.id) : null;
        if (s.id && !cur) return fail(res, 404, 'notfound');
        if (!cur && services.length >= 30) return fail(res, 400, 'fields');
        const base = cur || { id: 's' + newToken().replace(/[^a-z0-9]/gi, '').slice(0, 9).toLowerCase(), name: '', durationMin: 60, price: null, active: true,
          sort: services.reduce((m, x) => Math.max(m, x.sort || 0), 0) + 1, blurb: '', image: null, note: '' };
        const name = String(s.name ?? base.name).trim().slice(0, 60) || base.name;
        if (!name) return fail(res, 400, 'fields');
        const next = {
          ...base,
          name,
          price: s.price === undefined ? base.price : s.price === null || s.price === '' ? null : Number.isInteger(Number(s.price)) && Number(s.price) >= 0 ? Number(s.price) : base.price,
          durationMin: [30, 45, 60, 75, 90, 120].includes(Number(s.durationMin)) ? Number(s.durationMin) : base.durationMin,
          active: typeof s.active === 'boolean' ? s.active : base.active,
          blurb: String(s.blurb ?? base.blurb ?? '').slice(0, 200),
          image: s.image === undefined ? base.image : s.image === null ? null : cleanServiceImage(s.image) ?? base.image,
          note: String(s.note ?? base.note ?? '').slice(0, 400)
        };
        if (s.image && !cleanServiceImage(s.image)) return fail(res, 400, 'image');
        await store.seedServices(services); // no-op once the table has rows
        await store.saveService(next);
        return send(res, 200, { ok: true, service: next, created: !cur });
      }
      case 'serviceOrder': {
        const services = await store.listServices();
        const ids = Array.isArray(input.ids) ? input.ids.map(String) : [];
        if (ids.length !== services.length || services.some((x) => !ids.includes(x.id))) return fail(res, 400, 'fields');
        await store.seedServices(services);
        for (const x of services) { const sort = ids.indexOf(x.id) + 1; if (x.sort !== sort) await store.saveService({ ...x, sort }); }
        return send(res, 200, { ok: true });
      }
      case 'serviceDelete': {
        const services = await store.listServices();
        const cur = services.find((x) => x.id === input.id);
        if (!cur) return fail(res, 404, 'notfound');
        if (services.length <= 1) return fail(res, 409, 'last_service');
        const future = await store.listAppointments(now.date, addDays(now.date, 400));
        if (future.some((a) => a.serviceId === cur.id && a.status === 'confirmed')) return fail(res, 409, 'service_booked');
        if ((await store.listVouchers()).some((v) => v.serviceId === cur.id && v.status === 'active')) return fail(res, 409, 'service_voucher');
        await store.seedServices(services);
        await store.deleteService(cur.id);
        return send(res, 200, { ok: true });
      }
      case 'addBlock': {
        const { dateFrom, dateTo = dateFrom } = input;
        const whole = input.startMin == null || input.startMin === '';
        const startMin = whole ? null : Number(input.startMin), endMin = whole ? null : Number(input.endMin);
        if (!isDate(dateFrom) || !isDate(dateTo) || dateTo < dateFrom || (!whole && !(okMin(startMin) && endMin > startMin && endMin <= 1440))) return fail(res, 400, 'fields');
        const block = await store.addBlock({ dateFrom, dateTo, startMin, endMin, note: String(input.note || '').slice(0, 80) });
        return send(res, 200, { ok: true, block });
      }
      case 'reminder': {
        const a = await store.getById(String(input.id || ''));
        if (!a) return fail(res, 404, 'notfound');
        const map = await store.getReminders();
        for (const k of Object.keys(map)) if (!(map[k]?.date >= addDays(now.date, -2))) delete map[k];   // keep it small
        if (input.sent === false) delete map[a.id]; else map[a.id] = { at: new Date().toISOString(), date: a.date };
        await store.saveReminders(map);
        return send(res, 200, { ok: true, reminderAt: map[a.id]?.at || null });
      }
      case 'autoRemind': {   // switch the automatic SMS reminders on/off
        await store.saveMeta('autoRemind', { enabled: !!input.enabled, at: new Date().toISOString() });
        return send(res, 200, { ok: true, enabled: !!input.enabled });
      }
      case 'remindNow': {    // send tomorrow's reminders now (also when the daily run is switched off)
        if (!remindChannel()) return fail(res, 400, 'remind_not_configured');
        return send(res, 200, await runAutoReminders(store, now, (a) => apptLink(req, a.token), { force: true }));
      }
      case 'remindTest': {   // one sample reminder to a number Debi types (usually her own)
        if (!remindChannel()) return fail(res, 400, 'remind_not_configured');
        const phone = normalizePhone(input.phone);
        if (!phone) return fail(res, 400, 'fields');
        const services = await store.listServices();
        const r = await sendAutoReminder({ name: 'דבי', phone, serviceName: services[0]?.name || 'רפלקסולוגיה', date: addDays(now.date, 1), startMin: 600, token: 'sample' }, apptLink(req, 'sample'));
        return r.ok ? send(res, 200, { ok: true }) : fail(res, 502, 'remind_failed', { detail: r.error });
      }
      case 'arrival': {     // Debi marks "confirmed she's coming" by hand (e.g. the client answered on WhatsApp)
        const a = await store.getById(String(input.id || ''));
        if (!a) return fail(res, 404, 'notfound');
        const map = (await store.getMeta('arrivals')) || {};
        for (const k of Object.keys(map)) if (!(map[k]?.date >= addDays(now.date, -2))) delete map[k];
        if (input.on === false) delete map[a.id]; else map[a.id] = { at: new Date().toISOString(), date: a.date, startMin: a.startMin, by: 'admin' };
        await store.saveMeta('arrivals', map);
        return send(res, 200, { ok: true, arrivedAt: arrivedAt(map, a) });
      }
      case 'clientNote': {  // a standing note about a client (e.g. a sensitivity), kept by phone
        const phone = normalizePhone(input.phone);
        if (!phone) return fail(res, 400, 'fields');
        const notes = (await store.getMeta('clientNotes')) || {};
        const note = String(input.note || '').trim().slice(0, 500);
        if (note) notes[phone] = note; else delete notes[phone];
        await store.saveMeta('clientNotes', notes);
        return send(res, 200, { ok: true, note });
      }
      case 'seen': { const at = new Date().toISOString(); await store.saveMeta('seenAt', at); return send(res, 200, { ok: true, seenAt: at }); }
      case 'removeBlock': await store.removeBlock(String(input.id)); return send(res, 200, { ok: true });
      case 'addExtra': {
        const startMin = Number(input.startMin);
        if (!isDate(input.date) || !okMin(startMin)) return fail(res, 400, 'fields');
        const extra = await store.addExtra({ date: input.date, startMin });
        return send(res, 200, { ok: true, extra });
      }
      case 'removeExtra': await store.removeExtra(String(input.id)); return send(res, 200, { ok: true });
      case 'voucher': {
        const services = await store.listServices();
        const serviceId = input.serviceId && services.some((s) => s.id === input.serviceId) ? input.serviceId : null;
        const expiresOn = isDate(input.expiresOn) ? input.expiresOn : addDays(now.date, 365);
        const v = { code: newVoucherCode(), serviceId, recipient: String(input.recipient || '').slice(0, 60) || null,
          note: String(input.note || '').slice(0, 200) || null, expiresOn, status: 'active' };
        await store.insertVoucher(v);
        return send(res, 200, { ok: true, voucher: v });
      }
      case 'voucherStatus': {
        if (!['active', 'redeemed', 'cancelled'].includes(input.status)) return fail(res, 400, 'fields');
        // a voucher that a live appointment is using can't be reopened or cancelled by hand – cancel the appointment instead
        const cur = await store.getVoucher(String(input.code));
        if (!cur) return fail(res, 404, 'notfound');
        if (input.status !== 'redeemed' && cur.appointmentId) {
          const held = await store.getById(cur.appointmentId);
          if (held && held.status !== 'cancelled') return fail(res, 409, 'voucher_in_use');
        }
        await store.updateVoucher(String(input.code), { status: input.status, redeemedAt: input.status === 'redeemed' ? new Date().toISOString() : null,
          ...(input.status === 'active' ? { appointmentId: null } : {}) });
        return send(res, 200, { ok: true });
      }
      default: return fail(res, 400, 'action');
    }
  } catch (e) {
    console.error(e);
    fail(res, e.status || 500, 'server');
  }
}
