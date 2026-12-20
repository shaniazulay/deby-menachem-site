// Small request/response helpers that work the same on Vercel and on the local dev server.

import crypto from 'node:crypto';

export function send(res, status, data, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
}
export const fail = (res, status, error, extra = {}) => send(res, status, { ok: false, error, ...extra });

export function query(req) {
  return req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 200000) break; }
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}

export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (String(host).startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
export const apptLink = (req, token) => `${siteUrl(req)}/booking/tor/?id=${token}`;

/** Same-origin check for state-changing requests (CSRF defence in addition to SameSite cookies). */
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser clients; cookies are SameSite=Strict anyway
  try { return new URL(origin).host === (req.headers['x-forwarded-host'] || req.headers.host); } catch { return false; }
}

/* ---------------- admin session (signed, stateless cookie) ---------------- */
const COOKIE = 'dm_admin';
const secret = () => process.env.ADMIN_SECRET || '';
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

export function adminConfigured() { return !!(process.env.ADMIN_PASSWORD && secret().length >= 32); }

export function checkPassword(pw) {
  const a = crypto.createHash('sha256').update(String(pw || '')).digest();
  const b = crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD || '').digest();
  return adminConfigured() && crypto.timingSafeEqual(a, b);
}

export function sessionCookie(req) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14; // 14 days
  const v = `${exp}`;
  const secure = siteUrl(req).startsWith('https') ? '; Secure' : '';
  return `${COOKIE}=${v}.${sign(v)}; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=${14 * 86400}${secure}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=0`;

export function isAdmin(req) {
  if (!adminConfigured()) return false;
  const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [v, s] = m[1].split('.');
  if (!v || !s || Number(v) < Date.now()) return false;
  const good = sign(v);
  return s.length === good.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(good));
}
