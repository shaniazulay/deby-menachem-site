// Data access. Two interchangeable backends with the same methods:
//  - Supabase (production): PostgREST over fetch with the service key, server side only.
//  - JSON file (local development only): .data/booking-dev.json
// Errors with .code === 'SLOT_TAKEN' mean the (date, start) slot is already booked.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DEFAULT_CONFIG, DEFAULT_SERVICES } from './core.js';

export class SlotTaken extends Error { constructor() { super('slot taken'); this.code = 'SLOT_TAKEN'; } }
/** Another live appointment already holds this voucher code (DB index appointments_voucher_unique). */
export class VoucherTaken extends Error { constructor() { super('voucher taken'); this.code = 'VOUCHER_TAKEN'; } }

/* ---------- field mapping (camelCase <-> snake_case) ---------- */
const APPT = { id: 'id', token: 'token', serviceId: 'service_id', serviceName: 'service_name', date: 'date', startMin: 'start_min',
  durationMin: 'duration_min', name: 'name', phone: 'phone', voucherCode: 'voucher_code', price: 'price', status: 'status',
  source: 'source', note: 'note', gcalEventId: 'gcal_event_id', createdAt: 'created_at', cancelledAt: 'cancelled_at' };
const SERVICE = { id: 'id', name: 'name', durationMin: 'duration_min', price: 'price', active: 'active', sort: 'sort', blurb: 'blurb', image: 'image', note: 'note' };
const BLOCK = { id: 'id', dateFrom: 'date_from', dateTo: 'date_to', startMin: 'start_min', endMin: 'end_min', note: 'note' };
const EXTRA = { id: 'id', date: 'date', startMin: 'start_min' };
const VOUCHER = { code: 'code', serviceId: 'service_id', recipient: 'recipient', note: 'note', expiresOn: 'expires_on', status: 'status',
  appointmentId: 'appointment_id', createdAt: 'created_at', redeemedAt: 'redeemed_at' };

const toRow = (map, o) => Object.fromEntries(Object.entries(o).filter(([k]) => k in map).map(([k, v]) => [map[k], v]));
const fromRow = (map, r) => { const inv = {}; for (const [k, v] of Object.entries(map)) inv[v] = k; return Object.fromEntries(Object.entries(r).filter(([k]) => k in inv).map(([k, v]) => [inv[k], v])); };

/* =================== Supabase =================== */
function supabaseStore(url, key) {
  const base = url.replace(/\/$/, '') + '/rest/v1/';
  async function req(method, pathQ, body, prefer) {
    const res = await fetch(base + pathQ, {
      method,
      headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      if ((res.status === 409 || data?.code === '23505') && /voucher/i.test(data?.message || text)) throw new VoucherTaken();
      if (res.status === 409 || data?.code === '23505') throw new SlotTaken();
      const e = new Error(`supabase ${res.status}: ${data?.message || text}`); e.status = res.status; throw e;
    }
    return { data, res };
  }
  const q = encodeURIComponent;
  const list = async (table, map, query) => (await req('GET', `${table}?${query}`)).data.map((r) => fromRow(map, r));

  return {
    kind: 'supabase',
    async getConfig() {
      const { data } = await req('GET', 'settings?key=eq.config&select=value');
      return { ...DEFAULT_CONFIG, ...(data[0]?.value || {}), texts: { ...DEFAULT_CONFIG.texts, ...(data[0]?.value?.texts || {}) } };
    },
    async saveConfig(cfg) { await req('POST', 'settings?on_conflict=key', { key: 'config', value: cfg }, 'resolution=merge-duplicates'); },
    /* reminder marks: { [appointmentId]: { at, date } } kept in settings so no schema change is needed */
    async getReminders() { const { data } = await req('GET', 'settings?key=eq.reminders&select=value'); return data[0]?.value || {}; },
    async saveReminders(map) { await req('POST', 'settings?on_conflict=key', { key: 'reminders', value: map }, 'resolution=merge-duplicates'); },
    /* small admin values (e.g. when Debi last looked at new bookings) */
    async getMeta(k) { const { data } = await req('GET', `settings?key=eq.${q('meta_' + k)}&select=value`); return data[0]?.value ?? null; },
    async saveMeta(k, v) { await req('POST', 'settings?on_conflict=key', { key: 'meta_' + k, value: v }, 'resolution=merge-duplicates'); },
    /** online bookings created after `since` (ISO), newest first */
    listCreatedSince: (since) => list('appointments', APPT, `select=*&source=eq.customer&created_at=gt.${q(since)}&order=created_at.desc&limit=30`),
    async listServices() {
      const rows = await list('services', SERVICE, 'select=*&order=sort');
      return rows.length ? rows : DEFAULT_SERVICES;
    },
    async saveService(s) { await req('POST', 'services?on_conflict=id', toRow(SERVICE, s), 'resolution=merge-duplicates'); },
    /** Writes the whole list (used the first time the table is still empty and the built-in treatments are shown). */
    async seedServices(all) {
      if ((await req('GET', 'services?select=id&limit=1')).data.length) return;
      await req('POST', 'services?on_conflict=id', all.map((s) => toRow(SERVICE, s)), 'resolution=merge-duplicates');
    },
    async deleteService(id) { await req('DELETE', `services?id=eq.${q(id)}`); },
    listBlocks: (fromDate) => list('blocks', BLOCK, `select=*&date_to=gte.${q(fromDate)}&order=date_from`),
    async addBlock(b) { return fromRow(BLOCK, (await req('POST', 'blocks', toRow(BLOCK, b), 'return=representation')).data[0]); },
    async removeBlock(id) { await req('DELETE', `blocks?id=eq.${q(id)}`); },
    listExtras: (fromDate) => list('extra_slots', EXTRA, `select=*&date=gte.${q(fromDate)}&order=date,start_min`),
    async addExtra(x) { return fromRow(EXTRA, (await req('POST', 'extra_slots', toRow(EXTRA, x), 'return=representation')).data[0]); },
    async removeExtra(id) { await req('DELETE', `extra_slots?id=eq.${q(id)}`); },
    listAppointments: (from, to) => list('appointments', APPT, `select=*&date=gte.${q(from)}&date=lte.${q(to)}&order=date,start_min`),
    async getByToken(token) { return (await list('appointments', APPT, `select=*&token=eq.${q(token)}`))[0] || null; },
    async getById(id) { return (await list('appointments', APPT, `select=*&id=eq.${q(id)}`))[0] || null; },
    async futureByPhone(phone, fromDate) {
      return list('appointments', APPT, `select=*&phone=eq.${q(phone)}&status=eq.confirmed&date=gte.${q(fromDate)}`);
    },
    async insertAppointment(a) { return fromRow(APPT, (await req('POST', 'appointments', toRow(APPT, a), 'return=representation')).data[0]); },
    async updateAppointment(id, patch) {
      return fromRow(APPT, (await req('PATCH', `appointments?id=eq.${q(id)}`, toRow(APPT, patch), 'return=representation')).data[0]);
    },
    async getVoucher(code) { return (await list('vouchers', VOUCHER, `select=*&code=eq.${q(code)}`))[0] || null; },
    listVouchers: () => list('vouchers', VOUCHER, 'select=*&order=created_at.desc'),
    async insertVoucher(v) { await req('POST', 'vouchers', toRow(VOUCHER, v)); },
    async updateVoucher(code, patch) { await req('PATCH', `vouchers?code=eq.${q(code)}`, toRow(VOUCHER, patch)); },
    /** Atomically mark an active voucher as redeemed. Returns false if it was not active. */
    async claimVoucher(code, appointmentId) {
      const { data } = await req('PATCH', `vouchers?code=eq.${q(code)}&status=eq.active`,
        { status: 'redeemed', appointment_id: appointmentId, redeemed_at: new Date().toISOString() }, 'return=representation');
      return data.length === 1;
    },
    /** Give a voucher back (appointment cancelled) – only if it is still redeemed by THIS appointment. */
    async releaseVoucher(code, appointmentId) {
      const { data } = await req('PATCH', `vouchers?code=eq.${q(code)}&status=eq.redeemed&appointment_id=eq.${q(appointmentId)}`,
        { status: 'active', appointment_id: null, redeemed_at: null }, 'return=representation');
      return data.length === 1;
    },
    /** Counts hits for `key` in the last `ms` without recording one. */
    async countHits(key, ms = 86400000) {
      const since = new Date(Date.now() - ms).toISOString();
      const { res } = await req('GET', `rate_hits?select=key&key=eq.${q(key)}&at=gte.${q(since)}`, undefined, 'count=exact');
      return Number((res.headers.get('content-range') || '*/0').split('/')[1]) || 0;
    },
    /** Counts hits for `key` in the last 24h and records this one. */
    async hit(key) {
      const since = new Date(Date.now() - 86400000).toISOString();
      const { res } = await req('GET', `rate_hits?select=key&key=eq.${q(key)}&at=gte.${q(since)}`, undefined, 'count=exact');
      const n = Number((res.headers.get('content-range') || '*/0').split('/')[1]) || 0;
      await req('POST', 'rate_hits', { key });
      return n + 1;
    },
    async cleanup(today) {
      await req('DELETE', `rate_hits?at=lt.${q(new Date(Date.now() - 86400000).toISOString())}`);
      await req('PATCH', `vouchers?status=eq.active&expires_on=lt.${q(today)}`, { status: 'expired' });
    }
  };
}

/* =================== JSON file (dev) =================== */
function fileStore(file) {
  const empty = () => ({ config: null, services: [], blocks: [], extras: [], appointments: [], vouchers: [], hits: [] });
  const load = () => { try { return { ...empty(), ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { return empty(); } };
  const save = (db) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(db, null, 2)); };
  const tx = (fn) => { const db = load(); const r = fn(db); save(db); return r; };
  const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
  // same rule as the DB index appointments_voucher_unique: one live appointment per voucher code
  const vclash = (db, a, selfId) => !!a.voucherCode && a.status !== 'cancelled' &&
    db.appointments.some((b) => b.id !== selfId && b.status !== 'cancelled' && b.voucherCode === a.voucherCode);
  const clash = (db, a, selfId) => a.status === 'confirmed' &&
    db.appointments.some((b) => b.id !== selfId && b.status === 'confirmed' && b.date === a.date && b.startMin === a.startMin);

  return {
    kind: 'file',
    async getConfig() { const c = load().config || {}; return { ...DEFAULT_CONFIG, ...c, texts: { ...DEFAULT_CONFIG.texts, ...(c.texts || {}) } }; },
    async saveConfig(cfg) { tx((db) => { db.config = cfg; }); },
    async getReminders() { return clone(load().reminders || {}); },
    async saveReminders(map) { tx((db) => { db.reminders = map; }); },
    async getMeta(k) { return clone((load().meta || {})[k] ?? null); },
    async saveMeta(k, v) { tx((db) => { db.meta = { ...(db.meta || {}), [k]: v }; }); },
    async listCreatedSince(since) {
      return clone(load().appointments.filter((a) => a.source === 'customer' && a.createdAt > since)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 30));
    },
    async listServices() { const s = load().services; return clone(s.length ? s : DEFAULT_SERVICES); },
    async saveService(s) {
      tx((db) => {
        if (!db.services.length) db.services = clone(DEFAULT_SERVICES);
        const i = db.services.findIndex((x) => x.id === s.id);
        if (i >= 0) db.services[i] = { ...db.services[i], ...s }; else db.services.push(s);
      });
    },
    async seedServices(all) { tx((db) => { if (!db.services.length) db.services = clone(all); }); },
    async deleteService(id) { tx((db) => { db.services = db.services.filter((x) => x.id !== id); }); },
    async listBlocks(fromDate) { return load().blocks.filter((b) => b.dateTo >= fromDate).sort((a, b) => a.dateFrom.localeCompare(b.dateFrom)); },
    async addBlock(b) { const row = { id: crypto.randomUUID(), ...b }; tx((db) => { db.blocks.push(row); }); return clone(row); },
    async removeBlock(id) { tx((db) => { db.blocks = db.blocks.filter((b) => b.id !== id); }); },
    async listExtras(fromDate) { return load().extras.filter((x) => x.date >= fromDate); },
    async addExtra(x) { const row = { id: crypto.randomUUID(), ...x }; tx((db) => { db.extras.push(row); }); return clone(row); },
    async removeExtra(id) { tx((db) => { db.extras = db.extras.filter((x) => x.id !== id); }); },
    async listAppointments(from, to) {
      return clone(load().appointments.filter((a) => a.date >= from && a.date <= to)
        .sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin));
    },
    async getByToken(token) { return clone(load().appointments.find((a) => a.token === token) || null); },
    async getById(id) { return clone(load().appointments.find((a) => a.id === id) || null); },
    async futureByPhone(phone, fromDate) { return clone(load().appointments.filter((a) => a.phone === phone && a.status === 'confirmed' && a.date >= fromDate)); },
    async insertAppointment(a) {
      return tx((db) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...a };
        if (clash(db, row)) throw new SlotTaken();
        if (vclash(db, row)) throw new VoucherTaken();
        db.appointments.push(row); return clone(row);
      });
    },
    async updateAppointment(id, patch) {
      return tx((db) => {
        const i = db.appointments.findIndex((a) => a.id === id);
        const next = { ...db.appointments[i], ...patch };
        if (clash(db, next, id)) throw new SlotTaken();
        if (vclash(db, next, id)) throw new VoucherTaken();
        db.appointments[i] = next; return clone(next);
      });
    },
    async getVoucher(code) { return clone(load().vouchers.find((v) => v.code === code) || null); },
    async listVouchers() { return clone([...load().vouchers].reverse()); },
    async insertVoucher(v) { tx((db) => { db.vouchers.push({ createdAt: new Date().toISOString(), ...v }); }); },
    async updateVoucher(code, patch) { tx((db) => { const v = db.vouchers.find((x) => x.code === code); if (v) Object.assign(v, patch); }); },
    async claimVoucher(code, appointmentId) {
      return tx((db) => {
        const v = db.vouchers.find((x) => x.code === code && x.status === 'active');
        if (!v) return false;
        Object.assign(v, { status: 'redeemed', appointmentId, redeemedAt: new Date().toISOString() }); return true;
      });
    },
    async releaseVoucher(code, appointmentId) {
      return tx((db) => {
        const v = db.vouchers.find((x) => x.code === code && x.status === 'redeemed' && x.appointmentId === appointmentId);
        if (!v) return false;
        Object.assign(v, { status: 'active', appointmentId: null, redeemedAt: null }); return true;
      });
    },
    async countHits(key, ms = 86400000) { const since = Date.now() - ms; return load().hits.filter((h) => h.key === key && h.at >= since).length; },
    async hit(key) {
      return tx((db) => {
        const since = Date.now() - 86400000;
        db.hits = db.hits.filter((h) => h.at >= since);
        db.hits.push({ key, at: Date.now() });
        return db.hits.filter((h) => h.key === key).length;
      });
    },
    async cleanup(today) {
      tx((db) => {
        db.hits = db.hits.filter((h) => h.at >= Date.now() - 86400000);
        for (const v of db.vouchers) if (v.status === 'active' && v.expiresOn && v.expiresOn < today) v.status = 'expired';
      });
    }
  };
}

let cached;
export function getStore() {
  if (cached) return cached;
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY, VERCEL } = process.env;
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) cached = supabaseStore(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  else if (VERCEL) throw Object.assign(new Error('Supabase is not configured'), { status: 503 });
  else cached = fileStore(process.env.BOOKING_DEV_DB || path.resolve('.data/booking-dev.json'));
  return cached;
}
