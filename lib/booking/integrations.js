// Optional outside services. Each one is skipped silently when its env vars are missing,
// and a failure never breaks a booking (it is logged only).

import crypto from 'node:crypto';
import { ilToUtc, fmtDateHe, fmtTime, fmtPhone } from './core.js';

/* ---------------- Google Calendar (service account) ---------------- */
let tokenCache = { value: null, exp: 0 };

async function googleToken() {
  const email = process.env.GOOGLE_SA_EMAIL;
  const key = (process.env.GOOGLE_SA_KEY || '').replace(/\\n/g, '\n');
  if (!email || !key || !process.env.GOOGLE_CALENDAR_ID) return null;
  if (tokenCache.value && Date.now() < tokenCache.exp) return tokenCache.value;
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({
    iss: email, scope: 'https://www.googleapis.com/auth/calendar.events',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  })}`;
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(key).toString('base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${sig}` })
  });
  if (!res.ok) throw new Error('google token ' + res.status);
  const j = await res.json();
  tokenCache = { value: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
  return j.access_token;
}

function eventBody(a, link) {
  const start = ilToUtc(a.date, a.startMin);
  const end = new Date(start.getTime() + a.durationMin * 60000);
  return {
    summary: `${a.serviceName} · ${a.name}`,
    description: [`טלפון: ${fmtPhone(a.phone)}`, a.voucherCode ? `שובר: ${a.voucherCode}` : `מחיר: ₪${a.price ?? ''}`,
      a.note ? `הערה: ${a.note}` : '', link ? `קישור לתור: ${link}` : ''].filter(Boolean).join('\n'),
    start: { dateTime: start.toISOString(), timeZone: 'Asia/Jerusalem' },
    end: { dateTime: end.toISOString(), timeZone: 'Asia/Jerusalem' }
  };
}

/** Creates, updates or deletes the event for an appointment. Returns the event id (or null). */
export async function syncCalendar(a, link) {
  try {
    const token = await googleToken();
    if (!token) return a.gcalEventId || null;
    const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(process.env.GOOGLE_CALENDAR_ID)}/events`;
    const h = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    if (a.status !== 'confirmed') {
      if (a.gcalEventId) await fetch(`${base}/${a.gcalEventId}`, { method: 'DELETE', headers: h });
      return null;
    }
    const url = a.gcalEventId ? `${base}/${a.gcalEventId}` : base;
    const res = await fetch(url, { method: a.gcalEventId ? 'PUT' : 'POST', headers: h, body: JSON.stringify(eventBody(a, link)) });
    if (!res.ok) throw new Error('calendar ' + res.status);
    return (await res.json()).id;
  } catch (e) {
    console.error('[calendar]', e.message);
    return a.gcalEventId || null;
  }
}

/* ---------------- e-mail to Debi (Resend) ---------------- */
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function notifyDebi(kind, a, link) {
  const key = process.env.RESEND_API_KEY, to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return;
  const title = { new: 'תור חדש', cancel: 'תור בוטל', move: 'תור הוזז' }[kind] || 'עדכון תור';
  const when = `${fmtDateHe(a.date)} · ${fmtTime(a.startMin)}`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || 'Booking <onboarding@resend.dev>',
        to: [to],
        subject: `${title}: ${a.serviceName} · ${when}`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6">
          <h2 style="margin:0 0 8px">${esc(title)}</h2>
          <p><b>${esc(a.serviceName)}</b><br>${esc(when)}<br>${esc(a.name)} · <a href="tel:${esc(a.phone)}">${esc(fmtPhone(a.phone))}</a>
          ${a.voucherCode ? `<br>שובר מתנה: ${esc(a.voucherCode)}` : ''}</p>
          ${link ? `<p><a href="${esc(link)}">לעמוד התור</a></p>` : ''}</div>`
      })
    });
    if (!res.ok) throw new Error('resend ' + res.status);
  } catch (e) {
    console.error('[notify]', e.message);
  }
}
