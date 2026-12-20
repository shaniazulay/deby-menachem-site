// Pure booking logic (no I/O). Shared by the API, the local dev server and the tests.
// Times: a date is 'YYYY-MM-DD' (Israel calendar date), a time is minutes from midnight (540 = 09:00).

import crypto from 'node:crypto';

export const TZ = 'Asia/Jerusalem';

/** Who the system speaks for. Debi is the default; another business replaces it once at start-up with applyBrand(). */
export const BRAND = { name: 'דבי מנחם', sign: 'דבי', voucherPrefix: 'DEBI' };
/** Replaces the business identity, default texts, hours and treatments in place (used by the Cloudflare build, one business per Worker). */
export function applyBrand(b) {
  if (!b || typeof b !== 'object') return;
  for (const k of ['name', 'sign', 'voucherPrefix']) if (typeof b[k] === 'string' && b[k]) BRAND[k] = b[k];
  BRAND.voucherPrefix = BRAND.voucherPrefix.toUpperCase().replace(/[^A-Z]/g, '') || 'GIFT';
  if (b.texts) Object.assign(DEFAULT_CONFIG.texts, b.texts);
  if (Array.isArray(b.hours) && b.hours.length === 7) DEFAULT_CONFIG.hours = b.hours;
  if (Array.isArray(b.services) && b.services.length) DEFAULT_SERVICES.splice(0, DEFAULT_SERVICES.length, ...b.services);
}

export const DEFAULT_CONFIG = {
  // Start times per weekday, 0 = Sunday … 6 = Saturday. Empty = closed.
  // PLACEHOLDER until Debi confirms her real hours (spec §12.2).
  hours: [
    [540, 600, 660, 960, 1020, 1080, 1140],
    [540, 600, 660, 960, 1020, 1080, 1140],
    [540, 600, 660, 960, 1020, 1080, 1140],
    [540, 600, 660, 960, 1020, 1080, 1140],
    [540, 600, 660, 960, 1020, 1080, 1140],
    [],
    []
  ],
  horizonDays: 60,
  minLeadMin: 180,
  cancelWindowH: 24,
  maxFuturePerPhone: 2,
  texts: {
    address: 'הרב בוסקילה 10, מגדל העמק',
    prep: 'מומלץ להגיע בבגדים נוחים, ולא מיד אחרי ארוחה כבדה. את כל השאר – מגבות, שמנים וכל מה שצריך – אני מכינה מראש.',
    policy: 'אפשר לבטל או להזיז את התור דרך הקישור האישי עד 24 שעות לפני הטיפול. בפחות מזה – רק מולי בוואטסאפ.'
  }
};

export const DEFAULT_SERVICES = [
  { id: 'reflex', name: 'רפלקסולוגיה', durationMin: 60, price: 250, active: true, sort: 1,
    blurb: 'לחיצות מדויקות על נקודות בכפות הרגליים, שמסייעות להפיג מתחים ולהחזיר תחושה של איזון.',
    image: 'svc-reflex.webp', note: 'בהריון – חשוב לעדכן אותי מראש, כדי שאתאים את הטיפול לשלב שבו את נמצאת.' },
  { id: 'massage', name: 'עיסוי משולב', durationMin: 60, price: 250, active: true, sort: 2,
    blurb: 'כמה טכניקות עיסוי בטיפול אחד – לרוגע, לשחרור שרירים ולתחושת זרימה בגוף.',
    image: 'svc-massage.webp', note: 'יש פציעה, ניתוח לאחרונה או כאב מסוים? ספרי לי כשנפגש, ונתאים את העיסוי.' },
  { id: 'stones', name: 'אבנים חמות', durationMin: 60, price: 250, active: true, sort: 3,
    blurb: 'אבני בזלת מחוממות לאורך הגוף, שהחום שלהן חודר לעומק השרירים ומשחרר מתחים עמוקים.',
    image: 'svc-stones.webp', note: 'לא מומלץ בהריון, עם לחץ דם גבוה או בעיות בכלי הדם. רגישה לחום? ספרי לי מראש.' },
  { id: 'cupping', name: 'כוסות רוח', durationMin: 60, price: 250, active: true, sort: 4,
    blurb: 'שיטה מסורתית להקלה על כאבי שרירים, לשחרור נקודות תפוסות ולשיפור זרימת הדם.',
    image: 'svc-cupping.webp', note: 'לא מומלץ בהריון, על עור פגוע או עם נטילת מדללי דם. אחרי הטיפול ייתכנו סימנים עגולים על העור לכמה ימים.' }
];

/* ---------------- dates & times ---------------- */

const pad = (n) => String(n).padStart(2, '0');

/** Current Israel date and minute of day. */
export function nowIL(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

export function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const dayNum = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);
export const addDays = (s, n) => new Date((dayNum(s) + n) * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a, b) => dayNum(b) - dayNum(a);
export const weekday = (s) => new Date(s + 'T00:00:00Z').getUTCDay();
export const fmtTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

/** Minutes from `now` until (date, startMin). Negative = in the past. */
export function minutesUntil(now, date, startMin) {
  return daysBetween(now.date, date) * 1440 + startMin - now.min;
}

/** UTC Date for an Israel wall-clock time (handles DST). */
export function ilToUtc(date, min) {
  const guess = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), Math.floor(min / 60), min % 60);
  // Start from UTC+2 and correct by formatting the result back in Israel time (UTC+2 / UTC+3).
  let t = guess - 2 * 3600000;
  for (let i = 0; i < 3; i++) {
    const p = nowIL(new Date(t));
    const diff = daysBetween(p.date, date) * 1440 + (min - p.min);
    if (diff === 0) break;
    t += diff * 60000;
  }
  return new Date(t);
}

const HE_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
export function fmtDateHe(s) {
  return `יום ${HE_DAYS[weekday(s)]}, ${Number(s.slice(8, 10))} ב${HE_MONTHS[Number(s.slice(5, 7)) - 1]}`;
}

/* ---------------- availability ---------------- */

const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;

/**
 * Free start times per date.
 * @returns {Record<string, number[]>} only dates inside [from, to]
 */
export function computeAvailability({ config, durationMin, from, to, blocks = [], extras = [], appointments = [], now, ignoreId = null }) {
  const out = {};
  const last = addDays(now.date, config.horizonDays);
  const start = from < now.date ? now.date : from;
  const end = to > last ? last : to;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const candidates = new Set(config.hours[weekday(d)] || []);
    for (const x of extras) if (x.date === d) candidates.add(x.startMin);
    const busy = appointments.filter((a) => a.date === d && a.status === 'confirmed' && a.id !== ignoreId);
    const dayBlocks = blocks.filter((b) => b.dateFrom <= d && d <= b.dateTo);
    const free = [...candidates].sort((a, b) => a - b).filter((s) => {
      const e = s + durationMin;
      if (e > 1440) return false;
      if (minutesUntil(now, d, s) < config.minLeadMin) return false;
      if (dayBlocks.some((b) => b.startMin == null || overlaps(s, e, b.startMin, b.endMin))) return false;
      if (busy.some((a) => overlaps(s, e, a.startMin, a.startMin + a.durationMin))) return false;
      return true;
    });
    out[d] = free;
  }
  return out;
}

/* ---------------- validation ---------------- */

export function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('972')) d = '0' + d.slice(3);
  return /^05\d{8}$/.test(d) ? d : null;
}
export const fmtPhone = (p) => `${p.slice(0, 3)}-${p.slice(3)}`;

export function cleanName(raw) {
  const s = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const letters = (s.match(/\p{L}/gu) || []).length;
  return letters >= 2 ? s : null;
}

export function normalizeVoucher(raw) {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!s) return '';
  const p = BRAND.voucherPrefix;
  const body = s.startsWith(p) ? s.slice(p.length) : s;
  return /^[A-Z0-9]{4,8}$/.test(body) ? `${p}-${body}` : null;
}

/** Why a voucher can't be used now: null = OK, 'voucher' = missing/used/expired/cancelled, 'voucher_service' = for another treatment. */
export function voucherProblem(v, serviceId, today) {
  if (!v || v.status !== 'active' || (v.expiresOn && v.expiresOn < today)) return 'voucher';
  if (v.serviceId && v.serviceId !== serviceId) return 'voucher_service';
  return null;
}

/* ---------------- tokens ---------------- */

export const newToken = () => crypto.randomBytes(24).toString('base64url');
export function newVoucherCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
  const b = crypto.randomBytes(6);
  return BRAND.voucherPrefix + '-' + [...b].map((x) => abc[x % abc.length]).join('');
}
export const ipHash = (ip, salt) => crypto.createHash('sha256').update(`${salt}|${ip}|${nowIL().date}`).digest('hex').slice(0, 32);

/* ---------------- public shapes ---------------- */

export function canSelfChange(appt, config, now) {
  return appt.status === 'confirmed' && minutesUntil(now, appt.date, appt.startMin) >= config.cancelWindowH * 60;
}

export function publicAppointment(a, config, now) {
  return {
    token: a.token, serviceId: a.serviceId, serviceName: a.serviceName, date: a.date, startMin: a.startMin,
    durationMin: a.durationMin, price: a.price, voucher: !!a.voucherCode, name: a.name, status: a.status,
    canChange: canSelfChange(a, config, now), past: minutesUntil(now, a.date, a.startMin) < 0
  };
}

/** Arrival confirmations live in meta 'arrivals' as { [apptId]: { at, date, startMin } }.
 *  A mark only counts for the time it was given for – after a move the client is asked again. */
export function arrivedAt(map, a) {
  const m = map?.[a.id];
  return m && m.date === a.date && m.startMin === a.startMin ? m.at : null;
}

/** A treatment picture: a file under assets/img/, or a small photo the owner uploaded (kept as a data: URL). Anything else → null. */
export function cleanServiceImage(v) {
  const s = String(v || '');
  if (/^[\w-]+(\/[\w-]+)?\.(webp|jpe?g|png|svg)$/i.test(s)) return s;
  if (s.length <= 160000 && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(s)) return s;
  return null;
}

/** One line per client (by phone) out of a list of appointments: visits that took place, what she paid, last visit and next one.
 *  The name is the one on her latest appointment. Cancelled appointments don't count. */
export function summarizeClients(appointments, now) {
  const past = (a) => a.date < now.date || (a.date === now.date && a.startMin + a.durationMin <= now.min);
  const by = new Map();
  for (const a of [...appointments].sort((x, y) => (x.date === y.date ? x.startMin - y.startMin : x.date < y.date ? -1 : 1))) {
    if (!a.phone) continue;
    let c = by.get(a.phone);
    if (!c) by.set(a.phone, c = { phone: a.phone, name: a.name, visits: 0, total: 0, noShows: 0, first: null, last: null, next: null });
    c.name = a.name;
    if (a.status === 'no_show') c.noShows++;
    if (a.status !== 'confirmed') continue;
    if (past(a)) { c.visits++; c.total += a.price || 0; c.first = c.first || a.date; c.last = a.date; }
    else if (!c.next) c.next = { date: a.date, startMin: a.startMin, serviceName: a.serviceName };
  }
  return [...by.values()];
}

export function publicServices(services) {
  return services.filter((s) => s.active).sort((a, b) => a.sort - b.sort)
    .map(({ id, name, durationMin, price, blurb, image, note }) => ({ id, name, durationMin, price, blurb, image, note }));
}
