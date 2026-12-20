// Cloudflare Workers entry. Runs the same /api/* handlers as Vercel (api/*.js) through a small
// Node-style request/response adapter, with Cloudflare D1 as the database (binding DB).
// Everything that is not /api/* is a static file served by Workers Assets (see wrangler.toml).
import brandData from './brand.generated.json';
import { applyBrand } from '../lib/booking/core.js';
import { useD1 } from '../lib/booking/store.js';
import { nowIL } from '../lib/booking/core.js';
import { runAutoReminders } from '../lib/booking/whatsapp.js';
import admin from '../api/admin.js';
import appointment from '../api/appointment.js';
import availability from '../api/availability.js';
import book from '../api/book.js';
import cron from '../api/cron.js';
import services from '../api/services.js';

// One business per Worker: its name, default texts and treatments (written by scripts/build-cf.mjs; empty = Debi).
applyBrand(brandData);

const routes = { admin, appointment, availability, book, cron, services };
const MAX_BODY = 200000;
const REMIND_CRON = '0 15 * * *';

/** The handlers read settings from process.env; make sure every text variable / secret is there. */
function syncEnv(env) {
  for (const [k, v] of Object.entries(env)) if (typeof v === 'string') process.env[k] = v;
}

const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
});

async function runHandler(handler, request) {
  const url = new URL(request.url);
  const headers = {};
  request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
  // Never trust forwarding headers sent by the client: the host and the client address come from Cloudflare.
  delete headers['x-forwarded-host'];
  headers.host = url.host;
  headers['x-forwarded-proto'] = url.protocol.replace(':', '');
  headers['x-forwarded-for'] = request.headers.get('cf-connecting-ip') || '';

  let text = '';
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return json(413, { ok: false, error: 'too_large' });
    text = (await request.text()).slice(0, MAX_BODY);
  }
  const req = { method: request.method, url: url.pathname + url.search, headers, body: text || '{}', socket: {} };

  const out = new Headers({ 'X-Robots-Tag': 'noindex' });
  let done;
  const finished = new Promise((resolve) => { done = resolve; });
  const res = {
    statusCode: 200,
    setHeader(k, v) { out.delete(k); for (const x of Array.isArray(v) ? v : [v]) out.append(k, String(x)); },
    getHeader: (k) => out.get(k),
    end(payload = '') { done(payload); }
  };
  await handler(req, res);
  const payload = await finished;
  return new Response(payload, { status: res.statusCode, headers: out });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/([a-z-]+)$/);
    if (!m) return env.ASSETS.fetch(request);
    const handler = routes[m[1]];
    if (!handler) return json(404, { ok: false, error: 'not_found' });
    if (!env.DB) return json(503, { ok: false, error: 'not_configured' });
    try {
      syncEnv(env);
      useD1(env.DB);
      return await runHandler(handler, request);
    } catch (e) {
      console.error(e);
      return json(500, { ok: false, error: 'server' });
    }
  },

  // Cron Triggers (wrangler.toml): 03:00 UTC housekeeping, 15:00 UTC WhatsApp reminders for tomorrow.
  async scheduled(event, env) {
    syncEnv(env);
    const store = useD1(env.DB);
    if (event.cron === REMIND_CRON) {
      const site = String(env.SITE_URL || '').replace(/\/$/, '');
      if (!site) { console.error('[cron] SITE_URL is not set, reminders skipped'); return; }
      const r = await runAutoReminders(store, nowIL(), (a) => `${site}/booking/tor/?id=${a.token}`);
      console.log('[cron] reminders', JSON.stringify(r));
      return;
    }
    await store.cleanup(nowIL().date);
  }
};
