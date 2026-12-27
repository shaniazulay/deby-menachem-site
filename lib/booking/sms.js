// Automatic reminders by SMS, through 019 SMS (API docs: https://docs.019sms.co.il/sms/send-sms.html).
// Off until the env vars are set; the business turns the daily run on/off in the admin (meta key `autoRemind`).
//
//   SMS_USER    the 019 username (as received by mail when the account was opened)
//   SMS_TOKEN   an API token: 019 site → הגדרות → ניהול Token API → יצירת טוקן חדש (shown once)
//   SMS_SENDER  the sender name the client sees: 2–11 English letters or digits, e.g. "DebyMenachem" is 12, too long → "DebyM"
//   SMS_TEST=1  send to 019's test address: the same answer as a real send, but nothing goes out and nothing is charged
//
// Manual reminders stay on WhatsApp ("תזכורות למחר" in the calendar); this module only does the automatic ones.
import { fmtDateHe, fmtTime } from './core.js';

const SIGN = 'דבי';

const API = 'https://019sms.co.il/api';

export function smsSender() {
  const s = String(process.env.SMS_SENDER || '').trim();
  return /^[A-Za-z0-9]{2,11}$/.test(s) ? s : '';
}
export const smsConfigured = () => !!(process.env.SMS_USER && process.env.SMS_TOKEN && smsSender());

/** 0521234567 from 052-1234567 / 972521234567 / +972 52 123 4567 (019 takes 05XXXXXXXX). */
export const localPhone = (p) => '0' + String(p || '').replace(/\D/g, '').replace(/^972/, '').replace(/^0/, '');
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';

/** The reminder text: short, because Hebrew SMS is billed every ~67 characters. */
export function smsText(a, link) {
  return `היי ${firstName(a.name)}, תזכורת: מחר, ${fmtDateHe(a.date)}, בשעה ${fmtTime(a.startMin)} יש לך ${a.serviceName}.\n` +
    `לאישור הגעה, הזזה או ביטול: ${link}\n${SIGN}`;
}

/** Sends one SMS. Returns { ok, id } or { ok:false, error }. Never throws. */
export async function sendSms(phone, text) {
  if (!smsConfigured()) return { ok: false, error: 'not_configured' };
  const body = {
    sms: {
      user: { username: process.env.SMS_USER },
      source: smsSender(),
      destinations: { phone: [{ _: localPhone(phone) }] },
      message: String(text).slice(0, 1000)
    }
  };
  try {
    const res = await fetch(process.env.SMS_TEST === '1' ? API + '/test' : API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.SMS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || Number(data?.status) !== 0) {
      const msg = data?.message || 'http ' + res.status;
      console.error('[sms]', res.status, data?.status, msg);
      return { ok: false, error: String(msg).slice(0, 200) };
    }
    return { ok: true, id: data.shipment_id || null };
  } catch (e) {
    console.error('[sms]', e.message);
    return { ok: false, error: 'net' };
  }
}
