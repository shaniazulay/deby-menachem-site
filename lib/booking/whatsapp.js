// Automatic reminders on WhatsApp (WhatsApp Business Platform – official, approved template messages; no chat bot).
// Off until the env vars are set; Debi turns it on/off in the admin (meta key `autoRemind`).
//
//   WA_PROVIDER  'meta'       → Meta Cloud API directly (needs WA_TOKEN + WA_PHONE_ID). Fits a new, dedicated number.
//                '360dialog'  → through 360dialog (WA_TOKEN = the D360 API key). The way to keep Debi's existing
//                               WhatsApp Business app number working in the app ("coexistence" needs a Meta partner).
//   WA_TEMPLATE  name of the approved template (default 'appointment_reminder'), WA_LANG (default 'he')
//   WA_BUTTON    '1' when the template has a URL button "לפרטי התור" whose dynamic suffix is the appointment token
//
// Template body variables, in this order: {{1}} first name · {{2}} treatment · {{3}} day · {{4}} time
// (and {{5}} the appointment link when there is no URL button).
import { fmtDateHe, fmtTime, addDays, BRAND } from './core.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
const D360 = 'https://waba-v2.360dialog.io';

export function waProvider() {
  const p = String(process.env.WA_PROVIDER || '').toLowerCase();
  if (!process.env.WA_TOKEN) return null;
  if (p === '360dialog') return '360dialog';
  if (p === 'meta' && process.env.WA_PHONE_ID) return 'meta';
  return null;
}
export const waConfigured = () => !!waProvider();

export const intlPhone = (p) => '972' + String(p || '').replace(/\D/g, '').replace(/^972/, '').replace(/^0/, '');
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';

/** The variables the template gets, and a readable preview of the message. */
export function reminderParams(a, link) {
  const p = [firstName(a.name), a.serviceName, 'מחר, ' + fmtDateHe(a.date), fmtTime(a.startMin)];
  if (process.env.WA_BUTTON !== '1') p.push(link);
  return p;
}
export function reminderPreview(a, link) {
  const [name, svc, day, time] = reminderParams(a, link);
  return `היי ${name}, רק מזכירה שיש לך ${svc} ${day} בשעה ${time}.\nלאישור הגעה, להזזה או לביטול: ${link}\nמחכה לך, ${BRAND.sign}`;
}

/** Sends the approved reminder template. Returns { ok, id } or { ok:false, error }. Never throws. */
export async function sendReminder(a, link) {
  const provider = waProvider();
  if (!provider) return { ok: false, error: 'not_configured' };
  const components = [{ type: 'body', parameters: reminderParams(a, link).map((text) => ({ type: 'text', text: String(text) })) }];
  if (process.env.WA_BUTTON === '1') components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: a.token }] });
  const payload = {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: intlPhone(a.phone), type: 'template',
    template: { name: process.env.WA_TEMPLATE || 'appointment_reminder', language: { code: process.env.WA_LANG || 'he' }, components }
  };
  const url = provider === 'meta' ? `${GRAPH}/${process.env.WA_PHONE_ID}/messages` : `${D360}/messages`;
  const headers = provider === 'meta'
    ? { Authorization: `Bearer ${process.env.WA_TOKEN}`, 'Content-Type': 'application/json' }
    : { 'D360-API-KEY': process.env.WA_TOKEN, 'Content-Type': 'application/json' };
  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || data?.meta?.developer_message || 'http ' + res.status;
      console.error('[whatsapp]', res.status, msg);
      return { ok: false, error: String(msg).slice(0, 200) };
    }
    return { ok: true, id: data?.messages?.[0]?.id || null };
  } catch (e) {
    console.error('[whatsapp]', e.message);
    return { ok: false, error: 'net' };
  }
}

/**
 * Tomorrow's confirmed appointments that weren't reminded yet (by hand or automatically) get the template.
 * Marks go into the same `reminders` map the admin's manual list uses, so nothing is sent twice.
 * @param {{ force?: boolean, send?: typeof sendReminder }} opts  force = run even when switched off (the "send now" button)
 */
export async function runAutoReminders(store, now, linkFor, opts = {}) {
  const setting = (await store.getMeta('autoRemind')) || {};
  if (!setting.enabled && !opts.force) return { ok: true, skipped: 'off' };
  const send = opts.send || sendReminder;
  if (!opts.send && !waConfigured()) return { ok: true, skipped: 'not_configured' };
  const t1 = addDays(now.date, 1);
  const list = (await store.listAppointments(t1, t1)).filter((a) => a.status === 'confirmed');
  const map = await store.getReminders();
  let sent = 0, already = 0;
  const failed = [];
  for (const a of list) {
    if (map[a.id]?.at) { already++; continue; }
    const r = await send(a, linkFor(a));
    if (r.ok) { map[a.id] = { at: new Date().toISOString(), date: a.date, auto: true }; sent++; }
    else failed.push({ name: firstName(a.name), error: r.error });
  }
  for (const k of Object.keys(map)) if (!(map[k]?.date >= addDays(now.date, -2))) delete map[k];
  await store.saveReminders(map);
  const last = { at: new Date().toISOString(), date: t1, total: list.length, sent, already, failed };
  await store.saveMeta('autoRemindLast', last);
  return { ok: true, ...last };
}
