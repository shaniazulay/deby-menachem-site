// The daily automatic reminder for tomorrow's appointments, by SMS (lib/booking/sms.js).
// Manual reminders (the "תזכורות למחר" list in the admin) stay on WhatsApp, by hand.
// The same module exists in the booking-system product, where WhatsApp templates are a second channel.
import { addDays } from './core.js';
import { smsConfigured, sendSms, smsText } from './sms.js';

/** 'sms' | null (not connected). */
export const remindChannel = () => (smsConfigured() ? 'sms' : null);

export async function sendAutoReminder(a, link) {
  if (!smsConfigured()) return { ok: false, error: 'not_configured' };
  return sendSms(a.phone, smsText(a, link));
}

/** What the client will get, for the admin. */
export const autoPreview = (a, link) => smsText(a, link);

const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';

/**
 * Tomorrow's confirmed appointments that weren't reminded yet (by hand on WhatsApp, or automatically) get one SMS.
 * Marks go into the same `reminders` map the admin's manual list uses, so nothing is sent twice.
 * @param {{ force?: boolean, send?: typeof sendAutoReminder }} opts  force = run even when switched off (the "send now" button)
 */
export async function runAutoReminders(store, now, linkFor, opts = {}) {
  const setting = (await store.getMeta('autoRemind')) || {};
  if (!setting.enabled && !opts.force) return { ok: true, skipped: 'off' };
  const send = opts.send || sendAutoReminder;
  const via = opts.send ? 'test' : remindChannel();
  if (!via) return { ok: true, skipped: 'not_configured' };
  const t1 = addDays(now.date, 1);
  const list = (await store.listAppointments(t1, t1)).filter((a) => a.status === 'confirmed');
  const map = await store.getReminders();
  let sent = 0, already = 0;
  const failed = [];
  for (const a of list) {
    if (map[a.id]?.at) { already++; continue; }
    const r = await send(a, linkFor(a));
    if (r.ok) { map[a.id] = { at: new Date().toISOString(), date: a.date, auto: true, via }; sent++; }
    else failed.push({ name: firstName(a.name), error: r.error });
  }
  for (const k of Object.keys(map)) if (!(map[k]?.date >= addDays(now.date, -2))) delete map[k];
  await store.saveReminders(map);
  const last = { at: new Date().toISOString(), date: t1, via, total: list.length, sent, already, failed };
  await store.saveMeta('autoRemindLast', last);
  return { ok: true, ...last };
}
