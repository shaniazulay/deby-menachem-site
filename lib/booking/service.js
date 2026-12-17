// Booking operations shared by the API handlers.

import { getStore } from './store.js';
import { computeAvailability, nowIL, addDays, isDate, minutesUntil } from './core.js';

/** Free start times for a service in [from, to]. */
export async function availability(serviceId, from, to, ignoreId = null) {
  const store = getStore();
  const now = nowIL();
  const [config, services] = await Promise.all([store.getConfig(), store.listServices()]);
  const service = services.find((s) => s.id === serviceId && s.active);
  if (!service) return { error: 'service' };
  const lo = from < now.date ? now.date : from;
  const hi = to;
  const [blocks, extras, appointments] = await Promise.all([
    store.listBlocks(lo), store.listExtras(lo), store.listAppointments(lo, hi)
  ]);
  const days = computeAvailability({ config, durationMin: service.durationMin, from: lo, to: hi, blocks, extras, appointments, now, ignoreId });
  return { config, service, days, now };
}

/** Is (date, startMin) bookable right now for this service? */
export async function slotIsFree(serviceId, date, startMin, ignoreId = null) {
  if (!isDate(date) || !Number.isInteger(startMin)) return { ok: false, error: 'slot' };
  const r = await availability(serviceId, date, date, ignoreId);
  if (r.error) return { ok: false, error: r.error };
  return { ok: (r.days[date] || []).includes(startMin), ...r };
}

export function monthRange(month, now, horizonDays) {
  // month = 'YYYY-MM'; clamp to [today, today + horizon]
  const first = /^\d{4}-\d{2}$/.test(month || '') ? `${month}-01` : now.date.slice(0, 8) + '01';
  const next = new Date(Date.UTC(+first.slice(0, 4), +first.slice(5, 7), 1)).toISOString().slice(0, 10);
  const last = addDays(next, -1);
  const max = addDays(now.date, horizonDays);
  return { from: first, to: last > max ? max : last };
}

export const isFuture = (a, now) => minutesUntil(now, a.date, a.startMin) >= 0;
