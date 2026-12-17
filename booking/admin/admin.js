/* דבי מנחם – admin (upcoming list, week view, manual bookings, blocks, hours, treatments, vouchers). Mobile first. */
(function () {
  'use strict';
  var app = document.getElementById('ad-app');
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var V_STATUS = { active: 'פעיל', redeemed: 'מומש', expired: 'פג תוקף', cancelled: 'בוטל' };
  var A_STATUS = { confirmed: 'מאושר', cancelled: 'בוטל', no_show: 'לא הגיעה' };
  var ERR = { auth: 'צריך להתחבר מחדש', password: 'הסיסמה לא נכונה', rate: 'יותר מדי ניסיונות. נסי שוב מחר.', taken: 'השעה הזאת כבר תפוסה', fields: 'חסר או לא תקין באחד השדות', voucher: 'השובר לא תקין או לא פעיל', notfound: 'התור לא נמצא – אולי כבר שונה. רענני את העמוד.', not_configured: 'ממשק הניהול עוד לא הוגדר (חסרה סיסמה בהגדרות השרת)', net: 'אין חיבור לאינטרנט', server: 'משהו השתבש. נסי שוב.' };
  var TABS = [['cal', 'יומן'], ['blocks', 'חסימות וחופשות'], ['hours', 'שעות והגדרות'], ['services', 'טיפולים'], ['vouchers', 'שוברים']];

  var S = {
    tab: tabFromHash(), view: 'list', range: 'upcoming', q: '', showCancelled: false,
    week: null, today: null, nowMin: 0, settings: null, appts: [], dirty: false, newVoucher: null, vq: '', vstatus: 'active'
  };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function toMin(v) { var p = String(v || '').split(':'); return p.length === 2 && p[0] !== '' && p[1] !== '' ? +p[0] * 60 + +p[1] : NaN; }
  function addDays(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dow(s) { return new Date(s + 'T00:00:00Z').getUTCDay(); }
  function dateHe(s) { return 'יום ' + DAYS[dow(s)] + ', ' + +s.slice(8, 10) + ' ב' + MONTHS[+s.slice(5, 7) - 1]; }
  function dShort(s) { return +s.slice(8, 10) + '.' + +s.slice(5, 7); }
  function dFull(s) { return dShort(s) + '.' + s.slice(2, 4); }
  function phoneFmt(p) { return p ? p.slice(0, 3) + '-' + p.slice(3) : ''; }
  function wa(phone, text) { return 'https://wa.me/972' + String(phone).replace(/^0/, '') + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function first(name) { return String(name || '').split(' ')[0]; }
  function tabFromHash() { var h = location.hash.slice(1); return TABS.some(function (t) { return t[0] === h; }) ? h : 'cal'; }
  function relDay(d) { return d === S.today ? 'היום' : d === addDays(S.today, 1) ? 'מחר' : ''; }
  function isPast(a) { return a.date < S.today || (a.date === S.today && a.startMin + a.durationMin <= S.nowMin); }
  function main() { return document.getElementById('ad-main'); }
  function setMain(html) { main().innerHTML = html; }
  function loading() { setMain('<p class="ad-loading" role="status">טוענת…</p>'); }

  function api(action, body) {
    return fetch('/api/admin', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: action }, body))
    }).then(parse, netErr).then(authCheck);
  }
  function get(action, q) {
    return fetch('/api/admin?' + new URLSearchParams(Object.assign({ action: action }, q || {})), { credentials: 'same-origin' })
      .then(parse, netErr).then(authCheck);
  }
  function parse(r) { return r.json().catch(function () { return { ok: false, error: 'server' }; }); }
  function netErr() { return { ok: false, error: 'net' }; }
  function authCheck(r) { if (!r.ok && r.error === 'auth') login(); return r; }
  function errMsg(r) { return ERR[r.error] || ERR.server; }
  function failView(r, retry) {
    if (r.error === 'auth') return;
    setMain('<div class="ad-card ad-fail"><p class="ad-msg">' + esc(errMsg(r)) + '</p><button class="ad-btn" type="button" id="retry">לנסות שוב</button></div>');
    document.getElementById('retry').onclick = retry;
  }

  function toast(msg) {
    var old = document.querySelector('.ad-toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'ad-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }

  /* dialog(title, innerHTML, onSubmit, opts) – onSubmit returns an error string (stays open) or nothing (closes). */
  function dialog(title, inner, onSubmit, opts) {
    opts = opts || {};
    var d = document.createElement('dialog');
    d.innerHTML = '<h2>' + esc(title) + '</h2><form method="dialog" novalidate>' + inner +
      '<p class="ad-msg" role="alert"></p><div class="ad-row ad-dlg-btns">' +
      (opts.noOk ? '' : '<button class="ad-btn' + (opts.danger ? ' danger-solid' : '') + '" value="ok">' + esc(opts.ok || 'שמירה') + '</button>') +
      '<button class="ad-btn ghost" value="cancel" formnovalidate>' + esc(opts.cancel || 'ביטול') + '</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form');
    f.addEventListener('submit', function (e) {
      if (e.submitter && e.submitter.value === 'cancel') return;
      e.preventDefault();
      var bad = f.querySelector(':invalid');
      if (bad) { f.querySelector('.ad-msg').textContent = ERR.fields; bad.focus(); return; }
      var btn = f.querySelector('[value="ok"]'); if (btn) btn.disabled = true;
      Promise.resolve(onSubmit(f)).then(function (err) {
        if (btn) btn.disabled = false;
        if (err) f.querySelector('.ad-msg').textContent = err; else d.close();
      });
    });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
    return d;
  }
  function confirmDialog(title, text, okLabel, danger) {
    return new Promise(function (resolve) {
      var done = false;
      var d = dialog(title, '<p class="ad-dlg-text">' + esc(text) + '</p>', function () { done = true; resolve(true); }, { ok: okLabel, cancel: 'חזרה', danger: danger });
      d.addEventListener('close', function () { if (!done) resolve(false); });
    });
  }

  /* ---------- login ---------- */
  function login() {
    app.innerHTML = '<div class="ad-login"><img src="../../assets/img/logo.webp" alt="דבי מנחם"><h1 class="bk-aside-title">ניהול תורים</h1>' +
      '<form id="lf"><div><label for="pw">סיסמה</label><input id="pw" type="password" autocomplete="current-password" required></div>' +
      '<p class="ad-msg" role="alert"></p><button class="ad-btn pink">כניסה</button></form></div>';
    var f = document.getElementById('lf');
    f.pw.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.pw.value) { f.querySelector('.ad-msg').textContent = 'צריך להקליד סיסמה'; return; }
      var b = f.querySelector('button'); b.disabled = true;
      api('login', { password: f.pw.value }).then(function (r) {
        b.disabled = false;
        if (r.ok) shell(); else f.querySelector('.ad-msg').textContent = errMsg(r);
      });
    });
  }

  /* ---------- shell ---------- */
  function shell() {
    app.innerHTML = '<header class="ad-top"><a href="../../" class="ad-logo"><img src="../../assets/img/logo.webp" alt="דבי מנחם – לאתר"></a><h1>ניהול תורים</h1>' +
      '<a class="ad-btn ghost sm" href="../" target="_blank" rel="noopener">עמוד הזימון ↗</a>' +
      '<button class="ad-btn ghost sm" type="button" id="logout">יציאה</button></header>' +
      '<nav class="ad-tabs" aria-label="אזורי הניהול">' + TABS.map(function (t) {
        return '<button type="button" data-tab="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</button>';
      }).join('') + '</nav><main class="ad-main" id="ad-main" tabindex="-1"></main>';
    document.getElementById('logout').onclick = function () { guard().then(function (go) { if (go) api('logout', {}).then(login); }); };
    app.querySelector('.ad-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === S.tab) return;
      guard().then(function (go) {
        if (!go) return;
        S.tab = b.dataset.tab;
        history.replaceState(null, '', '#' + S.tab);
        app.querySelectorAll('[data-tab]').forEach(function (x) { if (x === b) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
        b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
        route();
      });
    });
    var cur = app.querySelector('[aria-current="page"]'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    route();
  }
  /* unsaved hours/settings → ask before leaving the tab */
  function guard() {
    if (!S.dirty) return Promise.resolve(true);
    return confirmDialog('יש שינויים שלא נשמרו', 'השינויים בשעות או בהגדרות עוד לא נשמרו. לצאת בלי לשמור?', 'לצאת בלי לשמור', true)
      .then(function (go) { if (go) S.dirty = false; return go; });
  }
  window.addEventListener('beforeunload', function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  function route() {
    var m = main(), n = m.cloneNode(false); m.replaceWith(n);
    S.dirty = false;
    loading();
    ({ cal: cal, blocks: blocks, hours: hours, services: services, vouchers: vouchers })[S.tab]();
  }
  function loadSettings(force) {
    if (S.settings && !force) return Promise.resolve(S.settings);
    return get('settings').then(function (r) { if (r.ok) { S.settings = r; S.today = r.today; } return r; });
  }

  /* ---------- calendar: upcoming list + week ---------- */
  function cal() {
    if (!S.today) return loadSettings().then(function (r) { if (r.ok) cal(); else failView(r, cal); });
    var q;
    if (S.view === 'week') {
      if (!S.week && S.today) S.week = addDays(S.today, -dow(S.today));
      q = S.week ? { from: S.week, to: addDays(S.week, 6) } : {};
    } else {
      q = S.today ? (S.range === 'past' ? { from: addDays(S.today, -60), to: addDays(S.today, -1) } : { from: S.today, to: addDays(S.today, 120) }) : {};
    }
    Promise.all([get('appointments', q), loadSettings()]).then(function (res) {
      var r = res[0];
      if (!r.ok) return failView(r, cal);
      S.today = r.today; S.nowMin = r.nowMin || 0;
      if (S.view === 'week' && !S.week) { S.week = addDays(S.today, -dow(S.today)); return cal(); }
      S.appts = r.appointments.slice().sort(function (a, b) { return a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1; });
      if (S.range === 'past' && S.view === 'list') S.appts.reverse();
      drawCal();
    });
  }

  function drawCal() {
    var bar = '<div class="ad-bar"><div class="ad-seg" role="group" aria-label="תצוגה">' +
      '<button type="button" data-view="list" aria-pressed="' + (S.view === 'list') + '">רשימה</button>' +
      '<button type="button" data-view="week" aria-pressed="' + (S.view === 'week') + '">לפי שבוע</button></div>' +
      '<button class="ad-btn pink" type="button" id="new-appt">+ תור ידני</button></div>';
    setMain(bar + '<div id="cal-body"></div>');
    if (S.view === 'week') drawWeek(); else drawList();
  }

  function drawList() {
    var conf = S.appts.filter(function (a) { return a.status === 'confirmed'; });
    var todayN = conf.filter(function (a) { return a.date === S.today; }).length;
    var weekN = conf.filter(function (a) { return a.date >= S.today && a.date <= addDays(S.today, 6); }).length;
    var next = conf.filter(function (a) { return !isPast(a); })[0];
    var html = '';
    if (S.range === 'upcoming') {
      html += '<div class="ad-stats"><div><b>' + todayN + '</b><span>היום</span></div><div><b>' + weekN + '</b><span>ב-7 הימים הקרובים</span></div>' +
        '<div class="next"><span>התור הבא</span><b>' + (next ? esc(first(next.name)) + ' · ' + (relDay(next.date) || dShort(next.date)) + ' ' + tm(next.startMin) : '—') + '</b></div></div>';
    }
    html += '<div class="ad-filters"><input type="search" id="q" placeholder="חיפוש לפי שם או טלפון" aria-label="חיפוש לפי שם או טלפון" value="' + esc(S.q) + '">' +
      '<select id="range" aria-label="טווח"><option value="upcoming"' + (S.range === 'upcoming' ? ' selected' : '') + '>תורים קרובים</option><option value="past"' + (S.range === 'past' ? ' selected' : '') + '>60 הימים שעברו</option></select>' +
      '<label class="ad-check"><input type="checkbox" id="showc"' + (S.showCancelled ? ' checked' : '') + '> להציג מבוטלים</label></div><div id="list-body"></div>';
    document.getElementById('cal-body').innerHTML = html;
    var qi = document.getElementById('q');
    qi.oninput = function () { S.q = qi.value; drawListBody(); };
    document.getElementById('range').onchange = function (e) { S.range = e.target.value; loading(); cal(); };
    document.getElementById('showc').onchange = function (e) { S.showCancelled = e.target.checked; drawListBody(); };
    drawListBody();
  }
  function drawListBody() {
    var q = S.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    var list = S.appts.filter(function (a) {
      if (!S.showCancelled && a.status === 'cancelled') return false;
      if (!q) return true;
      return a.name.toLowerCase().indexOf(q) > -1 || (qd && a.phone.indexOf(qd.replace(/^972/, '0')) > -1);
    });
    var html = '', last = '';
    list.forEach(function (a) {
      if (a.date !== last) {
        if (last) html += '</section>';
        var rel = relDay(a.date);
        html += '<section class="ad-day' + (a.date === S.today ? ' today' : '') + '"><h3>' + esc(dateHe(a.date)) + (rel ? ' <span class="rel">' + rel + '</span>' : '') + '</h3>';
        last = a.date;
      }
      html += apptCard(a);
    });
    if (last) html += '</section>';
    document.getElementById('list-body').innerHTML = html || '<p class="ad-empty ad-empty-big">' +
      (q ? 'לא נמצאו תורים שמתאימים לחיפוש.' : S.range === 'past' ? 'אין תורים ב-60 הימים שעברו.' : 'אין תורים קרובים. ברגע שתיקבע פגישה היא תופיע כאן.') + '</p>';
  }

  function drawWeek() {
    var html = '<div class="ad-week"><button class="ad-btn ghost sm" type="button" data-w="-7" aria-label="שבוע קודם">→</button><strong>' +
      dShort(S.week) + ' – ' + dShort(addDays(S.week, 6)) + '</strong><button class="ad-btn ghost sm" type="button" data-w="7" aria-label="שבוע הבא">←</button></div>' +
      '<div class="ad-row ad-week-tools"><button class="ad-btn ghost sm" type="button" data-w="0">השבוע</button>' +
      '<label class="ad-jump">מעבר לתאריך <input type="date" id="jump" value="' + S.week + '"></label></div>';
    html += weekGrid();
    document.getElementById('cal-body').innerHTML = html;
    document.getElementById('jump').onchange = function (e) { if (!e.target.value) return; S.week = addDays(e.target.value, -dow(e.target.value)); loading(); cal(); };
    var wrap = document.querySelector('.ad-grid-wrap'), th = wrap && wrap.querySelector('th.today');
    if (th) wrap.scrollLeft = 0, th.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  /* weekly timetable: rows = start times, columns = days. taken = red, free = green, blocked/closed = gray */
  function weekGrid() {
    var cfg = S.settings && S.settings.config, blocksL = (S.settings && S.settings.blocks) || [], extras = (S.settings && S.settings.extras) || [];
    var slotLen = 60, days = [], rows = {};
    for (var i = 0; i < 7; i++) days.push(addDays(S.week, i));
    var live = S.appts.filter(function (a) { return a.status !== 'cancelled'; });
    days.forEach(function (d) { ((cfg && cfg.hours[dow(d)]) || []).forEach(function (m) { rows[m] = 1; }); });
    extras.forEach(function (x) { if (days.indexOf(x.date) > -1) rows[x.startMin] = 1; });
    live.forEach(function (a) { rows[a.startMin] = 1; });
    var mins = Object.keys(rows).map(Number).sort(function (x, y) { return x - y; });
    if (!mins.length) return '<p class="ad-empty ad-empty-big">אין שעות פתוחות ואין תורים בשבוע הזה.</p>';
    function isOpen(d, m) { return ((cfg && cfg.hours[dow(d)]) || []).indexOf(m) > -1 || extras.some(function (x) { return x.date === d && x.startMin === m; }); }
    function blockedAt(d, m) { return blocksL.some(function (b) { return d >= b.dateFrom && d <= b.dateTo && (b.startMin == null || (m < b.endMin && m + slotLen > b.startMin)); }); }
    var html = '<div class="ad-legend"><span class="free">פנוי – לחיצה קובעת תור</span><span class="taken">תפוס</span><span class="off">חסום / סגור</span></div>' +
      '<div class="ad-grid-wrap"><table class="ad-grid"><thead><tr><th class="tcol" scope="col">שעה</th>' + days.map(function (d) {
        var rel = relDay(d);
        return '<th scope="col"' + (d === S.today ? ' class="today"' : '') + '><b>' + DAYS[dow(d)] + '</b><span>' + dShort(d) + (rel ? ' · ' + rel : '') + '</span></th>';
      }).join('') + '</tr></thead><tbody>';
    mins.forEach(function (m) {
      html += '<tr><th class="tcol" scope="row">' + tm(m) + '</th>';
      days.forEach(function (d) {
        var past = d < S.today || (d === S.today && m <= S.nowMin), cls = d === S.today ? ' today' : '';
        var here = live.filter(function (a) { return a.date === d && a.startMin === m; });
        if (here.length) {
          html += '<td class="' + cls + '">' + here.map(function (a) {
            return '<button type="button" class="ad-cell taken' + (a.status === 'no_show' ? ' noshow' : '') + (past ? ' past' : '') + '" data-appt="' + a.id + '"><b>' + esc(a.name) + '</b><span>' + esc(a.serviceName) + (a.durationMin !== 60 ? ' · ' + a.durationMin + ' דק׳' : '') + '</span>' + (a.status === 'no_show' ? '<span>לא הגיעה</span>' : '') + '</button>';
          }).join('') + '</td>';
          return;
        }
        var covered = live.some(function (a) { return a.date === d && a.status === 'confirmed' && a.startMin < m + slotLen && a.startMin + a.durationMin > m; });
        var open = isOpen(d, m), blocked = open && blockedAt(d, m);
        var cell;
        if (covered) cell = '<span class="ad-cell taken thin">תפוס</span>';
        else if (!open) cell = '<span class="ad-cell off" aria-label="סגור"></span>';
        else if (blocked) cell = '<span class="ad-cell off">חסום</span>';
        else if (past) cell = '<span class="ad-cell off past">עבר</span>';
        else cell = '<button type="button" class="ad-cell free" data-free="' + d + '|' + m + '" aria-label="פנוי – ' + esc(dateHe(d)) + ' ' + tm(m) + ', קביעת תור">פנוי</button>';
        html += '<td class="' + cls + '">' + cell + '</td>';
      });
      html += '</tr>';
    });
    return html + '</tbody></table></div>';
  }

  function apptDialog(a) {
    var d = dialog(a.name, '<div class="ad-dlg-appt">' + apptCard(a) + '</div>', function () {}, { noOk: true, cancel: 'סגירה' });
    d.querySelector('h2').textContent = dateHe(a.date) + ' · ' + tm(a.startMin);
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-op]'); if (!b) return;
      d.close(); runOp(b);
    });
  }

  function apptCard(a) {
    var past = isPast(a), conf = a.status === 'confirmed';
    var tags = (conf ? '' : '<span class="ad-tag red">' + A_STATUS[a.status] + '</span>') +
      (a.voucherCode ? '<span class="ad-tag pink">שובר ' + esc(a.voucherCode) + '</span>' : '') +
      (a.source === 'admin' ? '<span class="ad-tag">נקבע ידנית</span>' : '') +
      (a.price ? '<span class="ad-tag">₪' + a.price + '</span>' : '');
    var B = function (op, label, cls) { return '<button class="ad-btn sm ' + (cls || 'ghost') + '" type="button" data-op="' + op + '" data-id="' + a.id + '">' + label + '</button>'; };
    var prim = '', more = '';
    if (conf && !past) {
      prim = B('wa', 'וואטסאפ') + B('move', 'הזזה') + B('cancel', 'ביטול', 'danger');
      more = B('copy', 'העתקת הקישור של הלקוחה') + '<a class="ad-btn sm ghost" href="' + esc(a.link) + '" target="_blank" rel="noopener">פתיחת עמוד התור ↗</a>' + B('no_show', 'סימון "לא הגיעה"');
    } else if (conf && past) {
      prim = B('wa', 'וואטסאפ') + B('no_show', 'לא הגיעה');
      more = B('move', 'הזזה') + B('copy', 'העתקת הקישור');
    } else {
      prim = B('wa', 'וואטסאפ') + B('restore', 'החזרה למאושר');
    }
    return '<article class="ad-appt ' + a.status + (past ? ' past' : '') + '"><span class="tm">' + tm(a.startMin) + '<small>' + tm(a.startMin + a.durationMin) + '</small></span>' +
      '<div><p class="nm">' + esc(a.name) + ' · <a href="tel:' + esc(a.phone) + '" dir="ltr">' + phoneFmt(a.phone) + '</a></p>' +
      '<p class="sv">' + esc(a.serviceName) + (a.note ? ' · ' + esc(a.note) : '') + '</p>' + (tags ? '<div class="tags">' + tags + '</div>' : '') + '</div>' +
      '<div class="ops">' + prim + (more ? '<details class="ad-more"><summary class="ad-btn sm ghost">עוד</summary><div>' + more + '</div></details>' : '') + '</div></article>';
  }

  function serviceOptions(sel, withAny) {
    var list = (S.settings && S.settings.services) || [];
    return (withAny ? '<option value="">לבחירה (כל טיפול)</option>' : '') + list.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + (s.active ? '' : ' (כבוי)') + '</option>';
    }).join('');
  }

  function templates(a) {
    var when = dateHe(a.date) + ' בשעה ' + tm(a.startMin);
    var addr = S.settings ? S.settings.config.texts.address : '';
    if (a.status !== 'confirmed') return {
      'הודעה על ביטול': 'היי ' + first(a.name) + ', התור שלך ל' + a.serviceName + ' ב' + when + ' בוטל.\nאם תרצי לקבוע מועד אחר – אשמח 🌿\nדבי',
      'הודעה חופשית': ''
    };
    return {
      'אישור תור': 'היי ' + first(a.name) + ' 🌿\nהתור שלך נקבע: ' + a.serviceName + ', ' + when + '.\n📍 ' + addr + '\nכל הפרטים, והאפשרות להזיז או לבטל:\n' + a.link + '\nמחכה לך, דבי',
      'תזכורת ליום שלפני': 'היי ' + first(a.name) + ', רק מזכירה שמחר ב-' + tm(a.startMin) + ' יש לך ' + a.serviceName + ' אצלי 🌿\n📍 ' + addr + '\nאם משהו השתנה – כאן: ' + a.link,
      'שינוי מועד': 'היי ' + first(a.name) + ', עדכנתי את התור שלך ל' + when + '.\nהפרטים כאן: ' + a.link,
      'הודעה חופשית': ''
    };
  }
  function waMenu(a, title) {
    var t = templates(a);
    var inner = '<p class="ad-dlg-text">' + esc(a.name) + ' · <span dir="ltr">' + phoneFmt(a.phone) + '</span></p><div class="ad-wa">' + Object.keys(t).map(function (k) {
      return '<a class="ad-btn ghost" target="_blank" rel="noopener noreferrer" href="' + esc(wa(a.phone, t[k])) + '"' + (t[k] ? ' title="' + esc(t[k]) + '"' : '') + '>' + k + '</a>';
    }).join('') + '</div><p class="ad-hint">הקישור פותח וואטסאפ עם ההודעה מוכנה – אפשר לערוך לפני השליחה.</p>';
    var d = dialog(title || 'הודעה ל' + first(a.name), inner, function () {}, { noOk: true, cancel: 'סגירה' });
    d.querySelectorAll('.ad-wa a').forEach(function (l) { l.addEventListener('click', function () { setTimeout(function () { d.close(); }, 100); }); });
  }

  /* free-slot chips for a date (uses the public availability, so it respects hours, blocks and other bookings) */
  function slotPicker(f, getService, token) {
    var cache = {};
    var box = f.querySelector('.ad-slots');
    function draw() {
      var date = f.date.value, svc = getService();
      if (!date || !svc) { box.innerHTML = ''; return; }
      var key = svc + '|' + date.slice(0, 7);
      box.innerHTML = '<span class="ad-hint">בודקת שעות פנויות…</span>';
      (cache[key] || (cache[key] = fetch('/api/availability?' + new URLSearchParams({ service: svc, month: date.slice(0, 7), id: token || '' })).then(parse, netErr)))
        .then(function (r) {
          if (f.date.value !== date) return;
          var list = (r.ok && r.days[date]) || [];
          box.innerHTML = list.length
            ? '<span class="ad-hint">שעות פנויות – לחיצה בוחרת:</span><div class="ad-chips">' + list.map(function (m) {
                return '<button type="button" class="ad-chip pick' + (toMin(f.time.value) === m ? ' on' : '') + '" data-m="' + m + '">' + tm(m) + '</button>';
              }).join('') + '</div>'
            : '<span class="ad-hint">אין שעות פנויות לפי השעות הקבועות ביום הזה. אפשר להקליד שעה ידנית.</span>';
        });
    }
    box.addEventListener('click', function (e) {
      var c = e.target.closest('[data-m]'); if (!c) return;
      f.time.value = tm(+c.dataset.m);
      box.querySelectorAll('.pick').forEach(function (x) { x.classList.toggle('on', x === c); });
    });
    f.date.addEventListener('change', draw);
    f.time.addEventListener('input', function () { box.querySelectorAll('.pick').forEach(function (x) { x.classList.toggle('on', +x.dataset.m === toMin(f.time.value)); }); });
    if (f.svc) f.svc.addEventListener('change', draw);
    draw();
  }

  document.addEventListener('click', function (e) {
    var m = main(); if (!m || S.tab !== 'cal') return;
    var b = e.target.closest('button'); if (!b || !m.contains(b)) return;
    if (b.dataset.view) { if (S.view !== b.dataset.view) { S.view = b.dataset.view; loading(); cal(); } return; }
    if (b.dataset.w != null) { S.week = b.dataset.w === '0' ? addDays(S.today, -dow(S.today)) : addDays(S.week, +b.dataset.w); loading(); cal(); return; }
    if (b.id === 'new-appt') return newAppt();
    if (b.dataset.free) { var p = b.dataset.free.split('|'); return newAppt({ date: p[0], time: tm(+p[1]) }); }
    if (b.dataset.appt) { var ap = S.appts.filter(function (x) { return x.id === b.dataset.appt; })[0]; return ap && apptDialog(ap); }
    runOp(b);
  });

  function runOp(b) {
    if (!b.dataset.op) return;
    var det = b.closest('details'); if (det) det.open = false;
    var a = S.appts.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!a) return;
    var op = b.dataset.op;
    if (op === 'wa') return waMenu(a);
    if (op === 'copy') { navigator.clipboard.writeText(a.link).then(function () { toast('הקישור הועתק'); }, function () { toast('לא הצלחתי להעתיק'); }); return; }
    if (op === 'move') return moveAppt(a);
    if (op === 'cancel') {
      return confirmDialog('לבטל את התור?', a.name + ' · ' + a.serviceName + ' · ' + dateHe(a.date) + ' בשעה ' + tm(a.startMin) + '. השעה תתפנה לזימון' + (a.voucherCode ? ' והשובר יחזור להיות פעיל.' : '.'), 'כן, לבטל', true)
        .then(function (go) {
          if (!go) return;
          api('status', { id: a.id, status: 'cancelled' }).then(function (r) {
            if (!r.ok) return toast(errMsg(r));
            cal();
            waMenu(Object.assign({}, a, { status: 'cancelled' }), 'התור בוטל. לעדכן את ' + first(a.name) + '?');
          });
        });
    }
    var status = op === 'no_show' ? 'no_show' : 'confirmed';
    api('status', { id: a.id, status: status }).then(function (r) {
      if (!r.ok) return toast(errMsg(r));
      toast(status === 'no_show' ? 'סומן "לא הגיעה"' : 'התור חזר להיות מאושר'); cal();
    });
  }

  function moveAppt(a) {
    var d = dialog('הזזת התור של ' + first(a.name), '<p class="ad-dlg-text">' + esc(a.serviceName) + ' · כרגע: ' + esc(dateHe(a.date)) + ' ' + tm(a.startMin) + '</p>' +
      '<div class="ad-row"><div><label for="mv-d">תאריך חדש</label><input id="mv-d" name="date" type="date" required value="' + a.date + '"></div>' +
      '<div><label for="mv-t">שעה</label><input id="mv-t" name="time" type="time" step="300" required value="' + tm(a.startMin) + '"></div></div><div class="ad-slots"></div>', function (f) {
      var startMin = toMin(f.time.value);
      if (f.date.value === a.date && startMin === a.startMin) return 'זה המועד הנוכחי – בחרי מועד אחר';
      return api('move', { id: a.id, date: f.date.value, startMin: startMin }).then(function (r) {
        if (!r.ok) return errMsg(r);
        cal();
        waMenu(r.appointment ? Object.assign({}, a, r.appointment) : a, 'התור הוזז. לעדכן את ' + first(a.name) + '?');
      });
    }, { ok: 'שמירת המועד החדש' });
    slotPicker(d.querySelector('form'), function () { return a.serviceId; }, a.token);
  }

  function newAppt(pre) {
    pre = pre || {};
    loadSettings().then(function () {
      var d = dialog('תור ידני', '<div><label for="na-s">טיפול</label><select id="na-s" name="svc">' + serviceOptions() + '</select></div>' +
        '<div class="ad-row"><div><label for="na-d">תאריך</label><input id="na-d" name="date" type="date" required value="' + (pre.date || S.today) + '"></div>' +
        '<div><label for="na-t">שעה</label><input id="na-t" name="time" type="time" step="300" required value="' + (pre.time || '') + '"></div></div><div class="ad-slots"></div>' +
        '<div><label for="na-n">שם מלא</label><input id="na-n" name="name" required maxlength="60" autocomplete="off"></div>' +
        '<div><label for="na-p">טלפון נייד</label><input id="na-p" name="phone" type="tel" required dir="ltr" placeholder="050-1234567" pattern="[0-9\\s\\-+]{9,15}"></div>' +
        '<details class="ad-opt"><summary>שובר או הערה (לא חובה)</summary><div><label for="na-v">קוד שובר</label><input id="na-v" name="voucher" dir="ltr" placeholder="DEBI-XXXXXX"></div>' +
        '<div><label for="na-o">הערה</label><input id="na-o" name="note" maxlength="300"></div></details>', function (f) {
        return api('create', { serviceId: f.svc.value, date: f.date.value, startMin: toMin(f.time.value), name: f.name.value, phone: f.phone.value, voucher: f.voucher.value, note: f.note.value })
          .then(function (r) {
            if (!r.ok) return r.error === 'fields' ? 'בדקי שהשם מלא (לפחות 2 אותיות) והטלפון נייד תקין' : errMsg(r);
            if (S.view === 'week') S.week = addDays(f.date.value, -dow(f.date.value));
            cal();
            waMenu(r.appointment, 'התור נוסף. לשלוח אישור ל' + first(r.appointment.name) + '?');
          });
      }, { ok: 'קביעת התור' });
      var f = d.querySelector('form');
      slotPicker(f, function () { return f.svc.value; });
    });
  }

  /* ---------- blocks & extra slots ---------- */
  function blocks() {
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, blocks);
      var bl = r.blocks.map(function (b) {
        var when = b.dateFrom === b.dateTo ? dateHe(b.dateFrom) : dFull(b.dateFrom) + ' – ' + dFull(b.dateTo);
        var hrs = b.startMin == null ? 'כל היום' : tm(b.startMin) + '–' + tm(b.endMin);
        return '<div><span><b>' + esc(when) + '</b> · ' + hrs + (b.note ? ' · ' + esc(b.note) : '') + '</span><button class="ad-btn sm danger" type="button" data-rb="' + b.id + '">הסרה</button></div>';
      }).join('') || '<p class="ad-empty">אין חסימות קרובות</p>';
      var ex = r.extras.map(function (x) {
        return '<div><span><b>' + esc(dateHe(x.date)) + '</b> · ' + tm(x.startMin) + '</span><button class="ad-btn sm danger" type="button" data-rx="' + x.id + '">הסרה</button></div>';
      }).join('') || '<p class="ad-empty">אין שעות נוספות</p>';
      setMain(
        '<section class="ad-card"><h2>חסימה / חופשה</h2><p class="ad-hint">ימים או שעות שבהם לא יהיה אפשר לקבוע תור באתר. תורים שכבר נקבעו לא מתבטלים.</p>' +
        '<form id="bf" novalidate><div class="ad-row"><div><label for="b-f">מתאריך</label><input id="b-f" name="from" type="date" required min="' + r.today + '" value="' + r.today + '"></div>' +
        '<div><label for="b-t">עד תאריך (כולל)</label><input id="b-t" name="to" type="date" required min="' + r.today + '" value="' + r.today + '"></div></div>' +
        '<label class="ad-check" data-mt="10"><input type="checkbox" name="part"> רק חלק מהיום</label>' +
        '<div class="ad-row" data-mt="10" id="b-hours" hidden><div><label for="b-s">משעה</label><input id="b-s" name="s" type="time" step="300"></div><div><label for="b-e">עד שעה</label><input id="b-e" name="e" type="time" step="300"></div></div>' +
        '<div class="ad-row" data-mt="10"><div><label for="b-n">הערה (לעצמך)</label><input id="b-n" name="note" placeholder="חופשה, חג, סידורים…" maxlength="80"></div><button class="ad-btn">הוספת חסימה</button></div><p class="ad-msg" role="alert"></p></form>' +
        '<h3>חסימות קרובות</h3><div class="ad-list">' + bl + '</div></section>' +
        '<section class="ad-card"><h2>שעה נוספת חריגה</h2><p class="ad-hint">פותחת לזימון שעה שלא קיימת בשעות הקבועות, ביום מסוים.</p><form id="xf" class="ad-row" novalidate><div><label for="x-d">תאריך</label><input id="x-d" name="d" type="date" required min="' + r.today + '" value="' + r.today + '"></div>' +
        '<div><label for="x-t">שעה</label><input id="x-t" name="t" type="time" step="300" required></div><button class="ad-btn">הוספה</button></form>' +
        '<h3>שעות נוספות</h3><div class="ad-list">' + ex + '</div></section>');
      var bf = document.getElementById('bf'), msg = bf.querySelector('.ad-msg');
      bf.from.onchange = function () { bf.to.min = bf.from.value; if (!bf.to.value || bf.to.value < bf.from.value) bf.to.value = bf.from.value; };
      bf.part.onchange = function () { document.getElementById('b-hours').hidden = !bf.part.checked; };
      bf.onsubmit = function (e) {
        e.preventDefault(); msg.textContent = '';
        var part = bf.part.checked, s = toMin(bf.s.value), en = toMin(bf.e.value);
        if (!bf.from.value || !bf.to.value || bf.to.value < bf.from.value) { msg.textContent = 'תאריך הסיום צריך להיות אחרי תאריך ההתחלה'; return; }
        if (part && !(s >= 0 && en > s)) { msg.textContent = 'שעת הסיום צריכה להיות אחרי שעת ההתחלה'; return; }
        get('appointments', { from: bf.from.value, to: bf.to.value }).then(function (ar) {
          var hit = (ar.appointments || []).filter(function (a) { return a.status === 'confirmed' && (!part || (a.startMin < en && a.startMin + a.durationMin > s)); });
          return hit.length
            ? confirmDialog('יש תורים בטווח הזה', 'ב' + (bf.from.value === bf.to.value ? 'יום הזה' : 'טווח הזה') + ' יש ' + hit.length + ' תורים שכבר נקבעו (' + hit.map(function (a) { return first(a.name) + ' ' + dShort(a.date) + ' ' + tm(a.startMin); }).join(', ') + '). החסימה לא מבטלת אותם – צריך לבטל או להזיז אותם ביומן. להוסיף את החסימה?', 'להוסיף בכל זאת')
            : true;
        }).then(function (go) {
          if (!go) return;
          api('addBlock', { dateFrom: bf.from.value, dateTo: bf.to.value, startMin: part ? s : null, endMin: part ? en : null, note: bf.note.value })
            .then(function (x) { if (!x.ok) { msg.textContent = errMsg(x); return; } toast('החסימה נוספה'); blocks(); });
        });
      };
      var xf = document.getElementById('xf');
      xf.onsubmit = function (e) {
        e.preventDefault();
        if (!xf.d.value || isNaN(toMin(xf.t.value))) return toast('צריך לבחור תאריך ושעה');
        api('addExtra', { date: xf.d.value, startMin: toMin(xf.t.value) }).then(function (x) { toast(x.ok ? 'השעה נוספה' : errMsg(x)); if (x.ok) blocks(); });
      };
      main().querySelectorAll('[data-rb],[data-rx]').forEach(function (b) {
        b.onclick = function () {
          var label = b.closest('div').querySelector('span').textContent;
          confirmDialog(b.dataset.rb ? 'להסיר את החסימה?' : 'להסיר את השעה הנוספת?', label, 'הסרה', true).then(function (go) {
            if (!go) return;
            api(b.dataset.rb ? 'removeBlock' : 'removeExtra', { id: b.dataset.rb || b.dataset.rx }).then(function (x) { toast(x.ok ? 'הוסר' : errMsg(x)); blocks(); });
          });
        };
      });
    });
  }

  /* ---------- hours & settings ---------- */
  function hours() {
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, hours);
      var c = JSON.parse(JSON.stringify(r.config));
      function dirty(on) {
        S.dirty = on;
        var bar = document.getElementById('save-bar'); if (bar) bar.classList.toggle('on', on);
      }
      function drawHours() {
        document.getElementById('hours-box').innerHTML = c.hours.map(function (list, d) {
          return '<div class="d"><b>' + DAYS[d] + '</b><div class="ad-chips">' + (list.length ? list.map(function (m, i) {
            return '<span class="ad-chip">' + tm(m) + '<button type="button" aria-label="הסרת ' + tm(m) + ' מיום ' + DAYS[d] + '" data-del="' + d + ':' + i + '">×</button></span>';
          }).join('') : '<span class="ad-closed">סגור</span>') +
            '<span class="ad-chip-add"><input type="time" step="300" aria-label="שעה חדשה ליום ' + DAYS[d] + '" data-in="' + d + '"><button type="button" data-add="' + d + '" aria-label="הוספת השעה ליום ' + DAYS[d] + '">+</button></span></div></div>';
        }).join('');
      }
      setMain('<section class="ad-card"><h2>שעות התחלה קבועות</h2><p class="ad-hint">בכל יום – השעות שבהן אפשר להתחיל טיפול. יום בלי שעות = סגור. להוספה: בוחרים שעה ולוחצים +.</p><div class="ad-hours" id="hours-box"></div>' +
        '<div class="ad-row" data-mt="12"><button class="ad-btn ghost sm" type="button" id="copy-sun">העתקת השעות של יום ראשון לימים ב׳–ה׳</button></div></section>' +
        '<section class="ad-card"><h2>כללי זימון</h2><div class="ad-row">' +
        '<div><label for="hz">כמה ימים קדימה אפשר לקבוע</label><input id="hz" type="number" min="7" max="365" value="' + c.horizonDays + '"></div>' +
        '<div><label for="ml">לפחות כמה שעות לפני התור</label><input id="ml" type="number" min="0" max="48" step="0.5" value="' + c.minLeadMin / 60 + '"></div>' +
        '<div><label for="cw">ביטול/הזזה עצמית עד (שעות לפני)</label><input id="cw" type="number" min="0" max="168" value="' + c.cancelWindowH + '"></div>' +
        '<div><label for="mx">מקסימום תורים עתידיים לטלפון</label><input id="mx" type="number" min="1" max="20" value="' + c.maxFuturePerPhone + '"></div></div>' +
        '<h3>טקסטים בעמוד הזימון</h3><div><label for="t-address">כתובת</label><input id="t-address" maxlength="600" value="' + esc(c.texts.address) + '"></div>' +
        '<div data-mt="10"><label for="t-prep">לפני שמגיעים</label><textarea id="t-prep" maxlength="600">' + esc(c.texts.prep) + '</textarea></div>' +
        '<div data-mt="10"><label for="t-policy">מדיניות ביטול</label><textarea id="t-policy" maxlength="600">' + esc(c.texts.policy) + '</textarea></div></section>' +
        '<div class="ad-save-bar" id="save-bar"><span>יש שינויים שלא נשמרו</span><button class="ad-btn pink" type="button" id="save-cfg">שמירת השינויים</button></div>');
      drawHours();
      function addTime(d) {
        var inp = main().querySelector('[data-in="' + d + '"]'), m = toMin(inp.value);
        if (isNaN(m)) { toast('בחרי שעה ואז +'); inp.focus(); return; }
        if (c.hours[d].indexOf(m) > -1) { toast('השעה כבר קיימת'); return; }
        c.hours[d].push(m); c.hours[d].sort(function (x, y) { return x - y; });
        drawHours(); dirty(true);
        main().querySelector('[data-in="' + d + '"]').focus();
      }
      main().addEventListener('click', function (e) {
        var del = e.target.closest('[data-del]'), add = e.target.closest('[data-add]');
        if (del) { var p = del.dataset.del.split(':'); c.hours[+p[0]].splice(+p[1], 1); drawHours(); dirty(true); return; }
        if (add) return addTime(+add.dataset.add);
        if (e.target.id === 'copy-sun') { for (var d = 1; d <= 4; d++) c.hours[d] = c.hours[0].slice(); drawHours(); dirty(true); toast('הועתק – אל תשכחי לשמור'); return; }
        if (e.target.id === 'save-cfg') {
          var v = function (id) { return document.getElementById(id).value; };
          var nums = { horizonDays: +v('hz'), minLeadMin: Math.round(+v('ml') * 60), cancelWindowH: +v('cw'), maxFuturePerPhone: +v('mx') };
          if (!(nums.horizonDays >= 7 && nums.horizonDays <= 365) || !(nums.minLeadMin >= 0 && nums.minLeadMin <= 2880) || !(nums.cancelWindowH >= 0 && nums.cancelWindowH <= 168) || !(nums.maxFuturePerPhone >= 1 && nums.maxFuturePerPhone <= 20)) {
            toast('אחד המספרים בכללי הזימון מחוץ לטווח'); return;
          }
          e.target.disabled = true;
          api('config', { config: Object.assign({ hours: c.hours, texts: { address: v('t-address'), prep: v('t-prep'), policy: v('t-policy') } }, nums) }).then(function (x) {
            e.target.disabled = false;
            if (!x.ok) return toast(errMsg(x));
            S.settings = null; dirty(false); toast('נשמר ✓');
          });
        }
      });
      main().addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.in != null) { e.preventDefault(); addTime(+e.target.dataset.in); } });
      main().addEventListener('input', function (e) { if (e.target.dataset.in == null) dirty(true); });
    });
  }

  /* ---------- treatments ---------- */
  function services() {
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, services);
      setMain('<p class="ad-hint ad-hint-top">טיפול "כבוי" לא מופיע בעמוד הזימון. תורים שכבר נקבעו לא משתנים.</p>' + r.services.map(function (s) {
        return '<section class="ad-card"><h2>' + esc(s.name) + (s.active ? '' : ' <span class="ad-tag red">כבוי</span>') + '</h2><form data-svc="' + esc(s.id) + '"><div class="ad-row">' +
          '<div><label for="n-' + s.id + '">שם</label><input id="n-' + s.id + '" name="name" required maxlength="60" value="' + esc(s.name) + '"></div>' +
          '<div><label for="p-' + s.id + '">מחיר (₪)</label><input id="p-' + s.id + '" name="price" type="number" min="0" value="' + (s.price == null ? '' : s.price) + '"></div>' +
          '<div><label for="d-' + s.id + '">משך</label><select id="d-' + s.id + '" name="dur">' + [30, 45, 60, 75, 90, 120].map(function (m) { return '<option' + (m === s.durationMin ? ' selected' : '') + ' value="' + m + '">' + m + ' דק׳</option>'; }).join('') + '</select></div>' +
          '<div><label for="a-' + s.id + '">פתוח לזימון</label><select id="a-' + s.id + '" name="active"><option value="1"' + (s.active ? ' selected' : '') + '>כן</option><option value="0"' + (s.active ? '' : ' selected') + '>לא (כבוי)</option></select></div></div>' +
          '<div data-mt="10"><label for="o-' + s.id + '">הערה שמופיעה כשבוחרים את הטיפול</label><textarea id="o-' + s.id + '" name="note" maxlength="400">' + esc(s.note || '') + '</textarea></div>' +
          '<p data-mt="12"><button class="ad-btn" disabled>שמירה</button> <span class="ad-hint ad-unsaved" hidden>יש שינויים שלא נשמרו</span></p></form></section>';
      }).join(''));
      main().querySelectorAll('form[data-svc]').forEach(function (f) {
        var btn = f.querySelector('button'), flag = f.querySelector('.ad-unsaved');
        var mark = function () { btn.disabled = false; flag.hidden = false; S.dirty = true; };
        f.addEventListener('input', mark); f.addEventListener('change', mark);
        f.onsubmit = function (e) {
          e.preventDefault();
          if (!f.name.value.trim()) return toast('צריך שם לטיפול');
          btn.disabled = true;
          api('service', { service: { id: f.dataset.svc, name: f.name.value, price: f.price.value === '' ? null : +f.price.value, durationMin: +f.dur.value, active: f.active.value === '1', note: f.note.value } })
            .then(function (x) {
              if (!x.ok) { btn.disabled = false; return toast(errMsg(x)); }
              flag.hidden = true; S.settings = null;
              S.dirty = !!main().querySelector('.ad-unsaved:not([hidden])');
              toast('נשמר ✓');
              f.closest('section').querySelector('h2').innerHTML = esc(x.service.name) + (x.service.active ? '' : ' <span class="ad-tag red">כבוי</span>');
            });
        };
      });
    });
  }

  /* ---------- vouchers ---------- */
  function vouchers() {
    Promise.all([get('vouchers'), loadSettings()]).then(function (res) {
      var r = res[0]; if (!r.ok) return failView(r, vouchers);
      S.today = r.today;
      S.vouchers = r.vouchers; S.vnames = {}; r.services.forEach(function (s) { S.vnames[s.id] = s.name; });
      var nv = S.newVoucher; S.newVoucher = null;
      setMain('<section class="ad-card"><h2>שובר מתנה חדש</h2><form id="vf"><div class="ad-row">' +
        '<div><label for="v-s">טיפול</label><select id="v-s" name="svc">' + serviceOptions('', true) + '</select></div>' +
        '<div><label for="v-r">שם המקבלת</label><input id="v-r" name="rc" maxlength="60"></div>' +
        '<div><label for="v-e">בתוקף עד</label><input id="v-e" name="exp" type="date" min="' + r.today + '" value="' + addDays(r.today, 365) + '"></div></div>' +
        '<div data-mt="10"><label for="v-n">הערה פנימית (מי קנתה, איך שולם)</label><input id="v-n" name="note" maxlength="200"></div>' +
        '<p data-mt="12"><button class="ad-btn pink">יצירת קוד</button></p></form>' +
        (nv ? '<div class="ad-new-v" role="status"><p>נוצר הקוד <span class="ad-code">' + esc(nv.code) + '</span>' + (nv.recipient ? ' עבור ' + esc(nv.recipient) : '') + '</p>' +
          '<div class="ad-row" data-mt="8"><button class="ad-btn ghost sm" type="button" data-vcopy="' + esc(nv.code) + '">העתקת הודעה לשליחה</button><button class="ad-btn ghost sm" type="button" data-ccopy="' + esc(nv.code) + '">העתקת הקוד בלבד</button></div></div>' : '') +
        '</section><section class="ad-card"><h2>השוברים</h2><div class="ad-filters"><input type="search" id="vq" placeholder="חיפוש לפי קוד או שם" aria-label="חיפוש שוברים" value="' + esc(S.vq) + '">' +
        '<select id="vs" aria-label="סינון לפי מצב"><option value="active">פעילים</option><option value="all">הכול</option><option value="redeemed">מומשו</option><option value="expired">פג תוקף</option><option value="cancelled">בוטלו</option></select></div><div class="ad-list" id="vlist"></div></section>');
      document.getElementById('vs').value = S.vstatus;
      document.getElementById('vq').oninput = function (e) { S.vq = e.target.value; drawVouchers(); };
      document.getElementById('vs').onchange = function (e) { S.vstatus = e.target.value; drawVouchers(); };
      drawVouchers();
      var vf = document.getElementById('vf');
      vf.onsubmit = function (e) {
        e.preventDefault();
        var btn = vf.querySelector('button'); btn.disabled = true;
        api('voucher', { serviceId: vf.svc.value || null, recipient: vf.rc.value, expiresOn: vf.exp.value, note: vf.note.value }).then(function (x) {
          btn.disabled = false;
          if (!x.ok) return toast(errMsg(x));
          S.newVoucher = x.voucher; S.vstatus = 'active'; S.vq = '';
          toast('השובר נוצר'); vouchers();
        });
      };
      if (main().dataset.bound) return;
      main().dataset.bound = '1';
      main().addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.vcopy) return copy(voucherText(b.dataset.vcopy), 'ההודעה הועתקה');
        if (b.dataset.ccopy) return copy(b.dataset.ccopy, 'הקוד הועתק');
        if (b.dataset.vs) {
          var label = { redeemed: 'לסמן את השובר כמומש?', cancelled: 'לבטל את השובר?', active: 'להחזיר את השובר לפעיל?' }[b.dataset.vs];
          confirmDialog(label, b.dataset.code, 'כן', b.dataset.vs === 'cancelled').then(function (go) {
            if (go) api('voucherStatus', { code: b.dataset.code, status: b.dataset.vs }).then(function (x) { toast(x.ok ? 'עודכן' : errMsg(x)); vouchers(); });
          });
        }
      });
    });
  }
  function voucherText(code) {
    var v = (S.vouchers || []).filter(function (x) { return x.code === code; })[0] || {};
    return 'שובר מתנה' + (v.serviceId && S.vnames[v.serviceId] ? ' ל' + S.vnames[v.serviceId] : ' לטיפול') + ' אצל דבי מנחם 🌿' + (v.recipient ? '\nעבור: ' + v.recipient : '') +
      '\nקוד: ' + code + (v.expiresOn ? '\nבתוקף עד ' + dFull(v.expiresOn) : '') + '\nלקביעת התור: ' + location.origin + '/booking/ – בשלב הפרטים לוחצים "יש לי שובר מתנה".';
  }
  function copy(text, ok) { navigator.clipboard.writeText(text).then(function () { toast(ok); }, function () { toast('לא הצלחתי להעתיק'); }); }
  function drawVouchers() {
    var q = S.vq.trim().toLowerCase();
    var list = S.vouchers.filter(function (v) {
      if (S.vstatus !== 'all' && v.status !== S.vstatus) return false;
      return !q || v.code.toLowerCase().indexOf(q) > -1 || String(v.recipient || '').toLowerCase().indexOf(q) > -1 || String(v.note || '').toLowerCase().indexOf(q) > -1;
    });
    document.getElementById('vlist').innerHTML = list.map(function (v) {
      var ops = '<button class="ad-btn sm ghost" type="button" data-vcopy="' + esc(v.code) + '">העתקת הודעה</button>' + (v.status === 'active'
        ? '<button class="ad-btn sm ghost" type="button" data-vs="redeemed" data-code="' + esc(v.code) + '">מומש</button><button class="ad-btn sm danger" type="button" data-vs="cancelled" data-code="' + esc(v.code) + '">ביטול</button>'
        : v.status !== 'expired' ? '<button class="ad-btn sm ghost" type="button" data-vs="active" data-code="' + esc(v.code) + '">החזרה לפעיל</button>' : '');
      return '<div class="ad-v"><span><span class="ad-code">' + esc(v.code) + '</span> <span class="ad-tag ' + (v.status === 'active' ? '' : 'pink') + '">' + V_STATUS[v.status] + '</span><br>' +
        esc(v.serviceId ? S.vnames[v.serviceId] || v.serviceId : 'כל טיפול') + (v.recipient ? ' · ' + esc(v.recipient) : '') + ' · עד ' + (v.expiresOn ? dFull(v.expiresOn) : '—') +
        (v.note ? '<br><small>' + esc(v.note) + '</small>' : '') + '</span><span class="ops">' + ops + '</span></div>';
    }).join('') || '<p class="ad-empty">' + (S.vouchers.length ? 'אין שוברים שמתאימים לסינון.' : 'עוד אין שוברים.') + '</p>';
  }

  /* ---------- boot ---------- */
  get('me').then(function (r) {
    if (r.ok && r.admin) shell();
    else if (r.ok && !r.configured) app.innerHTML = '<div class="ad-login"><p class="ad-msg">' + ERR.not_configured + '</p></div>';
    else login();
  });
})();
