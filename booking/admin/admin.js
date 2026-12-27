/* דבי מנחם – admin (upcoming list, week view, manual bookings, blocks, hours, treatments, vouchers, income report, sharing free slots). Mobile first. */
(function () {
  'use strict';
  var app = document.getElementById('ad-app');
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var V_STATUS = { active: 'פעיל', redeemed: 'מומש', expired: 'פג תוקף', cancelled: 'בוטל' };
  var A_STATUS = { confirmed: 'מאושר', cancelled: 'בוטל', no_show: 'לא הגיעה' };
  var ERR = { auth: 'צריך להתחבר מחדש', password: 'הסיסמה לא נכונה', rate: 'יותר מדי ניסיונות עם סיסמה שגויה. נסי שוב בעוד שעה.', taken: 'השעה הזאת כבר תפוסה', fields: 'חסר או לא תקין באחד השדות', voucher: 'השובר לא תקין, כבר מומש או שפג תוקפו', voucher_service: 'השובר הזה מיועד לטיפול אחר', voucher_used: 'אי אפשר להחזיר את התור: השובר שלו כבר נוצל בתור אחר או שפג תוקפו. אפשר לקבוע תור חדש בלי שובר.', voucher_in_use: 'השובר רשום על תור פעיל. כדי לשחרר אותו – מבטלים את התור, והשובר חוזר להיות פעיל לבד.', notfound: 'התור לא נמצא – אולי כבר שונה. רענני את העמוד.', not_configured: 'ממשק הניהול עוד לא הוגדר (חסרה סיסמה בהגדרות השרת)', net: 'אין חיבור לאינטרנט', remind_not_configured: 'התזכורות האוטומטיות עוד לא מחוברות: חסרים פרטי חשבון ה-SMS בהגדרות השרת', remind_failed: 'ההודעה לא נשלחה', server: 'משהו השתבש. נסי שוב.' };
  var REMINDER_KEY = 'תזכורת ליום שלפני';
  /* [id, label, short label for the phone's bottom bar, icon path] */
  var TABS = [['cal', 'יומן', 'יומן', 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4'], ['clients', 'לקוחות', 'לקוחות', 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5'],
    ['services', 'טיפולים', 'טיפולים', 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'], ['vouchers', 'שוברי מתנה', 'שוברים', 'M4 8h16v4a2 2 0 0 0 0 4v0H4v0a2 2 0 0 0 0-4zM4 8v8M10 8v12'],
    ['report', 'הכנסות', 'הכנסות', 'M5 20V11M12 20V5M19 20v-6'], ['settings', 'הגדרות', 'הגדרות', 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4']];
  /* the inner screens of "settings": [title, one line] */
  var SETS = { hrs: ['שעות קבלה', 'שעות ההתחלה הקבועות לכל יום'], blocks: ['חסימות וחופשות', 'ימים ושעות שבהם אי אפשר לקבוע תור'], rules: ['כללי זימון', 'מה מותר ללקוחה לעשות לבד בעמוד הזימון'], texts: ['טקסטים ללקוחה', 'כתובת, הכנה ומדיניות'], wa: ['תזכורות אוטומטיות', 'SMS יום לפני התור. ידנית – בוואטסאפ'] };
  var DAYS_S = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  /* line icons in the stroke weight of the tab icons – replace the emoji that made the UI look generic */
  var ICONS = {
    plus: 'M12 5v14M5 12h14', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12', chev: 'M6 9l6 6l6-6', cam: 'M4 8h3l1.5-2h7L17 8h3v11H4zM12 11a3 3 0 1 0 0 6a3 3 0 1 0 0-6', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
    share: 'M4 10v4h3l6 4V6l-6 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
    unlock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 5.8-1.1', check: 'M5 12.5l4.5 4.5L19 7.5', chat: 'M4.5 19.5l1.2-3.6A7.5 7.5 0 1 1 8.4 18.6z',
    move: 'M7 7h11l-3-3M17 17H6l3 3', x: 'M6.5 6.5l11 11M17.5 6.5l-11 11', more: 'M6 12h.01M12 12h.01M18 12h.01',
    ext: 'M14 4h6v6M20 4l-8.5 8.5M18 14v6H4V6h6', out: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10', undo: 'M9 7L5 11l4 4M5 11h9.5a4.5 4.5 0 0 1 0 9H12',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', prev: 'M9 6l6 6-6 6', next: 'M15 6l-6 6 6 6',
    search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4', user: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0', eye: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
    copy: 'M9 9h10v11H9zM5 15V4h10', gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3.5-6-3-4.5 0M12 7c1.5-3.5 6-3 4.5 0',
    inbox: 'M4 13l2.2-8h11.6l2.2 8v6H4zM4 13h5l1 2h4l1-2h5', userx: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 20a6.5 6.5 0 0 1 13 0M17 8l4 4M21 8l-4 4',
    clock: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4l3 2', doc: 'M7 4h7l4 4v12H7zM14 4v4h4M10 12h5M10 16h5', sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', phone: 'M6 4h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 4 6a2 2 0 0 1 2-2z'
  };
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[n] + '"/></svg>'; }
  var SUBS = { clients: 'כל מי שקבעה תור או ביקרה', services: 'מה מוצג בעמוד הזימון – משכים ומחירים', vouchers: 'שוברי מתנה: יצירה, מעקב ומימוש', report: 'הכנסות, טיפולים ולקוחות לפי חודש', settings: 'שעות, חסימות, כללים וטקסטים' };

  var S = {
    tab: tabFromHash(), sub: hashParts()[1], cfilter: 'all', view: 'day', day: null, dstart: null, range: 'upcoming', q: '', showCancelled: false,
    week: null, month: null, blockMode: false, today: null, nowMin: 0, settings: null, appts: [], dirty: false, newVoucher: null, vq: '', vstatus: 'active'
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
  /* the automatic reminder goes out by SMS; manual ones always by WhatsApp */
  function autoVia(A) { return A && A.channel === 'wa' ? 'בוואטסאפ' : 'ב-SMS'; }
  function wa(phone, text) { return 'https://wa.me/972' + String(phone).replace(/^0/, '') + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function first(name) { return String(name || '').split(' ')[0]; }
  function money(n) { return '₪' + Number(n || 0).toLocaleString('he-IL'); }
  function nApp(n) { return n === 1 ? 'תור אחד' : n + ' תורים'; }
  function confirmed(a) { return a.status === 'confirmed'; }
  /* a steady colour per treatment (by its place in the treatments list), shared by the week grid and its legend */
  function svcClass(a) {
    var list = ((S.settings && S.settings.services) || []).slice().sort(function (x, y) { return x.sort - y.sort; }), i = -1;
    list.forEach(function (s, k) { if (s.id === a.serviceId) i = k; });
    if (i < 0) { i = 0; var n = String(a.serviceName || ''); for (var k = 0; k < n.length; k++) i = (i + n.charCodeAt(k)) % 6; }
    return 'sv' + (i % 6);
  }
  function refresh() { if (!document.getElementById('ad-main')) return; if (S.tab === 'cal') cal(); else if (S.tab === 'clients') { S.clients = null; clientsScreen(); } }
  /* #cal, #clients … and #settings/blocks; the old #blocks and #hours still open the right screen */
  function hashParts() {
    var h = location.hash.slice(1).split('/');
    if (h[0] === 'blocks') return ['settings', 'blocks'];
    if (h[0] === 'hours') return ['settings', 'hrs'];
    var t = TABS.some(function (x) { return x[0] === h[0]; }) ? h[0] : 'cal';
    return [t, t === 'settings' && SETS[h[1]] ? h[1] : ''];
  }
  function tabFromHash() { return hashParts()[0]; }
  function findAppt(id) { return (S.appts || []).concat(S.wk || [], S.xtra || []).filter(function (x) { return x.id === id; })[0]; }
  var UNDO = 'ביטול הפעולה';
  function relDay(d) { return d === S.today ? 'היום' : d === addDays(S.today, 1) ? 'מחר' : ''; }
  function isPast(a) { return a.date < S.today || (a.date === S.today && a.startMin + a.durationMin <= S.nowMin); }
  function main() { return document.getElementById('ad-main'); }
  function setMain(html) { main().innerHTML = html; }
  function loading() { setMain('<div class="ad-skel" role="status" aria-label="טוענת"><i></i><i></i><i></i><i></i></div>'); }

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

  /* toast(msg, act) – act = { label, fn } adds a button (e.g. undo) and keeps the toast longer */
  function toast(msg, act) {
    var acts = !act ? [] : Array.isArray(act) ? act : [act];
    var open = document.querySelectorAll('dialog[open]'), dl = open[open.length - 1];
    if (acts.length && dl) { dl.addEventListener('close', function () { setTimeout(function () { toast(msg, act); }, 80); }, { once: true }); return; }
    var old = document.querySelector('.ad-toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'ad-toast' + (acts.length ? ' act' : ''); t.setAttribute('role', 'status');
    var ok = /\s?✓$/.test(msg); msg = msg.replace(/\s?✓$/, '');
    if (ok) { t.classList.add('ok'); t.insertAdjacentHTML('afterbegin', ic('check')); }
    var sp = document.createElement('span'); sp.textContent = msg; t.appendChild(sp);
    acts.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x.label; b.onclick = function () { t.remove(); x.fn(); }; t.appendChild(b); });
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, acts.length ? 8000 : 2600);
  }

  /* dialog(title, innerHTML, onSubmit, opts) – onSubmit returns an error string (stays open) or nothing (closes). */
  function dialog(title, inner, onSubmit, opts) {
    opts = opts || {};
    var d = document.createElement('dialog');
    d.innerHTML = '<h2>' + esc(title) + '</h2><form method="dialog" novalidate>' + inner +
      '<p class="ad-msg" role="alert"></p><div class="ad-row ad-dlg-btns">' +
      (opts.noOk ? '' : '<button class="ad-btn' + (opts.danger ? ' danger-solid' : '') + '" value="ok">' + esc(opts.ok || 'שמירה') + '</button>') +
      (opts.alt ? '<button class="ad-btn ghost" value="' + esc(opts.alt.value) + '">' + esc(opts.alt.label) + '</button>' : '') + '<button class="ad-btn ghost" value="cancel" formnovalidate>' + esc(opts.cancel || 'ביטול') + '</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form');
    f.addEventListener('submit', function (e) {
      if (e.submitter && e.submitter.value === 'cancel') return;
      e.preventDefault();
      var bad = f.querySelector(':invalid');
      if (bad) { f.querySelector('.ad-msg').textContent = ERR.fields; bad.focus(); return; }
      var btn = f.querySelector('[value="ok"]'); if (btn) btn.disabled = true;
      Promise.resolve(onSubmit(f, e.submitter)).then(function (err) {
        if (btn) btn.disabled = false;
        if (err) f.querySelector('.ad-msg').textContent = err; else { d.close(); d.remove(); }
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
    app.innerHTML = '<div class="ad-login"><img src="../../assets/img/logo.webp" alt="דבי מנחם"><p class="ad-over">אזור אישי</p><h1>ניהול תורים</h1>' +
      '<form id="lf"><div><label for="pw">סיסמה</label><input id="pw" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" required></div>' +
      '<p class="ad-msg" role="alert"></p><button class="ad-btn pink">כניסה</button></form></div>';
    var f = document.getElementById('lf');
    f.pw.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.pw.value) { f.querySelector('.ad-msg').textContent = 'צריך להקליד סיסמה'; return; }
      var b = f.querySelector('button'); b.disabled = true;
      api('login', { password: f.pw.value.trim() }).then(function (r) {
        b.disabled = false;
        if (r.ok) shell(); else f.querySelector('.ad-msg').textContent = errMsg(r);
      });
    });
  }

  /* ---------- shell ---------- */
  function shell() {
    app.innerHTML = '<a class="skip" href="#ad-main">דילוג לתוכן</a><div class="ad-shell"><aside class="ad-side">' +
      '<a href="../../" class="ad-brand"><img src="../../assets/img/logo.webp" alt="דבי מנחם – לאתר"></a><p class="ad-side-h">ניהול</p>' +
      '<nav class="ad-tabs" aria-label="אזורי הניהול">' + TABS.map(function (t) {
        return '<button type="button" aria-label="' + t[1] + '" data-tab="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + t[3] + '"/></svg>' +
          '<span class="lb">' + t[1] + '</span><span class="lb-s" aria-hidden="true">' + t[2] + '</span><span class="tb"></span></button>';
      }).join('') + '</nav><div class="ad-side-foot"><a class="ad-navlink" href="../" target="_blank" rel="noopener">' + ic('ext') + 'עמוד הזימון</a>' +
      '<button class="ad-navlink" type="button" data-logout>' + ic('out') + 'יציאה</button></div></aside>' +
      '<div class="ad-body"><header class="ad-top"><a href="../../" class="ad-logo"><img src="../../assets/img/logo.webp" alt="דבי מנחם – לאתר"></a>' +
      '<button class="ad-icon-btn" type="button" data-find aria-label="חיפוש לקוחה">' + ic('search') + '</button>' +
      '<a class="ad-icon-btn" href="../" target="_blank" rel="noopener" aria-label="עמוד הזימון (בחלון חדש)">' + ic('ext') + '</a>' +
      '<button class="ad-icon-btn" type="button" data-logout aria-label="יציאה">' + ic('out') + '</button></header>' +
      '<div class="ad-ph" id="ad-ph"></div><main class="ad-main" id="ad-main" tabindex="-1"></main></div></div>';
    app.querySelectorAll('[data-logout]').forEach(function (b) { b.onclick = function () { guard().then(function (go) { if (go) api('logout', {}).then(login); }); }; });
    app.querySelector('.ad-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b || (b.dataset.tab === S.tab && !S.sub)) return;
      guard().then(function (go) {
        if (!go) return;
        setTab(b.dataset.tab);
      });
    });
    var cur = app.querySelector('[aria-current="page"]'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    route();
    checkNews(true);
  }
  /* the phone's back button / a changed #hash moves between tabs */
  window.addEventListener('hashchange', function () {
    var p = hashParts(); if ((p[0] === S.tab && p[1] === (S.sub || '')) || !document.querySelector('.ad-tabs')) return;
    guard().then(function (go) { if (go) { S.sub = p[1]; setTab(p[0], true); } else history.replaceState(null, '', '#' + S.tab + (S.sub ? '/' + S.sub : '')); });
  });
  function setTab(tab, fromHash, sub) {
    S.tab = tab;
    if (!fromHash) { S.sub = sub || ''; history.pushState(null, '', '#' + tab + (S.sub ? '/' + S.sub : '')); }
    app.querySelectorAll('[data-tab]').forEach(function (x) { if (x.dataset.tab === tab) { x.setAttribute('aria-current', 'page'); x.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } else x.removeAttribute('aria-current'); });
    route();
  }
  /* unsaved hours/settings → ask before leaving the tab */
  function guard() {
    if (!S.dirty) return Promise.resolve(true);
    return confirmDialog('יש שינויים שלא נשמרו', 'השינויים בשעות או בהגדרות עוד לא נשמרו. לצאת בלי לשמור?', 'לצאת בלי לשמור', true)
      .then(function (go) { if (go) S.dirty = false; return go; });
  }
  window.addEventListener('beforeunload', function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* page header: a greeting and today's summary on the calendar, a title + one line elsewhere */
  function greeting() { var h = new Date().getHours(); return h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב'; }
  function pageHead() {
    var ph = document.getElementById('ad-ph'); if (!ph) return;
    var td = S.today || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
    if (S.tab === 'cal') {
      var L = (S.tdy || []).filter(function (a) { return !isPast(a); }), all = (S.tdy || []).length, nx = L[0];
      var sub = !S.tdy ? '' : !all ? 'אין תורים היום' : (all === 1 ? 'תור אחד היום' : all + ' תורים היום') + (!nx ? ' · כולם מאחורייך' : nx.startMin <= S.nowMin ? ' · עכשיו: ' + first(nx.name) + ', עד ' + tm(nx.startMin + nx.durationMin) : ' · הבא ב-' + tm(nx.startMin) + ' עם ' + first(nx.name));
      ph.innerHTML = topAct() + '<p class="ad-over">' + esc(dateHe(td)) + '</p><h1>' + greeting() + ', דבי</h1>' + (sub ? '<p class="ad-sub">' + esc(sub) + '</p>' : '');
    } else if (S.tab === 'settings' && S.sub) {
      var st = SETS[S.sub] || SETS.hrs;
      ph.innerHTML = topAct() + '<p class="ad-over ad-crumbs"><button type="button" data-setback aria-label="חזרה להגדרות">' + ic('prev') + 'הגדרות</button><span aria-hidden="true">/</span><span>' + st[0] + '</span></p><h1>' + st[0] + '</h1><p class="ad-sub">' + st[1] + '</p>';
    } else {
      var t = TABS.filter(function (x) { return x[0] === S.tab; })[0];
      ph.innerHTML = topAct() + '<p class="ad-over">ניהול</p><h1>' + t[1] + '</h1><p class="ad-sub">' + SUBS[S.tab] + '</p>';
    }
  }
  function findBtn() { return '<button class="ad-find-btn" type="button" data-find aria-label="חיפוש לקוחה לפי שם או טלפון">' + ic('search') + '<span>חיפוש לקוחה</span><kbd>Ctrl K</kbd></button>'; }
  /* search + "new appointment" stay at the top of every screen (a floating + on phones) */
  function topAct() {
    return '<div class="ad-topact">' + findBtn() + (S.tab === 'settings' ? '' : '<button class="ad-btn pink" type="button" id="new-appt" aria-label="תור חדש">' + ic('plus') + '<span class="lbl">תור חדש</span></button>') + '</div>';
  }
  function route() {
    pageHead();
    var m = main(), n = m.cloneNode(false); m.replaceWith(n);
    S.dirty = false;
    loading();
    ({ cal: cal, clients: clientsScreen, services: services, vouchers: vouchers, report: report, settings: settingsScreen })[S.tab]();
  }
  function loadSettings(force) {
    if (S.settings && !force) return Promise.resolve(S.settings);
    return get('settings').then(function (r) { if (r.ok) { S.settings = r; S.today = r.today; } return r; });
  }

  /* ---------- calendar: upcoming list + week ---------- */
  function monthEnd(ym) { var p = ym.split('-'); return new Date(Date.UTC(+p[0], +p[1], 0)).toISOString().slice(0, 10); }
  function addMonths(ym, n) { var p = ym.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1)).toISOString().slice(0, 7); }
  function monthName(ym) { return MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); }

  function cal() {
    if (!S.today) return loadSettings().then(function (r) { if (r.ok) cal(); else failView(r, cal); });
    var q;
    if (S.view === 'week') {
      if (!S.week) S.week = addDays(S.today, -dow(S.today));
      q = { from: S.week, to: addDays(S.week, 6) };
    } else if (S.view === 'month') {
      if (!S.month) S.month = S.today.slice(0, 7);
      q = { from: S.month + '-01', to: monthEnd(S.month) };
    } else if (S.view === 'day') {
      if (!S.day) S.day = S.today;
      if (!S.dstart) S.dstart = S.today;
      if (S.day < S.dstart || S.day > addDays(S.dstart, 13)) S.dstart = S.day;
      q = { from: S.dstart, to: addDays(S.dstart, 13) };
    } else {
      q = S.range === 'past' ? { from: addDays(S.today, -60), to: addDays(S.today, -1) } : { from: S.today, to: addDays(S.today, 120) };
    }
    Promise.all([get('appointments', q), loadSettings(), get('appointments', { from: S.today, to: addDays(S.today, 6) })]).then(function (res) {
      if (res[2].ok) setWeek(res[2].appointments);
      var r = res[0];
      if (!r.ok) return failView(r, cal);
      if (!res[1].ok) return failView(res[1], cal);
      S.today = r.today; S.nowMin = r.nowMin || 0;
      S.appts = r.appointments.slice().sort(function (a, b) { return a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1; });
      if (S.range === 'past' && S.view === 'list') S.appts.reverse();
      if (S.tab === 'cal') pageHead();
      drawCal();
    });
  }

  /* today + the next six days: feeds "the next appointment", the to-do list and the four numbers */
  function setWeek(list) {
    var t1 = addDays(S.today, 1), two = list.filter(confirmed);
    S.wk = two.slice().sort(function (a, b) { return a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1; });
    S.tmr = two.filter(function (a) { return a.date === t1; });
    S.tdy = two.filter(function (a) { return a.date === S.today; }).sort(function (a, b) { return a.startMin - b.startMin; });
  }
  function loadWeek() { return get('appointments', { from: S.today, to: addDays(S.today, 6) }).then(function (r) { if (r.ok) setWeek(r.appointments); return r; }); }
  function blockBtn() {
    return '<button class="ad-btn ghost sm' + (S.blockMode ? ' on' : '') + '" type="button" id="block-mode" aria-pressed="' + !!S.blockMode + '">' + (S.blockMode ? ic('check') + 'סיום חסימות' : ic('lock') + 'חסימת שעות') + '</button>';
  }

  function drawCal() {
    var grid = S.view === 'week' || S.view === 'month', rail = !grid && !(S.view === 'list' && S.range === 'past');
    if (!grid) S.blockMode = false;
    var bar = '<div class="ad-bar"><div class="ad-seg" role="group" aria-label="תצוגה">' +
      [['day', 'יום'], ['week', 'שבוע'], ['month', 'חודש'], ['list', 'רשימה']].map(function (v) {
        return '<button type="button" data-view="' + v[0] + '" aria-pressed="' + (S.view === v[0]) + '">' + v[1] + '</button>';
      }).join('') + '</div><div class="ad-bar-end">' +
      remindBtn() + '<button class="ad-btn ghost" type="button" id="share-free">' + ic('share') + 'שיתוף תורים פנויים</button></div></div>' +
      '<div id="cal-nav"></div>' +
      (S.blockMode ? '<div class="ad-blockbar" role="status"><b>מצב חסימה פעיל.</b> ' + (S.view === 'week'
        ? 'לחיצה על "לחסום" חוסמת את השעה, על "לשחרר" פותחת אותה שוב, על "+ לפתוח" מוסיפה שעה חריגה, ועל שם היום – חוסמת או משחררת את כל היום. כל שינוי נשמר מיד, ואפשר לבטל אותו מההודעה למטה.'
        : 'לחיצה על יום חוסמת או משחררת את כל היום. לשעות בודדות – בתצוגת שבוע. כל שינוי נשמר מיד, ואפשר לבטל אותו מההודעה למטה.') + '</div>' : '');
    setMain('<div class="ad-calwrap v-' + S.view + '">' + bar + newsBar() + '<div class="ad-cal2' + (rail ? ' has-rail' : '') + '"><div id="cal-body"></div>' + (rail ? railHtml() : '') + '</div></div>');
    heroVisits();
    if (S.view === 'week') drawWeek(); else if (S.view === 'month') drawMonth(); else if (S.view === 'day') drawDay(); else drawList();
  }

  /* "what now": the next appointment (compact), what needs handling today, and four numbers */
  function untilText(a) {
    if (a.date === S.today) {
      var m = a.startMin - S.nowMin;
      if (m <= 0) return 'עכשיו בטיפול · עד ' + tm(a.startMin + a.durationMin);
      if (m < 60) return 'התור הבא · בעוד ' + (m === 1 ? 'דקה' : m + ' דקות');
      var h = Math.floor(m / 60), r = m % 60, hs = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : h + ' שעות';
      return 'התור הבא · בעוד ' + hs + (r >= 10 ? ' ו-' + r + ' דקות' : '');
    }
    return 'התור הבא · ' + (relDay(a.date) || dateHe(a.date));
  }
  function weekStats() {
    var M = model(), free = 0, taken = S.wk.filter(function (a) { return !M.past(a.date, a.startMin); }).length;
    for (var i = 0; i < 7; i++) {
      var d = addDays(S.today, i);
      free += M.slots(d).filter(function (m) { return !M.past(d, m) && !M.block(d, m) && !M.covered(d, m, S.wk); }).length;
    }
    return { free: free, taken: taken, pct: taken + free ? Math.round(taken / (taken + free) * 100) : null };
  }
  function kpis(st) {
    var tdy = S.tdy || [], done = tdy.filter(isPast), sumT = tdy.reduce(function (n, a) { return n + (a.price || 0); }, 0), sumA = tdy.filter(function (a) { return !isPast(a); }).reduce(function (n, a) { return n + (a.price || 0); }, 0);
    var free = st.free, pct = st.pct;
    return '<div><b>' + tdy.length + '</b><span>תורים היום</span><em>' + (!tdy.length ? '' : done.length === tdy.length ? 'כולם הסתיימו' : done.length === 1 ? 'אחד הסתיים' : done.length ? done.length + ' הסתיימו' : 'עוד לא התחילו') + '</em></div>' +
      '<div><b>' + money(sumT) + '</b><span>הכנסה היום</span><em>' + (!sumT ? '' : sumA ? money(sumA) + ' עוד לפנינו' : 'הכול התקבל') + '</em></div>' +
      '<div><b>' + S.wk.length + '</b><span>תורים ב-7 ימים</span><em>' + (S.tmr && S.tmr.length ? 'מחר: ' + nApp(S.tmr.length) : '') + '</em></div>' +
      '<div><b>' + (pct == null ? '—' : pct + '%') + '</b><span>תפוסה ב-7 ימים</span>' + (pct == null ? '' : '<i class="ad-meter"><i data-w="' + pct + '"></i></i>') + '<em>' + (free === 1 ? 'שעה פנויה אחת למילוי' : free ? free + ' שעות פנויות למילוי' : pct == null ? 'אין שעות פתוחות' : 'הכול מלא') + '</em></div>';
  }
  function nextCard(st) {
    var nx = S.wk.filter(function (a) { return !isPast(a); })[0], free = st.free;
    if (!nx) return '<section class="ad-next2 none" aria-label="התור הבא"><div class="w"><p class="k">התור הבא</p><p class="n">אין תורים בשבוע הקרוב</p><p class="d">' +
      (free ? 'יש ' + (free === 1 ? 'שעה פנויה אחת' : free + ' שעות פנויות') + ' ב-7 הימים הקרובים.' : 'אין שעות פתוחות ב-7 הימים הקרובים.') + '</p></div>' +
      (free ? '<div class="o"><button class="ad-btn sm ghost" type="button" data-heroshare>' + ic('share') + 'שיתוף תורים פנויים</button></div>' : '') + '</section>';
    var live = nx.date === S.today && nx.startMin <= S.nowMin, prog = live ? Math.min(100, Math.round((S.nowMin - nx.startMin) / nx.durationMin * 100)) : 0;
    return '<section class="ad-next2' + (live ? ' live' : '') + '" aria-label="התור הבא"><div class="w"><p class="k">' + esc(untilText(nx)) + '</p>' +
      '<p class="n"><button type="button" data-appt="' + nx.id + '" title="פרטי התור">' + esc(nx.name) + '</button><span> · ' + tm(nx.startMin) + '</span></p>' +
      '<p class="d">' + esc(nx.serviceName) + (nx.price ? ' · ' + money(nx.price) : nx.voucherCode ? ' · שובר' : '') + '<span id="hero-visits" data-phone="' + esc(nx.phone) + '"></span></p></div>' +
      '<div class="o"><button class="ad-btn sm wa ico" type="button" data-op="wa" data-id="' + nx.id + '" aria-label="וואטסאפ ל' + esc(first(nx.name)) + '" title="וואטסאפ">' + ic('chat') + '</button>' +
      '<button class="ad-btn sm ghost' + (nx.arrivedAt ? ' on' : '') + '" type="button" data-op="arrive" data-id="' + nx.id + '" aria-pressed="' + !!nx.arrivedAt + '">' + ic('check') + 'אישרה הגעה</button></div>' +
      (live ? '<div class="ad-next-bar" role="img" aria-label="התקדמות הטיפול"><i data-w="' + prog + '"></i></div>' : '') + '</section>';
  }
  function todoList(st) {
    var tm1 = S.tmr || [], left = tm1.filter(function (a) { return !a.reminderAt; }).length;
    var auto = !!(S.settings && S.settings.autoRemind && S.settings.autoRemind.enabled);
    var wait = (S.tdy || []).concat(tm1).filter(function (a) { return !isPast(a) && !a.arrivedAt; }), n = (S.news || []).length;
    var row = function (i, b, sm, btn) { return '<li>' + ic(i) + '<span><b>' + b + '</b>' + (sm ? '<small>' + sm + '</small>' : '') + '</span>' + (btn || '') + '</li>'; };
    var B = function (attr, label) { return '<button class="ad-btn sm ghost" type="button" ' + attr + '>' + label + '</button>'; };
    return '<section class="ad-todo" aria-label="לטיפול היום"><h2>לטיפול היום</h2><ul>' +
      row('bell', 'תזכורות למחר', !tm1.length ? 'אין תורים מחר' : auto ? nApp(tm1.length) + ' · יישלחו לבד ' + autoVia(S.settings.autoRemind) + ' בסביבות 17:00' : left ? left + ' לשליחה בוואטסאפ' : 'כל התזכורות נשלחו', tm1.length ? B('data-todo="remind"', auto || !left ? 'לצפייה' : 'שליחה') : '') +
      row('check', 'טרם אישרו הגעה', wait.length ? wait.slice(0, 3).map(function (a) { return '<button type="button" class="ad-link" data-appt="' + a.id + '">' + esc(first(a.name)) + '</button>'; }).join(', ') + (wait.length > 3 ? ' ועוד ' + (wait.length - 3) : '') : 'אין תורים שמחכים לאישור', '') +
      (n ? row('inbox', n === 1 ? 'תור חדש מהאתר' : n + ' תורים חדשים מהאתר', esc(S.news.slice(0, 2).map(function (a) { return first(a.name) + ' ' + (relDay(a.date) || dShort(a.date)) + ' ' + tm(a.startMin); }).join(', ')), B('data-todo="news"', 'לצפייה')) : '') +
      row('share', 'שעות פנויות השבוע', st.free ? (st.free === 1 ? 'שעה פנויה אחת' : st.free + ' שעות פנויות') + ' ב-7 הימים הקרובים' : 'אין שעות פנויות ב-7 הימים הקרובים', st.free ? B('data-heroshare', 'שיתוף') : '') + '</ul></section>';
  }
  function railHtml() {
    if (!S.wk) return '';
    var st = weekStats();
    return '<aside class="ad-rail" aria-label="היום בקצרה">' + nextCard(st) + todoList(st) + '<div class="ad-kpis">' + kpis(st) + '</div></aside>';
  }
  /* "returning client (4th visit)" is read separately, so the card never waits for it */
  function heroVisits() {
    main().querySelectorAll('.ad-rail [data-w]').forEach(function (b) { b.style.width = b.dataset.w + '%'; });
    var el = document.getElementById('hero-visits'); if (!el) return;
    var ph = el.dataset.phone; S.cv = S.cv || {};
    var show = function (n) { var x = document.getElementById('hero-visits'); if (x && x.dataset.phone === ph) x.textContent = n ? ' · ביקור ' + (n + 1) : ' · ביקור ראשון'; };
    if (S.cv[ph] != null) return show(S.cv[ph]);
    get('client', { phone: ph }).then(function (r) { if (!r.ok) return; S.cv[ph] = r.client ? r.client.visits : 0; show(S.cv[ph]); });
  }

  /* day view (the phone's home): a strip of 14 days + the chosen day's schedule, slot by slot */
  function drawDay() {
    var M = model(), live = S.appts.filter(function (a) { return a.status !== 'cancelled'; });
    var strip = '<div class="ad-strip-nav"><button class="ad-btn ghost sm" type="button" data-ds="-7" aria-label="שבוע קודם">' + ic('prev') + '</button>' +
      '<div class="ad-strip" role="tablist" aria-label="בחירת יום">';
    for (var i = 0; i < 14; i++) {
      var d = addDays(S.dstart, i), n = live.filter(function (a) { return a.date === d; }).length;
      var closed = !M.slots(d).length || !!M.dayBlock(d);
      strip += '<button type="button" role="tab" class="ad-sday' + (d === S.day ? ' on' : '') + (d === S.today ? ' today' : '') + (closed ? ' closed' : '') + '" data-dday="' + d + '" aria-selected="' + (d === S.day) + '" aria-label="' +
        esc(dateHe(d)) + ', ' + (n === 1 ? 'תור אחד' : n ? n + ' תורים' : 'אין תורים') + '"><small>' + (d === S.today ? 'היום' : DAYS_S[dow(d)]) + '</small><b>' + +d.slice(8) + '</b><i>' + (n ? n : '') + '</i></button>';
    }
    strip += '</div><button class="ad-btn ghost sm" type="button" data-ds="7" aria-label="שבוע הבא">' + ic('next') + '</button></div>';
    var d0 = S.day, list = live.filter(function (a) { return a.date === d0; });
    var times = M.slots(d0).slice(); list.forEach(function (a) { if (times.indexOf(a.startMin) < 0) times.push(a.startMin); });
    times.sort(function (a, b) { return a - b; });
    var db = M.dayBlock(d0), freeN = 0, rows = '', nowDone = d0 !== S.today;
    var nowLine = function () { nowDone = true; return '<div class="ad-now" aria-label="עכשיו ' + tm(S.nowMin) + '"><span>' + tm(S.nowMin) + '</span></div>'; };
    var gone = [], flush = function () {
      if (!gone.length) return;
      rows += '<div class="ad-tl ad-gone"><span class="t">' + tm(gone[0]) + '</span><span class="ad-slot off past">' + (gone.length === 1 ? 'עבר' : 'עד ' + tm(gone[gone.length - 1]) + ' · ' + gone.length + ' שעות שעברו') + '</span></div>';
      gone = [];
    };
    var merge = window.innerWidth > 700, run = [], flushFree = function () {
      if (!run.length) return;
      var a = run[0], z = run[run.length - 1], k = run.length;
      rows += '<div class="ad-tl"><span class="t">' + tm(a) + '</span><button type="button" class="ad-slot free' + (k > 1 ? ' multi' : '') + '" data-free="' + d0 + '|' + a + '"><span>' +
        (k > 1 ? 'פנוי ' + tm(a) + '–' + tm(z + SLOT) + ' · ' + (k === 2 ? 'שתי שעות פנויות' : k + ' שעות פנויות') : 'פנוי') + '</span><b>' + ic('plus') + 'קביעת תור</b></button></div>';
      run = [];
    };
    times.forEach(function (m) {
      var here = list.filter(function (a) { return a.startMin === m; });
      if (!here.length && M.covered(d0, m, live)) { flushFree(); return; }
      if (!here.length && M.past(d0, m)) { gone.push(m); return; }
      flush();
      var blk = !here.length && M.block(d0, m), isFree = !here.length && !blk;
      if (!isFree || !merge || (run.length && m - run[run.length - 1] > SLOT + 30)) flushFree();
      if (!nowDone && m > S.nowMin) { flushFree(); rows += nowLine(); }
      if (here.length) { rows += '<div class="ad-tl appt">' + here.map(apptCard).join('') + '</div>'; return; }
      if (blk) { rows += '<div class="ad-tl"><span class="t">' + tm(m) + '</span><span class="ad-slot off">חסום' + (blk.note ? ' · ' + esc(blk.note) : '') + '</span></div>'; return; }
      freeN++; run.push(m);
    });
    flushFree();
    flush();
    if (!nowDone && rows) rows += nowLine();
    var cnt = list.filter(function (a) { return a.status === 'confirmed'; }).length;
    var head = '<div class="ad-dayh"><h3>' + esc(dateHe(d0)) + (relDay(d0) ? ' <span class="rel">' + relDay(d0) + '</span>' : '') + '</h3><p>' +
      (cnt === 1 ? 'תור אחד' : cnt ? cnt + ' תורים' : 'אין תורים') + (db ? ' · היום חסום' : times.length ? ' · ' + (freeN === 1 ? 'שעה פנויה אחת' : freeN ? freeN + ' שעות פנויות' : 'אין שעות פנויות') : ' · יום סגור') + '</p>' +
      (freeN ? '<button class="ad-btn ghost sm" type="button" data-shareday="' + d0 + '">' + ic('share') + 'לפרסם את הפנויים ביום הזה</button>' : '') + '</div>';
    document.getElementById('cal-body').innerHTML = strip + head + (rows || '<p class="ad-empty ad-empty-big">' + (db ? 'היום הזה חסום' + (db.note ? ' (' + esc(db.note) + ')' : '') + '.' : 'אין שעות פתוחות ביום הזה. אפשר לפתוח שעה חריגה ב"הגדרות", תחת "חסימות וחופשות".') + '</p>');
    var on = document.querySelector('.ad-sday.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  function drawList() {
    var html = '';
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
    var html = '', last = '', tot = {};
    list.forEach(function (a) { if (!confirmed(a)) return; var t = tot[a.date] || (tot[a.date] = { n: 0, sum: 0 }); t.n++; t.sum += a.price || 0; });
    list.forEach(function (a) {
      if (a.date !== last) {
        if (last) html += '</section>';
        var rel = relDay(a.date), t = tot[a.date];
        html += '<section class="ad-day' + (a.date === S.today ? ' today' : '') + '"><h3>' + esc(dateHe(a.date)) + (rel ? ' <span class="rel">' + rel + '</span>' : '') +
          (t ? '<span class="sum">' + nApp(t.n) + (t.sum ? ' · ' + money(t.sum) : '') + '</span>' : '') + '</h3>';
        last = a.date;
      }
      html += apptCard(a);
    });
    if (last) html += '</section>';
    document.getElementById('list-body').innerHTML = html || '<p class="ad-empty ad-empty-big">' +
      (q ? 'לא נמצאו תורים שמתאימים לחיפוש.' : S.range === 'past' ? 'אין תורים ב-60 הימים שעברו.' : 'אין תורים קרובים. ברגע שתיקבע פגישה היא תופיע כאן.') + '</p>';
  }

  function drawWeek() {
    document.getElementById('cal-nav').innerHTML = '<div class="ad-weeknav"><div class="ad-week"><button class="ad-btn ghost sm" type="button" data-w="-7" aria-label="שבוע קודם">' + ic('prev') + '</button><strong>' +
      dShort(S.week) + ' – ' + dShort(addDays(S.week, 6)) + '</strong><button class="ad-btn ghost sm" type="button" data-w="7" aria-label="שבוע הבא">' + ic('next') + '</button></div>' +
      '<div class="ad-row ad-week-tools"><button class="ad-btn ghost sm" type="button" data-w="0">השבוע</button>' +
      '<label class="ad-jump">מעבר לתאריך <input type="date" id="jump" value="' + S.week + '"></label>' + blockBtn() + '</div></div>';
    document.getElementById('cal-body').innerHTML = weekGrid();
    document.getElementById('jump').onchange = function (e) { if (!e.target.value) return; S.week = addDays(e.target.value, -dow(e.target.value)); loading(); cal(); };
    var wrap = document.querySelector('.ad-grid-wrap'), th = wrap && wrap.querySelector('th.today');
    if (th) wrap.scrollLeft = 0, th.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  /* slot model shared by the week and month views */
  var SLOT = 60;
  function model() {
    var st = S.settings || {}, cfg = st.config || { hours: [[], [], [], [], [], [], []] }, bl = st.blocks || [], ex = st.extras || [];
    var M = {
      hours: function (d) { return cfg.hours[dow(d)] || []; },
      extra: function (d, m) { return ex.filter(function (x) { return x.date === d && x.startMin === m; })[0]; },
      open: function (d, m) { return M.hours(d).indexOf(m) > -1 || !!M.extra(d, m); },
      block: function (d, m) { return bl.filter(function (b) { return d >= b.dateFrom && d <= b.dateTo && (b.startMin == null || (m < b.endMin && m + SLOT > b.startMin)); })[0]; },
      dayBlock: function (d) { return bl.filter(function (b) { return d >= b.dateFrom && d <= b.dateTo && b.startMin == null; })[0]; },
      slots: function (d) { var s = M.hours(d).slice(); ex.forEach(function (x) { if (x.date === d && s.indexOf(x.startMin) < 0) s.push(x.startMin); }); return s.sort(function (a, b) { return a - b; }); },
      past: function (d, m) { return d < S.today || (d === S.today && m <= S.nowMin); },
      covered: function (d, m, live) { return live.some(function (a) { return a.date === d && a.status === 'confirmed' && a.startMin < m + SLOT && a.startMin + a.durationMin > m; }); }
    };
    return M;
  }
  function weekLegend() {
    var list = ((S.settings && S.settings.services) || []).slice().sort(function (x, y) { return x.sort - y.sort; });
    var used = {}; S.appts.forEach(function (a) { if (a.status !== 'cancelled') used[a.serviceId] = 1; });
    return '<div class="ad-legend ad-legend-sv">' + list.filter(function (s) { return s.active || used[s.id]; }).map(function (s) { return '<span class="' + svcClass({ serviceId: s.id }) + '">' + esc(s.name) + '</span>'; }).join('') +
      '<span class="free">פנוי' + (S.blockMode ? '' : ' – לחיצה קובעת תור') + '</span><span class="off">חסום / סגור</span></div>';
  }
  function legend(month) {
    return '<div class="ad-legend"><span class="free">' + (month ? 'יש שעות פנויות' : 'פנוי' + (S.blockMode ? '' : ' – לחיצה קובעת תור')) + '</span><span class="taken">תפוס</span><span class="off">חסום / סגור</span></div>';
  }

  /* weekly timetable: rows = start times, columns = days. taken = red, free = green, blocked/closed = gray */
  function weekGrid() {
    var M = model(), bm = S.blockMode, days = [], rows = {};
    for (var i = 0; i < 7; i++) days.push(addDays(S.week, i));
    var live = S.appts.filter(function (a) { return a.status !== 'cancelled'; });
    days.forEach(function (d) { M.slots(d).forEach(function (m) { rows[m] = 1; }); });
    live.forEach(function (a) { rows[a.startMin] = 1; });
    var mins = Object.keys(rows).map(Number).sort(function (x, y) { return x - y; });
    if (!mins.length) return '<p class="ad-empty ad-empty-big">אין שעות פתוחות ואין תורים בשבוע הזה. אפשר להוסיף שעות ב"הגדרות", תחת "שעות קבלה", או שעה חריגה ב"הגדרות", תחת "חסימות וחופשות".</p>';
    var html = '<div class="ad-grid-wrap"><table class="ad-grid v2' + (bm ? ' blocking' : '') + '"><thead><tr><th class="tcol" scope="col">שעה</th>' + days.map(function (d) {
      var rel = relDay(d), db = M.dayBlock(d);
      var nd = live.filter(function (a) { return a.date === d && a.status === 'confirmed'; }).length;
      var inner = '<b>' + DAYS[dow(d)] + '</b><span>' + dShort(d) + (rel ? ' · ' + rel : '') + '</span>' + (db ? '<em>כל היום חסום</em>' : '<small class="cnt">' + (nd ? nApp(nd) : M.slots(d).length ? 'אין תורים' : 'סגור') + '</small>');
      if (bm && d >= S.today) inner = '<button type="button" class="ad-dayhead" data-day="' + d + '" aria-label="' + (db ? 'שחרור' : 'חסימה') + ' של ' + esc(dateHe(d)) + ' כולו">' + inner + '<i>' + (db ? ic('unlock') + 'לשחרר יום' : ic('lock') + 'לחסום יום') + '</i></button>';
      return '<th scope="col"' + (d === S.today ? ' class="today"' : '') + '>' + inner + '</th>';
    }).join('') + '</tr></thead><tbody>';
    mins.forEach(function (m) {
      html += '<tr><th class="tcol" scope="row">' + tm(m) + '</th>';
      days.forEach(function (d) {
        var past = M.past(d, m), cls = d === S.today ? 'today' : '', key = d + '|' + m, when = esc(dateHe(d)) + ' ' + tm(m);
        var here = live.filter(function (a) { return a.date === d && a.startMin === m; });
        if (here.length) {
          html += '<td class="' + cls + '">' + here.map(function (a) {
            return '<button type="button" class="ad-cell taken ' + svcClass(a) + (a.status === 'no_show' ? ' noshow' : '') + (past ? ' past' : '') + '" data-appt="' + a.id + '"><b>' + esc(a.name) + '</b><span>' + esc(a.serviceName) + (a.durationMin !== 60 ? ' · ' + a.durationMin + ' דק׳' : '') + '</span>' + (a.status === 'no_show' ? '<span>לא הגיעה</span>' : '') + '</button>';
          }).join('') + '</td>';
          return;
        }
        var open = M.open(d, m), blk = open && M.block(d, m), cell;
        if (M.covered(d, m, live)) cell = '<span class="ad-cell taken thin">תפוס</span>';
        else if (past) cell = open ? '<span class="ad-cell off past">עבר</span>' : '<span class="ad-cell off past"></span>';
        else if (!open) cell = bm ? '<button type="button" class="ad-cell off add" data-open="' + key + '" aria-label="פתיחת שעה חריגה – ' + when + '">' + ic('plus') + 'לפתוח</button>' : '<span class="ad-cell off" aria-label="סגור"></span>';
        else if (blk) cell = bm ? '<button type="button" class="ad-cell off blk" data-unblock="' + key + '" aria-label="שחרור החסימה – ' + when + '">' + ic('unlock') + 'לשחרר</button>' : '<span class="ad-cell off">חסום</span>';
        else if (bm) cell = '<button type="button" class="ad-cell free lock" data-lock="' + key + '" aria-label="חסימה – ' + when + '">' + ic('lock') + (M.hours(d).indexOf(m) > -1 ? 'לחסום' : 'לסגור') + '</button>';
        else cell = '<button type="button" class="ad-cell free" data-free="' + key + '" aria-label="פנוי – ' + when + ', קביעת תור">' + ic('plus') + 'קביעת תור</button>';
        html += '<td class="' + cls + '">' + cell + '</td>';
      });
      html += '</tr>';
    });
    return html + '</tbody></table></div>' + weekLegend();
  }

  /* month: a calendar of days; each shows its appointments and how many free slots are left */
  function drawMonth() {
    var M = model(), live = S.appts.filter(function (a) { return a.status !== 'cancelled'; }), bm = S.blockMode;
    var m1 = S.month + '-01', last = monthEnd(S.month), start = addDays(m1, -dow(m1));
    document.getElementById('cal-nav').innerHTML = '<div class="ad-weeknav"><div class="ad-week"><button class="ad-btn ghost sm" type="button" data-mo="-1" aria-label="חודש קודם">' + ic('prev') + '</button><strong>' + monthName(S.month) +
      '</strong><button class="ad-btn ghost sm" type="button" data-mo="1" aria-label="חודש הבא">' + ic('next') + '</button></div>' +
      '<div class="ad-row ad-week-tools"><button class="ad-btn ghost sm" type="button" data-mo="0">החודש</button>' + blockBtn() + '<span class="ad-hint ad-hint-inline">' + (bm ? '' : 'לחיצה על יום פותחת את השבוע שלו') + '</span></div></div>';
    var html =       legend(true) + '<div class="ad-month' + (bm ? ' blocking' : '') + '"><div class="ad-mhead">' + DAYS.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div><div class="ad-mgrid">';
    for (var d = start; d <= last || dow(d) !== 0; d = addDays(d, 1)) {
      if (d < m1 || d > last) { html += '<span class="ad-mday out" aria-hidden="true"></span>'; continue; }
      var list = live.filter(function (a) { return a.date === d; }), slots = M.slots(d), db = M.dayBlock(d), past = d < S.today;
      var free = slots.filter(function (m) { return !M.past(d, m) && !M.block(d, m) && !M.covered(d, m, live) && !list.some(function (a) { return a.startMin === m; }); }).length;
      var state = past ? 'past' : db ? 'blocked' : !slots.length ? 'closed' : free ? 'has-free' : 'full';
      var label = past ? '' : db ? 'חסום' : !slots.length ? 'סגור' : free === 1 ? 'פנוי אחד' : free ? free + ' פנויים' : 'מלא';
      html += '<button type="button" class="ad-mday ' + state + (d === S.today ? ' today' : '') + '" data-mday="' + d + '"' + (bm && past ? ' disabled' : '') +
        ' aria-label="' + esc(dateHe(d)) + ', ' + (list.length === 1 ? 'תור אחד' : list.length ? list.length + ' תורים' : 'אין תורים') + (label ? ', ' + label : '') + '">' +
        '<span class="n">' + +d.slice(8) + (d === S.today ? ' <small>היום</small>' : '') + '</span>' +
        (list.length ? '<span class="ap">' + list.slice(0, 3).map(function (a) { return '<i' + (a.status === 'no_show' ? ' class="ns"' : '') + '>' + tm(a.startMin) + ' ' + esc(first(a.name)) + '</i>'; }).join('') +
          (list.length > 3 ? '<i class="more">ועוד ' + (list.length - 3) + '</i>' : '') + '</span><span class="cnt">' + list.length + '</span>' : '') +
        (label ? '<span class="st">' + label + '</span>' : '') + (bm && !past ? '<span class="bm">' + (db ? ic('unlock') + 'לשחרר' : ic('lock') + 'לחסום') + '</span>' : '') + '</button>';
    }
    document.getElementById('cal-body').innerHTML = html + '</div></div>';
  }

  /* ---------- quick blocking (shared by calendar and blocks tab) ---------- */
  function blockWhen(b) { return b.dateFrom === b.dateTo ? dateHe(b.dateFrom) : dFull(b.dateFrom) + ' – ' + dFull(b.dateTo); }
  function blockHrs(b) { return b.startMin == null ? 'כל היום' : b.startMin === 0 ? 'עד ' + tm(b.endMin) : b.endMin >= 1440 ? 'מ-' + tm(b.startMin) : tm(b.startMin) + '–' + tm(b.endMin); }
  function refreshAfterBlocks() { return S.tab === 'settings' && S.sub === 'blocks' ? blocks() : loadSettings(true).then(function () { if (S.tab === 'cal') drawCal(); }); }
  function undoToast(msg, undo) {
    toast(msg, { label: 'ביטול', fn: function () {
      Promise.resolve(undo()).then(function (ok) { toast(ok ? 'בוטל' : 'לא הצלחתי לבטל'); refreshAfterBlocks(); });
    } });
  }
  function addBlockRaw(b) { return api('addBlock', { dateFrom: b.dateFrom, dateTo: b.dateTo, startMin: b.startMin, endMin: b.endMin, note: b.note || '' }); }
  function removeBlockId(id) { return api('removeBlock', { id: id }).then(function (r) { return r.ok; }); }

  /* add a block after warning about confirmed appointments inside it; resolves to an error string, 'cancel', or nothing */
  function addBlockFlow(b, okMsg) {
    var part = b.startMin != null;
    return get('appointments', { from: b.dateFrom, to: b.dateTo }).then(function (ar) {
      var hit = (ar.appointments || []).filter(function (a) { return a.status === 'confirmed' && (!part || (a.startMin < b.endMin && a.startMin + a.durationMin > b.startMin)); });
      return hit.length
        ? confirmDialog('יש תורים בטווח הזה', 'ב' + (b.dateFrom === b.dateTo ? 'יום הזה' : 'טווח הזה') + ' יש ' + hit.length + ' תורים שכבר נקבעו (' + hit.map(function (a) { return first(a.name) + ' ' + dShort(a.date) + ' ' + tm(a.startMin); }).join(', ') + '). החסימה לא מבטלת אותם – צריך לבטל או להזיז אותם ביומן. להוסיף את החסימה?', 'להוסיף בכל זאת')
        : true;
    }).then(function (go) {
      if (!go) return 'cancel';
      return addBlockRaw(b).then(function (x) {
        if (!x.ok) { toast(errMsg(x)); return errMsg(x); }
        refreshAfterBlocks();
        undoToast(okMsg || 'החסימה נוספה', function () { return x.block ? removeBlockId(x.block.id) : false; });
      });
    });
  }
  function removeBlockU(b, msg) {
    return api('removeBlock', { id: b.id }).then(function (r) {
      if (!r.ok) return toast(errMsg(r));
      refreshAfterBlocks();
      undoToast(msg || 'החסימה הוסרה', function () { return addBlockRaw(b).then(function (x) { return x.ok; }); });
    });
  }
  /* remove [s,e) on day d from block b, keeping the rest of it */
  function splitBlock(b, d, s, e) {
    var s0 = b.startMin == null ? 0 : b.startMin, e0 = b.startMin == null ? 1440 : b.endMin, parts = [];
    if (b.dateFrom < d) parts.push({ dateFrom: b.dateFrom, dateTo: addDays(d, -1), startMin: b.startMin, endMin: b.endMin, note: b.note });
    if (b.dateTo > d) parts.push({ dateFrom: addDays(d, 1), dateTo: b.dateTo, startMin: b.startMin, endMin: b.endMin, note: b.note });
    if (s > s0) parts.push({ dateFrom: d, dateTo: d, startMin: s0, endMin: Math.min(s, e0), note: b.note });
    if (e < e0) parts.push({ dateFrom: d, dateTo: d, startMin: Math.max(e, s0), endMin: e0, note: b.note });
    return Promise.all(parts.map(addBlockRaw)).then(function (rs) {
      var ids = rs.filter(function (r) { return r.ok && r.block; }).map(function (r) { return r.block.id; });
      var bad = rs.filter(function (r) { return !r.ok; })[0];
      if (bad) { ids.forEach(removeBlockId); return errMsg(bad); }
      return api('removeBlock', { id: b.id }).then(function (x) {
        if (!x.ok) { ids.forEach(removeBlockId); return errMsg(x); }
        refreshAfterBlocks();
        undoToast('שוחרר', function () { return Promise.all(ids.map(removeBlockId)).then(function () { return addBlockRaw(b); }).then(function (r) { return r.ok; }); });
      });
    });
  }
  function chooseRelease(b, onlyLabel, splitFn) {
    dialog('לשחרר?', '<p class="ad-dlg-text">זה חלק מחסימה גדולה יותר: ' + esc(blockWhen(b)) + ' · ' + blockHrs(b) + (b.note ? ' · ' + esc(b.note) : '') + '.</p>', function (f, sub) {
      if (sub && sub.value === 'all') return removeBlockU(b);
      return splitFn();
    }, { ok: onlyLabel, alt: { value: 'all', label: 'את כל החסימה' } });
  }
  function lockSlot(d, m) {
    var M = model(), x = M.hours(d).indexOf(m) < 0 && M.extra(d, m);
    if (x) {
      return api('removeExtra', { id: x.id }).then(function (r) {
        if (!r.ok) return toast(errMsg(r));
        refreshAfterBlocks();
        undoToast('השעה הנוספת ' + tm(m) + ' נסגרה', function () { return api('addExtra', { date: d, startMin: m }).then(function (y) { return y.ok; }); });
      });
    }
    return addBlockRaw({ dateFrom: d, dateTo: d, startMin: m, endMin: m + SLOT }).then(function (r) {
      if (!r.ok) return toast(errMsg(r));
      refreshAfterBlocks();
      undoToast(dShort(d) + ' בשעה ' + tm(m) + ' נחסמה', function () { return r.block ? removeBlockId(r.block.id) : false; });
    });
  }
  function releaseSlot(d, m) {
    var b = model().block(d, m); if (!b) return;
    if (b.dateFrom === d && b.dateTo === d && b.startMin != null && b.startMin >= m && b.endMin <= m + SLOT) return removeBlockU(b, tm(m) + ' שוחררה');
    chooseRelease(b, 'רק את ' + tm(m), function () { return splitBlock(b, d, m, m + SLOT); });
  }
  function openSlot(d, m) {
    return api('addExtra', { date: d, startMin: m }).then(function (r) {
      if (!r.ok) return toast(errMsg(r));
      refreshAfterBlocks();
      undoToast(dShort(d) + ' בשעה ' + tm(m) + ' נפתחה לזימון', function () { return r.extra ? api('removeExtra', { id: r.extra.id }).then(function (y) { return y.ok; }) : false; });
    });
  }
  function toggleDay(d) {
    var db = model().dayBlock(d);
    if (!db) return addBlockFlow({ dateFrom: d, dateTo: d, startMin: null, endMin: null, note: '' }, dateHe(d) + ' נחסם');
    if (db.dateFrom === d && db.dateTo === d) return removeBlockU(db, dateHe(d) + ' שוחרר');
    chooseRelease(db, 'רק את ' + dateHe(d), function () { return splitBlock(db, d, 0, 1440); });
  }

  /* one window per appointment: who, when, where it stands, every action, the client's note and her last visits */
  function apptPanel(a) {
    var old = document.querySelector('dialog.ad-drawer'); if (old) old.close();
    var past = isPast(a), conf = a.status === 'confirmed', up = conf && !past, phone = a.phone;
    var d = document.createElement('dialog'); d.className = 'ad-drawer ad-panel'; d.setAttribute('aria-label', 'פרטי התור');
    var B = function (op, label, cls, i) { return '<button class="ad-btn ' + (cls || 'ghost') + '" type="button" data-op="' + op + '" data-id="' + a.id + '">' + ic(i) + label + '</button>'; };
    var cur = a.arrivedAt ? 2 : a.reminderAt || a.date <= addDays(S.today, 1) ? 1 : 0;
    var steps = up ? '<ol class="ad-steps" aria-label="מצב התור">' + ['נקבע', 'טרם אישרה הגעה', 'אישרה הגעה'].map(function (t, i) {
      return '<li class="' + (i < cur || cur === 2 ? 'done' : '') + (i === cur ? ' cur' : '') + '"' + (i === cur ? ' aria-current="step"' : '') + '>' + t + '</li>';
    }).join('') + '</ol>' : '<p><span class="ad-st ' + (!conf ? 'red' : 'done') + '">' + (!conf ? A_STATUS[a.status] : 'הסתיים') + '</span></p>';
    var foot = up ? B('move', 'הזזה', '', 'move') + B('no_show', 'לא הגיעה', '', 'userx') + B('cancel', 'ביטול', 'danger', 'x')
      : conf ? B('move', 'הזזה', '', 'move') + B('no_show', 'לא הגיעה', '', 'userx') : B('restore', 'החזרה למאושר', '', 'undo');
    d.innerHTML = '<button class="ad-icon-btn ad-drawer-x" type="button" data-x aria-label="סגירה">' + ic('x') + '</button><div class="ad-drawer-in">' +
      '<header class="ad-cl-head"><span class="av" aria-hidden="true">' + esc(String(a.name || '').trim().charAt(0)) + '</span><div><h2>' + esc(a.name) + '</h2>' +
      '<p><a href="tel:' + esc(phone) + '" dir="ltr">' + phoneFmt(phone) + '</a><span id="pn-visits"></span></p></div></header>' +
      '<div class="ad-pn-when"><b>' + esc(relDay(a.date) ? relDay(a.date) + ', ' + dateHe(a.date) : dateHe(a.date)) + ' · ' + tm(a.startMin) + '–' + tm(a.startMin + a.durationMin) + '</b>' +
      '<span>' + esc(a.serviceName) + ' · ' + a.durationMin + ' דק׳' + (a.price ? ' · ' + money(a.price) : '') + (a.voucherCode ? ' · שובר ' + esc(a.voucherCode) : '') + (a.source === 'admin' ? ' · נקבע ידנית' : '') + '</span>' +
      (a.note ? '<p>' + esc(a.note) + '</p>' : '') + '</div>' + steps +
      '<div class="ad-pn-ops"><button class="ad-btn wa" type="button" data-op="wa" data-id="' + a.id + '">' + ic('chat') + 'וואטסאפ</button>' +
      '<a class="ad-btn ghost" href="tel:' + esc(phone) + '">' + ic('phone') + 'חיוג</a>' +
      (up ? '<button class="ad-btn ghost' + (a.arrivedAt ? ' on' : '') + '" type="button" data-op="arrive" data-id="' + a.id + '" aria-pressed="' + !!a.arrivedAt + '">' + ic('check') + 'אישרה הגעה</button>' : '') + '</div>' +
      '<label class="ad-cl-l" for="pn-note">הערה קבועה על הלקוחה <span class="ad-cl-state" id="pn-state" role="status"></span></label>' +
      '<textarea id="pn-note" rows="2" maxlength="500" placeholder="למשל: רגישות, העדפות, מה חשוב לזכור. רק את רואה את זה." disabled></textarea>' +
      '<h3>ביקורים קודמים</h3><div class="ad-hist" id="pn-hist"><div class="ad-skel" role="status" aria-label="טוענת"><i></i><i></i></div></div>' +
      '<div class="ad-pn-more"><button class="ad-btn sm ghost" type="button" data-client="' + esc(phone) + '">' + ic('user') + 'כרטיס הלקוחה</button>' +
      (conf ? '<button class="ad-btn sm ghost" type="button" data-op="copy" data-id="' + a.id + '">' + ic('link') + 'העתקת הקישור של הלקוחה</button>' : '') +
      (up ? '<a class="ad-btn sm ghost" href="' + esc(a.link) + '" target="_blank" rel="noopener">' + ic('ext') + 'פתיחת עמוד התור</a>' : '') + '</div>' +
      '<footer class="ad-cl-foot">' + foot + '</footer></div>';
    document.body.appendChild(d);
    var ta = d.querySelector('#pn-note'), st = d.querySelector('#pn-state'), timer = null;
    var saveNote = function () { return api('clientNote', { phone: phone, note: ta.value }).then(function (x) { if (x.ok) S.clients = null; return x; }); };
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-x]')) return d.close();
      var b = e.target.closest('button[data-op]'); if (b) { d.close(); runOp(b); }
    });
    d.addEventListener('close', function () { if (timer && st.textContent === 'שומרת…') { clearTimeout(timer); saveNote(); } d.remove(); });
    ta.addEventListener('input', function () {
      st.textContent = 'שומרת…'; st.className = 'ad-cl-state';
      clearTimeout(timer); timer = setTimeout(function () {
        saveNote().then(function (x) { if (!document.body.contains(st)) return; st.textContent = x.ok ? 'נשמר' : 'לא נשמר'; st.className = 'ad-cl-state ' + (x.ok ? 'ok' : 'bad'); });
      }, 800);
    });
    d.showModal();
    get('client', { phone: phone }).then(function (r) {
      if (!document.body.contains(d)) return;
      var hist = d.querySelector('#pn-hist');
      if (!r.ok) { hist.innerHTML = '<p class="ad-msg">' + esc(errMsg(r)) + '</p>'; return; }
      var c = r.client, n = c ? c.visits : 0; S.cv = S.cv || {}; S.cv[phone] = n; S.xtra = (r.appointments || []).concat([a]);
      d.querySelector('#pn-visits').textContent = up ? ' · ' + (n ? 'ביקור מספר ' + (n + 1) : 'ביקור ראשון') : n ? ' · ' + (n === 1 ? 'ביקור אחד' : n + ' ביקורים') : '';
      ta.value = r.note || ''; ta.disabled = false;
      var prev = (r.appointments || []).filter(function (x) { return x.id !== a.id && x.status === 'confirmed' && (x.date < a.date || (x.date === a.date && x.startMin < a.startMin)) && isPast(x); })
        .sort(function (x, y) { return x.date === y.date ? y.startMin - x.startMin : x.date < y.date ? 1 : -1; });
      hist.innerHTML = prev.slice(0, 3).map(function (x) {
        return '<div class="ad-hrow"><span class="dt">' + dFull(x.date) + '</span><span class="w"><b>' + esc(x.serviceName) + '</b><small>' + tm(x.startMin) + (x.voucherCode ? ' · שובר' : '') + (x.note ? ' · ' + esc(x.note) : '') + '</small></span><span class="pr">' + (x.price ? money(x.price) : '') + '</span></div>';
      }).join('') + (prev.length > 3 ? '<p class="ad-hint">ועוד ' + (prev.length - 3) + ' בכרטיס הלקוחה.</p>' : '') || '<p class="ad-empty">עוד אין ביקורים קודמים.</p>';
    });
  }

  function apptCard(a) {
    var past = isPast(a), conf = a.status === 'confirmed';
    var tags = (a.voucherCode ? '<span class="ad-tag pink">שובר ' + esc(a.voucherCode) + '</span>' : '') +
      (isNew(a) ? '<span class="ad-tag new">חדש</span>' : '') +
      (a.reminderAt && conf && !past ? '<span class="ad-tag green">' + ic('check') + (a.reminderAuto ? 'תזכורת אוטומטית נשלחה' : 'תזכורת נשלחה') + '</span>' : '');
    var stt = !conf ? ['red', A_STATUS[a.status]] : past ? ['done', 'הסתיים'] : a.arrivedAt ? ['ok', 'אישרה הגעה'] : a.reminderAt || a.date <= addDays(S.today, 1) ? ['wait', 'טרם אישרה הגעה'] : ['set', 'נקבע'];
    var B = function (op, label, cls, i) { return '<button class="ad-btn sm ' + (cls || 'ghost') + '" type="button" data-op="' + op + '" data-id="' + a.id + '">' + (i ? ic(i) : '') + label + '</button>'; };
    /* quick = shown beside the row where there is a mouse (on hover); the same actions sit first in the menu for touch */
    var Q = function (op, label, cls, i) { return B(op, label, (cls || 'ghost') + ' q', i); }, D = function (op, label, cls, i) { return B(op, label, (cls || 'ghost') + ' dup', i); };
    var waB = '<button class="ad-btn sm wa ico" type="button" data-op="wa" data-id="' + a.id + '" aria-label="וואטסאפ ל' + esc(first(a.name)) + '" title="וואטסאפ">' + ic('chat') + '</button>';
    var quick = '', more = '';
    if (conf && !past) {
      quick = Q('move', 'הזזה', '', 'move') + Q('cancel', 'ביטול', 'danger', 'x');
      more = D('move', 'הזזת התור', '', 'move') + D('cancel', 'ביטול התור', 'danger', 'x') + B('arrive', a.arrivedAt ? 'ביטול הסימון "אישרה הגעה"' : 'סימון "אישרה הגעה" (ענתה בוואטסאפ)', '', 'check') + B('copy', 'העתקת הקישור של הלקוחה', '', 'link') + '<a class="ad-btn sm ghost" href="' + esc(a.link) + '" target="_blank" rel="noopener">' + ic('ext') + 'פתיחת עמוד התור</a>' + B('no_show', 'סימון "לא הגיעה"', '', 'userx');
    } else if (conf && past) {
      quick = Q('no_show', 'לא הגיעה', '', 'userx');
      more = D('no_show', 'סימון "לא הגיעה"', '', 'userx') + B('move', 'הזזה', '', 'move') + B('copy', 'העתקת הקישור', '', 'link');
    } else {
      quick = Q('restore', 'החזרה למאושר', '', 'undo');
      more = D('restore', 'החזרה למאושר', '', 'undo');
    }
    more += '<button class="ad-btn sm ghost" type="button" data-client="' + esc(a.phone) + '">' + ic('user') + 'כרטיס הלקוחה</button>';
    var prim = '<span class="qk">' + quick + '</span><span class="ad-st ' + stt[0] + '">' + stt[1] + '</span><span class="pr">' + (a.price ? money(a.price) : '') + '</span>' + waB;
    var nm = String(a.name || '').trim(), hue = 0;
    for (var k = 0; k < nm.length; k++) hue = (hue + nm.charCodeAt(k)) % 4;
    var st = isNew(a) ? ' is-new' : '';
    return '<article class="ad-appt ' + a.status + (past ? ' past' : '') + st + '" data-aid="' + a.id + '" tabindex="0" aria-label="' + esc(a.name) + ', ' + tm(a.startMin) + ' – פרטי התור"><span class="tm">' + tm(a.startMin) + '<small>' + tm(a.startMin + a.durationMin) + '</small></span>' +
      '<div class="who"><span class="av c' + hue + '" aria-hidden="true">' + esc(nm.charAt(0)) + '</span><div><p class="nm"><button type="button" class="ad-nm" data-client="' + esc(a.phone) + '" title="כרטיס הלקוחה">' + esc(a.name) + '</button>' + (a.source === 'admin' ? '<span class="src">נקבע ידנית</span>' : '') + '</p>' +
      '<p class="sv">' + esc(a.serviceName) + ' · <a href="tel:' + esc(a.phone) + '" dir="ltr">' + phoneFmt(a.phone) + '</a>' + (a.note ? '</p><p class="nt">' + esc(a.note) : '') + '</p>' + (tags ? '<div class="tags">' + tags + '</div>' : '') + '</div></div>' +
      '<div class="ops">' + prim + (more ? '<details class="ad-more"><summary class="ad-btn sm ghost" aria-label="פעולות נוספות" title="פעולות נוספות">' + ic('more') + '</summary><div>' + more + '</div></details>' : '') + '</div></article>';
  }

  function serviceOptions(sel, withAny) {
    var list = (S.settings && S.settings.services) || [];
    return (withAny ? '<option value="">לבחירה (כל טיפול)</option>' : '') + list.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + (s.active ? '' : ' (כבוי)') + '</option>';
    }).join('');
  }

  function templates(a) {
    var when = dateHe(a.date) + ' בשעה ' + tm(a.startMin);
    var addr = S.settings ? S.settings.config.texts.address : '', prep = S.settings ? S.settings.config.texts.prep : '';
    if (a.status !== 'confirmed') return {
      'הודעה על ביטול': 'היי ' + first(a.name) + ', התור שלך ל' + a.serviceName + ' ב' + when + ' בוטל.\nאם תרצי לקבוע מועד אחר – אשמח 🌿\nדבי',
      'הודעה חופשית': ''
    };
    return {
      'אישור תור': 'היי ' + first(a.name) + ' 🌿\nהתור שלך נקבע: ' + a.serviceName + ', ' + when + '.\n📍 ' + addr +(prep ? '\n\n✨ לפני שמגיעים: ' + prep + '\n' : '') + '\nכל הפרטים, והאפשרות להזיז או לבטל:\n' + a.link + '\nמחכה לך, דבי',
      [REMINDER_KEY]: 'היי ' + first(a.name) + ', רק מזכירה שמחר ב-' + tm(a.startMin) + ' יש לך ' + a.serviceName + ' אצלי 🌿\n📍 ' + addr + '\nלאישור הגעה, או אם משהו השתנה – כאן: ' + a.link,
      'שינוי מועד': 'היי ' + first(a.name) + ', עדכנתי את התור שלך ל' + when + '.\nהפרטים כאן: ' + a.link,
      'הודעה חופשית': ''
    };
  }
  function waMenu(a, title) {
    var t = templates(a);
    var inner = '<p class="ad-dlg-text">' + esc(a.name) + ' · <span dir="ltr">' + phoneFmt(a.phone) + '</span></p><div class="ad-wa">' + Object.keys(t).map(function (k) {
      return '<a class="ad-btn ghost" target="_blank" rel="noopener noreferrer" data-k="' + esc(k) + '" href="' + esc(wa(a.phone, t[k])) + '"' + (t[k] ? ' title="' + esc(t[k]) + '"' : '') + '>' + k + '</a>';
    }).join('') + '</div><p class="ad-hint">הקישור פותח וואטסאפ עם ההודעה מוכנה – אפשר לערוך לפני השליחה.</p>';
    var d = dialog(title || 'הודעה ל' + first(a.name), inner, function () {}, { noOk: true, cancel: 'סגירה' });
    d.querySelectorAll('.ad-wa a').forEach(function (l) { l.addEventListener('click', function () {
      if (l.dataset.k === REMINDER_KEY && a.status === 'confirmed') markReminder(a, true);
      setTimeout(function () { d.close(); }, 100);
    }); });
  }

  /* ---------- tomorrow's reminders: one list, one click per client, marked as sent ---------- */
  function remindBtn() {
    var list = S.tmr || [], left = list.filter(function (a) { return !a.reminderAt; }).length;
    return '<button class="ad-btn ghost" type="button" id="remind">' + ic('bell') + 'תזכורות למחר' +
      (list.length ? ' <span class="ad-badge' + (left ? '' : ' done') + '">' + (left ? left : ic('check')) + '</span>' : '') + '</button>';
  }
  function sentTime(iso) {
    var d = new Date(iso), opts = { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: false };
    var day = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
    return (day === S.today ? '' : dShort(day) + ' ') + d.toLocaleTimeString('he-IL', opts);
  }
  function markReminder(a, sent) {
    return api('reminder', { id: a.id, sent: sent }).then(function (r) {
      if (!r.ok) { toast(errMsg(r)); return false; }
      a.reminderAt = r.reminderAt;
      [S.tmr || [], S.appts || []].forEach(function (l) { l.forEach(function (x) { if (x.id === a.id) x.reminderAt = r.reminderAt; }); });
      var btn = document.getElementById('remind'); if (btn) btn.outerHTML = remindBtn();
      return true;
    });
  }
  function remindersDialog() {
    var t1 = addDays(S.today, 1);
    var d = dialog('תזכורות למחר', '<p class="ad-dlg-text">' + esc(dateHe(t1)) + '</p><div id="rem-body"><p class="ad-loading">טוענת…</p></div>', function () {}, { noOk: true, cancel: 'סגירה' });
    d.classList.add('ad-dlg-wide');
    d.addEventListener('close', function () { if (S.tab === 'cal' && main()) drawCal(); });
    var body = d.querySelector('#rem-body');
    get('appointments', { from: t1, to: t1 }).then(function (r) {
      if (!r.ok) { body.innerHTML = '<p class="ad-msg">' + esc(errMsg(r)) + '</p>'; return; }
      var list = S.tmr = r.appointments.filter(function (a) { return a.status === 'confirmed'; });
      function draw() {
        var sent = list.filter(function (a) { return a.reminderAt; }).length;
        body.innerHTML = !list.length ? '<p class="ad-empty ad-empty-big">אין תורים מחר 🌿</p>' :
          (S.settings && S.settings.autoRemind && S.settings.autoRemind.enabled ? '<p class="ad-hint">התזכורות האוטומטיות פועלות: בסביבות 17:00 הן יוצאות לבד ' + autoVia(S.settings.autoRemind) + ', ומה שנשלח מסומן כאן. אפשר עדיין לשלוח בוואטסאפ בלחיצה, והלקוחה לא תקבל תזכורת כפולה.</p>' : '') + '<p class="ad-rem-progress"><b>נשלחו ' + sent + ' מתוך ' + list.length + '</b>' + (sent === list.length ? ' · הכול נשלח ✓' : '') + '</p>' +
          '<div class="ad-rem-list">' + list.map(function (a) {
            return '<div class="ad-rem' + (a.reminderAt ? ' sent' : '') + '"><span class="tm">' + tm(a.startMin) + '</span><span class="who"><b>' + esc(a.name) + (a.arrivedAt ? ' <span class="ad-tag green">' + ic('check') + 'אישרה הגעה</span>' : '') + '</b><small>' + esc(a.serviceName) + ' · <span dir="ltr">' + phoneFmt(a.phone) + '</span></small></span>' +
              (a.reminderAt
                ? '<span class="st">' + (a.reminderAuto ? (a.reminderVia === 'sms' ? '✓ נשלח SMS ' : '✓ נשלחה אוטומטית ') : '✓ נשלחה ') + sentTime(a.reminderAt) + '<button type="button" class="ad-link" data-unsent="' + a.id + '">ביטול סימון</button>' +
                  (a.reminderAuto ? '<a class="ad-link" target="_blank" rel="noopener noreferrer" href="' + esc(wa(a.phone, templates(a)[REMINDER_KEY])) + '">גם בוואטסאפ</a>' : '') + '</span>'
                : '<a class="ad-btn sm pink" target="_blank" rel="noopener noreferrer" data-send="' + a.id + '" href="' + esc(wa(a.phone, templates(a)[REMINDER_KEY])) + '">שליחה בוואטסאפ</a>') + '</div>';
          }).join('') + '</div><p class="ad-hint">כל לחיצה פותחת וואטסאפ עם התזכורת מוכנה (אפשר לערוך). לוחצים "שליחה" בוואטסאפ, חוזרים לכאן – והתור מסומן כ"נשלחה".</p>';
      }
      draw();
      body.addEventListener('click', function (e) {
        var s = e.target.closest('[data-send]'), u = e.target.closest('[data-unsent]');
        var a = (s || u) && list.filter(function (x) { return x.id === (s ? s.dataset.send : u.dataset.unsent); })[0];
        if (!a) return;
        markReminder(a, !!s).then(draw);
      });
    });
  }


  /* free-slot chips for a date (uses the public availability, so it respects hours, blocks and other bookings) */
  function slotPicker(f, getService, token, all) {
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
          var list = (r.ok && r.days[date]) || [], show = list.slice();
          if (all) { var M = model(); M.slots(date).forEach(function (m) { if (show.indexOf(m) < 0 && !M.past(date, m)) show.push(m); }); show.sort(function (a, b) { return a - b; }); }
          box.innerHTML = show.length
            ? '<span class="ad-hint">' + (all ? 'שעות ביום הזה – לחיצה בוחרת. שעה תפוסה מחוקה:' : 'שעות פנויות – לחיצה בוחרת:') + '</span><div class="ad-chips">' + show.map(function (m) {
                var free = list.indexOf(m) > -1;
                return '<button type="button" class="ad-chip pick' + (free ? '' : ' taken') + (toMin(f.time.value) === m ? ' on' : '') + '" data-m="' + m + '"' + (free ? '' : ' disabled aria-label="' + tm(m) + ' – תפוס"') + '>' + tm(m) + '</button>';
              }).join('') + '</div>'
            : '<span class="ad-hint">אין שעות פנויות לפי השעות הקבועות ביום הזה. אפשר להקליד שעה ידנית.</span>';
        });
    }
    box.addEventListener('click', function (e) {
      var c = e.target.closest('[data-m]'); if (!c || c.disabled) return;
      f.time.value = tm(+c.dataset.m);
      box.querySelectorAll('.pick').forEach(function (x) { x.classList.toggle('on', x === c); });
      f.time.dispatchEvent(new Event('input', { bubbles: true }));
    });
    f.date.addEventListener('change', draw);
    f.time.addEventListener('input', function () { box.querySelectorAll('.pick').forEach(function (x) { x.classList.toggle('on', +x.dataset.m === toMin(f.time.value)); }); });
    if (f.svc) f.svc.addEventListener('change', draw);
    draw();
  }

  document.addEventListener('click', function (e) {
    var m = main(); if (!m || S.tab !== 'cal') return;
    var card = e.target.closest('.ad-appt[data-aid]');
    if (card && m.contains(card) && !e.target.closest('button, a, summary, details, input, textarea')) { var ca = findAppt(card.dataset.aid); if (ca) apptPanel(ca); return; }
    var b = e.target.closest('button'); if (!b || !m.contains(b)) return;
    if (b.dataset.view) { if (S.view !== b.dataset.view) { S.view = b.dataset.view; loading(); cal(); } return; }
    if (b.dataset.w != null) { S.week = b.dataset.w === '0' ? addDays(S.today, -dow(S.today)) : addDays(S.week, +b.dataset.w); loading(); cal(); return; }
    if (b.dataset.mo != null) { S.month = b.dataset.mo === '0' ? S.today.slice(0, 7) : addMonths(S.month, +b.dataset.mo); loading(); cal(); return; }
    if (b.id === 'block-mode') { S.blockMode = !S.blockMode; drawCal(); return; }
    if (b.dataset.todo === 'remind') return remindersDialog();
    if (b.dataset.todo === 'news') return newsDialog();
    if (b.id === 'remind') return remindersDialog();
    if (b.dataset.heroshare != null) return shareDialog(null);
    if (b.id === 'share-free') return shareDialog(S.view === 'day' && S.day >= S.today ? { day: S.day } : null);
    if (b.dataset.dday) { S.day = b.dataset.dday; drawDay(); return; }
    if (b.dataset.ds) { S.dstart = addDays(S.dstart, +b.dataset.ds); S.day = S.today >= S.dstart && S.today <= addDays(S.dstart, 13) ? S.today : S.dstart; loading(); cal(); return; }
    if (b.dataset.shareday) return shareDialog({ day: b.dataset.shareday });
    if (b.id === 'news-open') return newsDialog();
    if (b.id === 'news-seen') return markSeen();
    if (b.dataset.mday) {
      var md = b.dataset.mday;
      if (S.blockMode) return md < S.today ? toast('אי אפשר לחסום יום שעבר') : toggleDay(md);
      S.view = 'week'; S.week = addDays(md, -dow(md)); loading(); cal(); return;
    }
    if (b.dataset.day) return toggleDay(b.dataset.day);
    var p = (b.dataset.free || b.dataset.lock || b.dataset.unblock || b.dataset.open || '').split('|'), dd = p[0], mm = +p[1];
    if (b.dataset.lock) return lockSlot(dd, mm);
    if (b.dataset.unblock) return releaseSlot(dd, mm);
    if (b.dataset.open) return openSlot(dd, mm);
    if (b.dataset.free) return newAppt({ date: dd, time: tm(mm) });
    if (b.dataset.appt) {
      if (S.blockMode) return toast('יש כאן תור. כדי לחסום את השעה – קודם להזיז או לבטל אותו.');
      var ap = findAppt(b.dataset.appt); return ap && apptPanel(ap);
    }
    runOp(b);
  });

  /* every action ends with a toast that can take it back */
  function undo(fn) { return { label: UNDO, fn: function () { Promise.resolve(fn()).then(function (x) { toast(x && x.ok ? 'הפעולה בוטלה' : 'לא הצלחתי לבטל. ' + (x ? errMsg(x) : '')); refresh(); }); } }; }
  function runOp(b) {
    if (!b.dataset.op) return;
    var det = b.closest('details'); if (det) det.open = false;
    var a = findAppt(b.dataset.id); if (!a) return;
    var op = b.dataset.op;
    if (op === 'wa') return waMenu(a);
    if (op === 'copy') { navigator.clipboard.writeText(a.link).then(function () { toast('הקישור הועתק'); }, function () { toast('לא הצלחתי להעתיק'); }); return; }
    if (op === 'move') return moveAppt(a);
    if (op === 'arrive') {
      var was = !!a.arrivedAt;
      return api('arrival', { id: a.id, on: !was }).then(function (r) {
        if (!r.ok) return toast(errMsg(r));
        refresh();
        toast(r.arrivedAt ? 'סומן: אישרה הגעה ✓' : 'הסימון הוסר', undo(function () { return api('arrival', { id: a.id, on: was }); }));
      });
    }
    var prev = a.status, back = undo(function () { return api('status', { id: a.id, status: prev }); });
    if (op === 'cancel') {
      return confirmDialog('לבטל את התור?', a.name + ' · ' + a.serviceName + ' · ' + dateHe(a.date) + ' בשעה ' + tm(a.startMin) + '. השעה תתפנה לזימון' + (a.voucherCode ? ' והשובר יחזור להיות פעיל.' : '.'), 'כן, לבטל', true)
        .then(function (go) {
          if (!go) return;
          api('status', { id: a.id, status: 'cancelled' }).then(function (r) {
            if (!r.ok) return toast(errMsg(r));
            refresh();
            waMenu(Object.assign({}, a, { status: 'cancelled' }), 'התור בוטל. לעדכן את ' + first(a.name) + '?');
            toast('התור בוטל', a.date >= S.today ? [back, { label: 'לפרסם שהתפנה תור', fn: function () { shareDialog({ day: a.date }); } }] : back);
          });
        });
    }
    var status = op === 'no_show' ? 'no_show' : 'confirmed';
    api('status', { id: a.id, status: status }).then(function (r) {
      if (!r.ok) return toast(errMsg(r));
      refresh();
      toast(status === 'no_show' ? 'סומן "לא הגיעה"' : 'התור חזר להיות מאושר', back);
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
        refresh();
        waMenu(r.appointment ? Object.assign({}, a, r.appointment) : a, 'התור הוזז. לעדכן את ' + first(a.name) + '?');
        toast('התור הוזז ✓', undo(function () { return api('move', { id: a.id, date: a.date, startMin: a.startMin }); }));
      });
    }, { ok: 'שמירת המועד החדש' });
    slotPicker(d.querySelector('form'), function () { return a.serviceId; }, a.token);
  }

  /* a new appointment starts from the client: who → which treatment → when. The date and time fields stay, quick buttons fill them. */
  function newAppt(pre) {
    pre = pre || {};
    if (document.querySelector('dialog.ad-dlg-new')) return;
    Promise.all([loadSettings(), loadClients()]).then(function (res) {
      if (!res[0].ok) return toast(errMsg(res[0]));
      var svcs = ((S.settings && S.settings.services) || []).slice().sort(function (x, y) { return x.sort - y.sort; }), clients = res[1].ok ? res[1].clients : [];
      var sel = (svcs.filter(function (x) { return x.active; })[0] || svcs[0] || {}).id || '', date0 = pre.date || S.today, days = [];
      for (var i = 0; i < 5; i++) days.push(addDays(S.today, i));
      var d = dialog('תור חדש',
        '<fieldset class="ad-na"><legend><i>1</i>לקוחה</legend>' +
        '<div class="ad-na-who"><label for="na-n">שם מלא</label><input id="na-n" name="name" required maxlength="60" autocomplete="off" placeholder="מקלידים שתי אותיות ובוחרים מהרשימה" value="' + esc(pre.name || '') + '"><div class="ad-na-sug" id="na-sug" hidden></div></div>' +
        '<div><label for="na-p">טלפון נייד</label><input id="na-p" name="phone" type="tel" required dir="ltr" placeholder="050-1234567" pattern="[0-9\\s\\-+]{9,15}" value="' + esc(pre.phone ? phoneFmt(pre.phone) : '') + '"></div>' +
        '<p class="ad-hint" id="na-known" role="status"></p></fieldset>' +
        '<fieldset class="ad-na"><legend><i>2</i>טיפול</legend><input type="hidden" name="svc" value="' + esc(sel) + '"><div class="ad-na-svc" role="radiogroup" aria-label="טיפול">' + svcs.map(function (x) {
          return '<button type="button" role="radio" aria-checked="' + (x.id === sel) + '" data-svc="' + esc(x.id) + '"><b>' + esc(x.name) + (x.active ? '' : ' (כבוי)') + '</b><span>' + x.durationMin + ' דק׳' + (x.price ? ' · ' + money(x.price) : '') + '</span><small></small></button>';
        }).join('') + '</div></fieldset>' +
        '<fieldset class="ad-na"><legend><i>3</i>מתי</legend>' +
        '<div class="ad-row"><div><label for="na-d">תאריך</label><input id="na-d" name="date" type="date" required value="' + date0 + '"></div>' +
        '<div><label for="na-t">שעה</label><input id="na-t" name="time" type="time" step="300" required value="' + (pre.time || '') + '"></div></div>' +
        '<p class="ad-na-q">בחירה מהירה</p><div class="ad-chips ad-na-days">' + days.map(function (x, k) {
          return '<button type="button" class="ad-chip pick' + (x === date0 ? ' on' : '') + '" data-qd="' + x + '">' + (k === 0 ? 'היום' : k === 1 ? 'מחר' : 'יום ' + DAYS_S[dow(x)] + ' ' + dShort(x)) + '</button>';
        }).join('') + '</div><div class="ad-slots"></div></fieldset>' +
        '<details class="ad-opt"><summary>שובר או הערה (לא חובה)</summary><div><label for="na-v">קוד שובר</label><input id="na-v" name="voucher" dir="ltr" placeholder="DEBI-XXXXXX"></div>' +
        '<div><label for="na-o">הערה</label><input id="na-o" name="note" maxlength="300"></div></details>' +
        '<p class="ad-na-sum" id="na-sum" aria-live="polite"></p>' +
        '<label class="ad-check"><input type="checkbox" name="sendwa" checked> לפתוח הודעת אישור בוואטסאפ אחרי הקביעה</label>', function (f) {
        if (!f.svc.value) return 'צריך לבחור טיפול';
        return api('create', { serviceId: f.svc.value, date: f.date.value, startMin: toMin(f.time.value), name: f.name.value, phone: f.phone.value, voucher: f.voucher.value, note: f.note.value })
          .then(function (r) {
            if (!r.ok) return r.error === 'fields' ? 'בדקי שהשם מלא (לפחות 2 אותיות) והטלפון נייד תקין' : errMsg(r);
            var ap = r.appointment;
            if (S.view === 'week') S.week = addDays(f.date.value, -dow(f.date.value));
            S.clients = null; refresh();
            if (f.sendwa.checked) waMenu(ap, 'התור נוסף. לשלוח אישור ל' + first(ap.name) + '?');
            toast('התור נקבע ✓', undo(function () { return api('status', { id: ap.id, status: 'cancelled' }); }));
          });
      }, { ok: 'קביעת התור' });
      d.classList.add('ad-dlg-wide', 'ad-dlg-new');
      var f = d.querySelector('form'), sug = f.querySelector('#na-sug'), known = f.querySelector('#na-known'), picked = null, touched = false;
      var visitsTxt = function (c) { return c.visits === 1 ? 'ביקור אחד' : c.visits ? c.visits + ' ביקורים' : 'עוד לא ביקרה'; };
      function sum() {
        var sv = svcs.filter(function (x) { return x.id === f.svc.value; })[0], t = toMin(f.time.value), nm = f.name.value.trim();
        f.querySelector('#na-sum').textContent = [nm, sv && sv.name, f.date.value ? (relDay(f.date.value) || dateHe(f.date.value)) + (isNaN(t) ? '' : ' ב-' + tm(t)) : '', sv && sv.price ? money(sv.price) : ''].filter(Boolean).join(' · ');
        f.querySelectorAll('[data-qd]').forEach(function (x) { x.classList.toggle('on', x.dataset.qd === f.date.value); });
      }
      function setSvc(id) {
        f.svc.value = id;
        f.querySelectorAll('[data-svc]').forEach(function (x) { x.setAttribute('aria-checked', x.dataset.svc === id); });
        f.svc.dispatchEvent(new Event('change')); sum();
      }
      function lastSvc(id) {
        f.querySelectorAll('[data-svc]').forEach(function (x) { x.querySelector('small').textContent = id && x.dataset.svc === id ? 'בפעם הקודמת' : ''; });
        if (id && !touched && svcs.some(function (x) { return x.id === id; })) setSvc(id);
      }
      function drawSug() {
        var q = f.name.value.trim().toLowerCase();
        if (q.length < 2 || (picked && picked.name === f.name.value)) { sug.hidden = true; sug.innerHTML = ''; return; }
        var res = clients.filter(function (c) { return c.name.toLowerCase().indexOf(q) > -1; })
          .sort(function (x, y) { return (y.name.toLowerCase().indexOf(q) === 0) - (x.name.toLowerCase().indexOf(q) === 0) || x.name.localeCompare(y.name, 'he'); }).slice(0, 5);
        sug.innerHTML = res.map(function (c) {
          return '<button type="button" data-pick="' + esc(c.phone) + '"><b>' + esc(c.name) + '</b><span dir="ltr">' + phoneFmt(c.phone) + '</span><small>' + visitsTxt(c) + '</small></button>';
        }).join('') + '<button type="button" class="new" data-pick="">' + ic('plus') + 'לקוחה חדשה בשם "' + esc(f.name.value.trim()) + '"</button>';
        sug.hidden = false;
      }
      function pick(c) {
        picked = c || { name: f.name.value }; sug.hidden = true; sug.innerHTML = '';
        if (!c) { known.textContent = 'לקוחה חדשה. נשאר להוסיף טלפון.'; lastSvc(''); f.phone.focus(); return sum(); }
        f.name.value = c.name; f.phone.value = phoneFmt(c.phone);
        known.textContent = 'לקוחה קיימת · ' + visitsTxt(c) + (c.last ? ' · ביקור אחרון ' + dFull(c.last) : '');
        get('client', { phone: c.phone }).then(function (r) {
          if (!r.ok || picked !== c) return;
          var la = (r.appointments || []).filter(function (x) { return x.status === 'confirmed' && isPast(x); }).sort(function (x, y) { return x.date === y.date ? y.startMin - x.startMin : x.date < y.date ? 1 : -1; })[0];
          lastSvc(la ? la.serviceId : '');
        });
        sum();
      }
      f.name.addEventListener('input', function () { if (picked && picked.name !== f.name.value) { picked = null; known.textContent = ''; lastSvc(''); } drawSug(); });
      f.phone.addEventListener('input', function () {
        if (picked && picked.phone) return;
        var p = f.phone.value.replace(/\D/g, '').replace(/^972/, '0'), c = p.length >= 9 && clients.filter(function (x) { return x.phone === p; })[0];
        known.textContent = c ? 'המספר הזה שייך ללקוחה קיימת: ' + c.name : known.textContent.indexOf('המספר הזה') === 0 ? '' : known.textContent;
      });
      f.addEventListener('click', function (e) {
        var p = e.target.closest('[data-pick]'), sv = e.target.closest('[data-svc]'), qd = e.target.closest('[data-qd]');
        if (p) return pick(p.dataset.pick ? clients.filter(function (c) { return c.phone === p.dataset.pick; })[0] : null);
        if (sv) { touched = true; return setSvc(sv.dataset.svc); }
        if (qd) { f.date.value = qd.dataset.qd; f.date.dispatchEvent(new Event('change', { bubbles: true })); }
      });
      f.addEventListener('input', sum); f.addEventListener('change', sum);
      slotPicker(f, function () { return f.svc.value; }, '', true);
      if (pre.phone) { var pc = clients.filter(function (c) { return c.phone === pre.phone; })[0]; if (pc) pick(pc); }
      sum();
      if (pre.name || pre.phone) { var tf = pre.time ? f.name : f.time; if (!pre.time) setTimeout(function () { tf.focus(); }, 0); } else f.name.focus();
    });
  }

  /* ---------- blocks & extra slots ---------- */
  function blocks() {
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, blocks);
      var t = r.today, sat = addDays(t, 6 - dow(t)), nextSun = addDays(sat, 1), M = model();
      S.today = t;
      var presets = [['היום', t, t], ['מחר', addDays(t, 1), addDays(t, 1)], ['שארית השבוע', t, sat], ['השבוע הבא', nextSun, addDays(nextSun, 6)]];
      function closed(b) {
        var n = 0, d = b.dateFrom < t ? t : b.dateFrom;
        for (var i = 0; d <= b.dateTo && i < 400; i++, d = addDays(d, 1)) {
          n += M.slots(d).filter(function (m) { return !M.past(d, m) && (b.startMin == null || (m < b.endMin && m + SLOT > b.startMin)); }).length;
        }
        return n === 0 ? 'לא סוגרת שעות פתוחות' : n === 1 ? 'סוגרת שעה פתוחה אחת' : 'סוגרת ' + n + ' שעות פתוחות';
      }
      var groups = {}, order = [];
      r.blocks.forEach(function (b) { var k = (b.dateFrom < t ? t : b.dateFrom).slice(0, 7); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(b); });
      var bl = order.map(function (k) {
        return '<h4 class="ad-month-h">' + monthName(k) + '</h4><div class="ad-list">' + groups[k].map(function (b) {
          return '<div class="ad-v"><span><b>' + esc(blockWhen(b)) + '</b> · ' + blockHrs(b) + (b.note ? ' · ' + esc(b.note) : '') + '<br><small>' + closed(b) + '</small></span>' +
            '<span class="ops"><button class="ad-btn sm ghost" type="button" data-eb="' + b.id + '">עריכה</button><button class="ad-btn sm danger" type="button" data-rb="' + b.id + '">הסרה</button></span></div>';
        }).join('') + '</div>';
      }).join('') || '<p class="ad-empty">אין חסימות קרובות</p>';
      var ex = r.extras.map(function (x) {
        return '<div><span><b>' + esc(dateHe(x.date)) + '</b> · ' + tm(x.startMin) + '</span><button class="ad-btn sm danger" type="button" data-rx="' + x.id + '">הסרה</button></div>';
      }).join('') || '<p class="ad-empty">אין שעות נוספות</p>';
      setMain(
        '<section class="ad-card"><h2>חסימה מהירה</h2><p class="ad-hint">לחיצה אחת חוסמת ימים שלמים. אפשר לבטל מיד מההודעה שמופיעה למטה.</p><div class="ad-presets">' +
        presets.map(function (p, i) { return '<button class="ad-btn ghost" type="button" data-preset="' + i + '">' + p[0] + ' <small>' + (p[1] === p[2] ? dShort(p[1]) : dShort(p[1]) + '–' + dShort(p[2])) + '</small></button>'; }).join('') +
        '</div><p class="ad-tip">לחסימה או פתיחה של שעות בודדות בלחיצה – בטבלת השבוע ביומן. <button class="ad-link" type="button" id="go-grid">לחסימה ביומן ←</button></p></section>' +
        '<section class="ad-card"><h2>חופשה או טווח תאריכים</h2><p class="ad-hint">ימים או שעות שבהם לא יהיה אפשר לקבוע תור באתר. תורים שכבר נקבעו לא מתבטלים.</p>' +
        '<form id="bf" novalidate><div class="ad-row"><div><label for="b-f">מתאריך</label><input id="b-f" name="from" type="date" required min="' + t + '" value="' + t + '"></div>' +
        '<div><label for="b-t">עד תאריך (כולל)</label><input id="b-t" name="to" type="date" required min="' + t + '" value="' + t + '"></div></div>' +
        '<label class="ad-check" data-mt="10"><input type="checkbox" name="part"> רק חלק מהיום</label>' +
        '<div class="ad-row" data-mt="10" id="b-hours" hidden><div><label for="b-s">משעה</label><input id="b-s" name="s" type="time" step="300"></div><div><label for="b-e">עד שעה</label><input id="b-e" name="e" type="time" step="300"></div></div>' +
        '<div class="ad-row" data-mt="10"><div><label for="b-n">הערה (לעצמך)</label><input id="b-n" name="note" placeholder="חופשה, חג, סידורים…" maxlength="80"></div><button class="ad-btn">הוספת חסימה</button></div><p class="ad-msg" role="alert"></p></form></section>' +
        '<section class="ad-card"><h2>חסימות קרובות</h2>' + bl + '</section>' +
        '<section class="ad-card"><h2>שעה נוספת חריגה</h2><p class="ad-hint">פותחת לזימון שעה שלא קיימת בשעות הקבועות, ביום מסוים. (אפשר גם ב"+ לפתוח" בטבלת השבוע.)</p><form id="xf" class="ad-row" novalidate><div><label for="x-d">תאריך</label><input id="x-d" name="d" type="date" required min="' + t + '" value="' + t + '"></div>' +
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
        addBlockFlow({ dateFrom: bf.from.value, dateTo: bf.to.value, startMin: part ? s : null, endMin: part ? en : null, note: bf.note.value })
          .then(function (err) { if (err && err !== 'cancel') msg.textContent = err; });
      };
      var xf = document.getElementById('xf');
      xf.onsubmit = function (e) {
        e.preventDefault();
        if (!xf.d.value || isNaN(toMin(xf.t.value))) return toast('צריך לבחור תאריך ושעה');
        openSlot(xf.d.value, toMin(xf.t.value));
      };
      document.getElementById('go-grid').onclick = function () { S.view = 'week'; S.week = null; S.blockMode = true; setTab('cal'); };
      var byId = function (list, id) { return list.filter(function (x) { return x.id === id; })[0]; };
      main().querySelectorAll('[data-preset]').forEach(function (b) {
        b.onclick = function () { var p = presets[+b.dataset.preset]; addBlockFlow({ dateFrom: p[1], dateTo: p[2], startMin: null, endMin: null, note: p[0] === 'היום' || p[0] === 'מחר' ? '' : p[0] }, 'נחסם: ' + p[0]); };
      });
      main().querySelectorAll('[data-rb]').forEach(function (b) { b.onclick = function () { var x = byId(r.blocks, b.dataset.rb); if (x) removeBlockU(x); }; });
      main().querySelectorAll('[data-eb]').forEach(function (b) { b.onclick = function () { var x = byId(r.blocks, b.dataset.eb); if (x) editBlock(x); }; });
      main().querySelectorAll('[data-rx]').forEach(function (b) {
        b.onclick = function () {
          var x = byId(r.extras, b.dataset.rx); if (!x) return;
          api('removeExtra', { id: x.id }).then(function (y) {
            if (!y.ok) return toast(errMsg(y));
            blocks();
            undoToast('השעה הנוספת הוסרה', function () { return api('addExtra', { date: x.date, startMin: x.startMin }).then(function (z) { return z.ok; }); });
          });
        };
      });
    });
  }
  function editBlock(b) {
    var part = b.startMin != null;
    var d = dialog('עריכת חסימה', '<div class="ad-row"><div><label for="eb-f">מתאריך</label><input id="eb-f" name="from" type="date" required value="' + b.dateFrom + '"></div>' +
      '<div><label for="eb-t">עד תאריך (כולל)</label><input id="eb-t" name="to" type="date" required value="' + b.dateTo + '"></div></div>' +
      '<label class="ad-check"><input type="checkbox" name="part"' + (part ? ' checked' : '') + '> רק חלק מהיום</label>' +
      '<div class="ad-row" id="eb-hours"' + (part ? '' : ' hidden') + '><div><label for="eb-s">משעה</label><input id="eb-s" name="s" type="time" step="300" value="' + (part ? tm(b.startMin) : '') + '"></div>' +
      '<div><label for="eb-e">עד שעה</label><input id="eb-e" name="e" type="time" step="300" value="' + (part ? tm(b.endMin) : '') + '"></div></div>' +
      '<div><label for="eb-n">הערה</label><input id="eb-n" name="note" maxlength="80" value="' + esc(b.note || '') + '"></div>', function (f) {
      var p = f.part.checked, s = toMin(f.s.value), en = toMin(f.e.value);
      if (f.to.value < f.from.value) return 'תאריך הסיום צריך להיות אחרי תאריך ההתחלה';
      if (p && !(s >= 0 && en > s)) return 'שעת הסיום צריכה להיות אחרי שעת ההתחלה';
      return addBlockRaw({ dateFrom: f.from.value, dateTo: f.to.value, startMin: p ? s : null, endMin: p ? en : null, note: f.note.value }).then(function (x) {
        if (!x.ok) return errMsg(x);
        return api('removeBlock', { id: b.id }).then(function (y) {
          if (!y.ok) { if (x.block) removeBlockId(x.block.id); return errMsg(y); }
          refreshAfterBlocks();
          undoToast('החסימה עודכנה', function () { return (x.block ? removeBlockId(x.block.id) : Promise.resolve()).then(function () { return addBlockRaw(b); }).then(function (z) { return z.ok; }); });
        });
      });
    }, { ok: 'שמירה' });
    var f = d.querySelector('form');
    f.from.onchange = function () { if (f.to.value < f.from.value) f.to.value = f.from.value; f.to.min = f.from.value; };
    f.part.onchange = function () { d.querySelector('#eb-hours').hidden = !f.part.checked; };
  }

  /* ---------- hours & settings: one subject at a time, every change saves itself ---------- */
  function hours() {
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, hours);
      var c = JSON.parse(JSON.stringify(r.config)), A = r.autoRemind || {};
      var SECS = [['hrs', 'שעות קבלה', 'שעות התחלה לכל יום'], ['rules', 'כללי זימון', 'טווח, מינימום וביטולים'], ['texts', 'טקסטים ללקוחה', 'כתובת, הכנה ומדיניות'], ['wa', 'תזכורות', 'תזכורת אוטומטית ב-SMS']];
      function autoCard() {
        var st = !A.configured ? '<span class="ad-pill">עוד לא מחובר</span>' : A.enabled ? '<span class="ad-pill on">פועל</span>' : '<span class="ad-pill">כבוי</span>';
        var L = A.last, last = L ? 'ריצה אחרונה: ' + sentTime(L.at) + ' · נשלחו ' + L.sent + ' מתוך ' + L.total + (L.already ? ' (' + L.already + ' כבר קיבלו תזכורת)' : '') + (L.failed && L.failed.length ? ' · לא נשלחו: ' + L.failed.map(function (x) { return x.name; }).join(', ') : '') : '';
        return '<div id="auto-rem"><div class="ad-card-h"><h2>תזכורות אוטומטיות ' + autoVia(A) + '</h2>' + st + '</div>' +
          '<p class="ad-hint">כל יום בסביבות 17:00 נשלחת תזכורת ' + autoVia(A) + ' לכל לקוחה שיש לה תור מחר, עם קישור לאישור הגעה, להזזה או לביטול. לקוחה שכבר קיבלה תזכורת בוואטסאפ בלחיצה לא תקבל שוב.</p>' +
          '<p class="ad-hint">תזכורת ידנית בוואטסאפ נשארת כמו שהיא: מ"תזכורות למחר" ביומן.</p>' +
          '<label class="ad-check ad-switch"><input type="checkbox" id="ar-on"' + (A.enabled ? ' checked' : '') + (A.configured ? '' : ' disabled') + '> שליחה אוטומטית כל יום</label>' +
          '<p class="ad-hint" data-mt="12">ככה תיראה ההודעה:</p><p class="ad-share-text">' + esc(A.preview || '') + '</p>' +
          (A.configured
            ? '<div class="ad-row" data-mt="12"><div><label for="ar-phone">הודעת ניסיון למספר</label><input id="ar-phone" type="tel" inputmode="tel" autocomplete="off" placeholder="05X-XXXXXXX"></div><button class="ad-btn ghost" type="button" id="ar-test">שליחת ניסיון</button><button class="ad-btn ghost" type="button" id="ar-now">לשלוח עכשיו את התזכורות של מחר</button></div>'
            : '<p class="ad-tip">כדי להפעיל צריך לחבר חשבון SMS (019 SMS) של ' + 'דבי' + ': שם משתמש, טוקן ושם שולח, בהגדרות השרת. עד אז אפשר להמשיך לשלוח תזכורות בלחיצה, מ"תזכורות למחר" ביומן.</p>') +
          (last ? '<p class="ad-hint" data-mt="12">' + esc(last) + '</p>' : '') + '</div>';
      }
      if (!SECS.some(function (s) { return s[0] === S.hsec; })) S.hsec = 'hrs';
      function drawHours() {
        document.getElementById('hours-box').innerHTML = c.hours.map(function (list, d) {
          return '<div class="d"><b>' + DAYS[d] + '</b><div class="ad-chips">' + (list.length ? list.map(function (m, i) {
            return '<span class="ad-chip">' + tm(m) + '<button type="button" aria-label="הסרת ' + tm(m) + ' מיום ' + DAYS[d] + '" data-del="' + d + ':' + i + '">×</button></span>';
          }).join('') : '<span class="ad-closed">סגור</span>') +
            '<span class="ad-chip-add"><input type="time" step="300" aria-label="שעה חדשה ליום ' + DAYS[d] + '" data-in="' + d + '"><button type="button" data-add="' + d + '" aria-label="הוספת השעה ליום ' + DAYS[d] + '">+</button></span></div></div>';
        }).join('');
      }
      var pane = function (id, html) { return '<section class="ad-card ad-set-pane" id="set-' + id + '" role="tabpanel"' + (S.hsec === id ? '' : ' hidden') + '>' + html + '</section>'; };
      var N = function (id, label, hint, attrs, val) { return '<div class="ad-field"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="number" inputmode="decimal" ' + attrs + ' value="' + val + '"><small>' + hint + '</small></div>'; };
      setMain('<div class="ad-set"><nav class="ad-set-nav" role="tablist" aria-label="נושאי ההגדרות">' + SECS.map(function (s) {
        return '<button type="button" role="tab" data-sec="' + s[0] + '" aria-selected="' + (S.hsec === s[0]) + '"><b>' + s[1] + '</b><small>' + s[2] + '</small></button>';
      }).join('') + '</nav><div class="ad-set-body"><p class="ad-autosave" id="cfg-state" role="status">' + ic('check') + '<span>כל שינוי נשמר מעצמו</span></p>' +
        pane('hrs', '<h2>שעות התחלה קבועות</h2><p class="ad-hint">בכל יום – השעות שבהן אפשר להתחיל טיפול. יום בלי שעות = סגור. להוספה: בוחרים שעה ולוחצים +.</p><div class="ad-hours" id="hours-box"></div>' +
          '<div class="ad-row" data-mt="12"><button class="ad-btn ghost sm" type="button" id="copy-sun">העתקת השעות של יום ראשון לימים ב׳–ה׳</button></div>') +
        pane('rules', '<h2>כללי זימון</h2><p class="ad-hint">מה מותר ללקוחה לעשות לבד בעמוד הזימון.</p><div class="ad-fields">' +
          N('hz', 'כמה ימים קדימה אפשר לקבוע', 'בין 7 ל-365 ימים', 'min="7" max="365"', c.horizonDays) +
          N('ml', 'לפחות כמה שעות לפני התור', 'למשל 3: אי אפשר לקבוע תור שמתחיל בעוד פחות מ-3 שעות', 'min="0" max="48" step="0.5"', c.minLeadMin / 60) +
          N('cw', 'ביטול או הזזה עצמיים עד (שעות לפני)', 'אחרי זה הלקוחה צריכה לפנות אלייך', 'min="0" max="168"', c.cancelWindowH) +
          N('mx', 'מקסימום תורים עתידיים לטלפון', 'כמה תורים פתוחים מותר לאותו מספר', 'min="1" max="20"', c.maxFuturePerPhone) + '</div>') +
        pane('texts', '<h2>טקסטים ללקוחה</h2><p class="ad-hint">מופיעים בעמוד הזימון, בעמוד התור האישי ובהודעות הוואטסאפ.</p>' +
          '<div><label for="t-address">כתובת</label><input id="t-address" maxlength="600" value="' + esc(c.texts.address) + '"></div>' +
          '<div data-mt="10"><label for="t-prep">לפני שמגיעים</label><textarea id="t-prep" maxlength="600" rows="3">' + esc(c.texts.prep) + '</textarea></div>' +
          '<div data-mt="10"><label for="t-policy">מדיניות ביטול</label><textarea id="t-policy" maxlength="600" rows="3">' + esc(c.texts.policy) + '</textarea></div>') +
        pane('wa', autoCard()) + '</div></div>');
      drawHours();
      var stateEl = document.getElementById('cfg-state'), timer = null, busy = false, again = false;
      function state(kind, text) { stateEl.className = 'ad-autosave ' + kind; stateEl.querySelector('span').textContent = text; }
      var v = function (id) { return document.getElementById(id).value; };
      function save() {
        if (!document.getElementById('cfg-state')) return;
        if (busy) { again = true; return; }
        var nums = { horizonDays: +v('hz'), minLeadMin: Math.round(+v('ml') * 60), cancelWindowH: +v('cw'), maxFuturePerPhone: +v('mx') };
        var bad = !(Number.isInteger(nums.horizonDays) && nums.horizonDays >= 7 && nums.horizonDays <= 365) ? 'hz' : !(nums.minLeadMin >= 0 && nums.minLeadMin <= 2880) ? 'ml' :
          !(Number.isInteger(nums.cancelWindowH) && nums.cancelWindowH >= 0 && nums.cancelWindowH <= 168) ? 'cw' : !(Number.isInteger(nums.maxFuturePerPhone) && nums.maxFuturePerPhone >= 1 && nums.maxFuturePerPhone <= 20) ? 'mx' : '';
        main().querySelectorAll('.ad-field.bad').forEach(function (x) { x.classList.remove('bad'); });
        if (bad) { document.getElementById(bad).closest('.ad-field').classList.add('bad'); state('bad', 'לא נשמר: אחד המספרים בכללי הזימון מחוץ לטווח'); return; }
        busy = true; state('busy', 'שומרת…');
        api('config', { config: Object.assign({ hours: c.hours, texts: { address: v('t-address'), prep: v('t-prep'), policy: v('t-policy') } }, nums) }).then(function (x) {
          busy = false;
          if (!x.ok) { state('bad', 'לא נשמר. ' + errMsg(x)); return; }
          S.settings = null;
          if (again) { again = false; return save(); }
          S.dirty = false; state('ok', 'נשמר');
        });
      }
      function queue(now) { S.dirty = true; state('busy', 'שומרת…'); clearTimeout(timer); timer = setTimeout(save, now ? 0 : 800); }
      function addTime(d) {
        var inp = main().querySelector('[data-in="' + d + '"]'), m = toMin(inp.value);
        if (isNaN(m)) { toast('בחרי שעה ואז +'); inp.focus(); return; }
        if (c.hours[d].indexOf(m) > -1) { toast('השעה כבר קיימת'); return; }
        c.hours[d].push(m); c.hours[d].sort(function (x, y) { return x - y; });
        drawHours(); queue(true);
        main().querySelector('[data-in="' + d + '"]').focus();
      }
      main().addEventListener('click', function (e) {
        var sec = e.target.closest('[data-sec]'), del = e.target.closest('[data-del]'), add = e.target.closest('[data-add]');
        if (sec) {
          S.hsec = sec.dataset.sec;
          main().querySelectorAll('[data-sec]').forEach(function (b) { b.setAttribute('aria-selected', b === sec); });
          main().querySelectorAll('.ad-set-pane').forEach(function (p) { p.hidden = p.id !== 'set-' + S.hsec; });
          sec.scrollIntoView({ inline: 'center', block: 'nearest' });
          return;
        }
        if (del) { var p = del.dataset.del.split(':'); c.hours[+p[0]].splice(+p[1], 1); drawHours(); queue(true); return; }
        if (add) return addTime(+add.dataset.add);
        if (e.target.id === 'ar-test') {
          var ph = document.getElementById('ar-phone').value;
          if (!ph.replace(/\D/g, '')) { toast('הקלידי מספר טלפון'); return; }
          e.target.disabled = true;
          api('remindTest', { phone: ph }).then(function (x) { e.target.disabled = false; toast(x.ok ? 'נשלחה הודעת ניסיון ✓' : errMsg(x) + (x.detail ? ' (' + x.detail + ')' : '')); });
          return;
        }
        if (e.target.id === 'ar-now') {
          e.target.disabled = true;
          api('remindNow', {}).then(function (x) {
            e.target.disabled = false;
            if (!x.ok) return toast(errMsg(x));
            toast(!x.total ? 'אין תורים מחר' : 'נשלחו ' + x.sent + ' תזכורות' + (x.already ? ', ' + x.already + ' כבר קיבלו' : '') + (x.failed.length ? ', ' + x.failed.length + ' נכשלו' : ''));
            S.settings = null; hours();
          });
          return;
        }
        if (e.target.id === 'copy-sun') { for (var d = 1; d <= 4; d++) c.hours[d] = c.hours[0].slice(); drawHours(); queue(true); }
      });
      main().addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.in != null) { e.preventDefault(); addTime(+e.target.dataset.in); } });
      main().addEventListener('input', function (e) { if (e.target.dataset.in == null && e.target.closest('.ad-set-pane') && !e.target.closest('#auto-rem')) queue(); });
      main().addEventListener('change', function (e) {
        if (e.target.id !== 'ar-on') return;
        var on = e.target.checked; e.target.disabled = true;
        api('autoRemind', { enabled: on }).then(function (x) {
          e.target.disabled = false;
          if (!x.ok) { e.target.checked = !on; return toast(errMsg(x)); }
          A.enabled = on; S.settings = null; toast(on ? 'התזכורות האוטומטיות הופעלו ✓' : 'התזכורות האוטומטיות כובו');
          var p = document.querySelector('#auto-rem .ad-pill'); if (p) { p.textContent = on ? 'פועל' : 'כבוי'; p.classList.toggle('on', on); }
        });
      });
    });
  }

  /* ---------- treatments ---------- */
  function services() {
    var SVC_ERR = { last_service: 'חייב להישאר טיפול אחד לפחות. אפשר לכבות אותו במקום למחוק.', service_booked: 'יש תורים עתידיים לטיפול הזה, ולכן אי אפשר למחוק אותו. אפשר לכבות אותו, והוא לא יופיע בעמוד הזימון.', service_voucher: 'יש שובר פעיל לטיפול הזה, ולכן אי אפשר למחוק אותו. אפשר לכבות אותו במקום.', image: 'התמונה לא נשמרה. נסי תמונה אחרת (JPG או PNG).' };
    var svcMsg = function (x) { return SVC_ERR[x.error] || errMsg(x); };
    var pic = function (s) { return /^data:image\//.test(s.image || '') ? s.image : '../../assets/img/' + (s.image || 'svc-reflex.webp'); };
    var cnt = null, live = {};
    var meta = function (s) { return s.durationMin + ' דק׳' + (s.price == null ? '' : ' · ' + s.price + ' ₪') + (cnt ? ' · ' + (cnt[s.id] ? nApp(cnt[s.id]) + ' החודש' : 'אין תורים החודש') : ''); };
    /* the booking page's first step, as the client sees it: active treatments, in order, with what is being typed right now */
    function previewHtml(list) {
      var ul = document.getElementById('svcs'), ids = ul ? Array.prototype.map.call(ul.children, function (x) { return x.dataset.id; }) : list.map(function (s) { return s.id; });
      var on = ids.map(function (id) { var s = list.filter(function (x) { return x.id === id; })[0]; return s && Object.assign({}, s, live[id]); }).filter(function (s) { return s && s.active; });
      return '<div class="ad-phone"><p class="o">שלב 1 מתוך 4</p><h3>איזה טיפול מתאים לך היום?</h3>' + (on.map(function (s) {
        return '<div class="c"><img src="' + esc(pic(s)) + '" alt=""><div><b>' + esc(s.name) + '</b><em>' + s.durationMin + ' דק׳ · ' + (s.price != null ? '₪' + s.price : 'בתיאום') + '</em><span>' + esc(s.blurb || '') + '</span></div></div>';
      }).join('') || '<p class="e">אין טיפולים פתוחים לזימון. כרגע הלקוחה לא יכולה לקבוע תור.</p>') + '</div>';
    }
    function card(s, open) {
      return '<li class="ad-svc' + (s.active ? '' : ' off') + (open ? ' open' : '') + '" data-id="' + esc(s.id) + '"><div class="ad-svc-top">' +
        '<button type="button" class="ad-svc-grip" aria-label="שינוי סדר: גרירה, או חץ למעלה ולמטה">' + ic('grip') + '</button>' +
        '<button type="button" class="ad-svc-pic" aria-label="החלפת תמונה"><img src="' + esc(pic(s)) + '" alt="">' + ic('cam') + '</button>' +
        '<button type="button" class="ad-svc-ttl" aria-expanded="' + (open ? 'true' : 'false') + '"><b>' + esc(s.name) + '</b><span>' + esc(meta(s)) + '</span></button>' +
        '<span class="ad-svc-state" role="status"></span>' +
        '<label class="ad-tgl"><input type="checkbox" name="active"' + (s.active ? ' checked' : '') + '><i></i><span class="sr-only">פתוח לזימון</span></label>' +
        '<button type="button" class="ad-svc-open" aria-label="פרטי הטיפול">' + ic('chev') + '</button></div>' +
        '<form class="ad-svc-body" novalidate><div class="ad-row">' +
        '<div><label for="n-' + s.id + '">שם</label><input id="n-' + s.id + '" name="name" required maxlength="60" value="' + esc(s.name) + '"></div>' +
        '<div><label for="p-' + s.id + '">מחיר (₪)</label><input id="p-' + s.id + '" name="price" type="number" inputmode="numeric" min="0" value="' + (s.price == null ? '' : s.price) + '"></div>' +
        '<div><label for="d-' + s.id + '">משך</label><select id="d-' + s.id + '" name="durationMin">' + [30, 45, 60, 75, 90, 120].map(function (m) { return '<option' + (m === s.durationMin ? ' selected' : '') + ' value="' + m + '">' + m + ' דק׳</option>'; }).join('') + '</select></div></div>' +
        '<div data-mt="10"><label for="b-' + s.id + '">תיאור קצר (מופיע בכרטיס הטיפול בעמוד הזימון)</label><textarea id="b-' + s.id + '" name="blurb" maxlength="200" rows="2">' + esc(s.blurb || '') + '</textarea></div>' +
        '<div data-mt="10"><label for="o-' + s.id + '">הערה שמופיעה כשבוחרים את הטיפול</label><textarea id="o-' + s.id + '" name="note" maxlength="400" rows="2">' + esc(s.note || '') + '</textarea></div>' +
        '<div class="ad-svc-foot" data-mt="12"><button type="button" class="ad-btn ghost" data-act="pic">' + ic('cam') + 'החלפת תמונה</button>' +
        '<button type="button" class="ad-btn ghost danger" data-act="del">' + ic('trash') + 'מחיקת הטיפול</button></div></form></li>';
    }
    function draw(list, openId) {
      setMain('<div class="ad-svc-head"><p class="ad-hint">כל שינוי נשמר מעצמו. גוררים את הידית כדי לשנות את הסדר בעמוד הזימון. טיפול כבוי לא מופיע שם, ותורים שכבר נקבעו לא משתנים.</p>' +
        '<div class="ad-row"><button class="ad-btn ghost ad-prev-btn" type="button" id="svc-prev-open">' + ic('eye') + 'כך הלקוחה רואה</button><button class="ad-btn" type="button" id="svc-new">' + ic('plus') + 'טיפול חדש</button></div></div>' +
        '<div class="ad-svc-wrap"><ul class="ad-svcs" id="svcs">' + list.map(function (s) { return card(s, s.id === openId); }).join('') + '</ul>' +
        '<aside class="ad-prev" aria-label="תצוגה מקדימה של עמוד הזימון"><p class="ad-prev-h">' + ic('eye') + 'כך הלקוחה רואה · מתעדכן תוך כדי הקלדה</p><div id="svc-prev"></div></aside></div><input type="file" id="svc-file" accept="image/*" hidden>');
      var ul = document.getElementById('svcs'), file = document.getElementById('svc-file'), picFor = null;
      var preview = function () { var p = document.getElementById('svc-prev'); if (p) p.innerHTML = previewHtml(list); };
      preview();
      document.getElementById('svc-prev-open').onclick = function () {
        var d = dialog('כך הלקוחה רואה', '<div class="ad-prev in-dlg">' + previewHtml(list) + '</div>', function () {}, { noOk: true, cancel: 'סגירה' });
        d.classList.add('ad-dlg-prev');
      };
      if (!cnt) {
        get('appointments', { from: S.today.slice(0, 7) + '-01', to: monthEnd(S.today.slice(0, 7)) }).then(function (r) {
          if (!r.ok || !document.getElementById('svcs')) return;
          cnt = {}; r.appointments.forEach(function (a) { if (confirmed(a)) cnt[a.serviceId] = (cnt[a.serviceId] || 0) + 1; });
          Array.prototype.forEach.call(document.getElementById('svcs').children, function (li) { var s = list.filter(function (x) { return x.id === li.dataset.id; })[0]; if (s) li.querySelector('.ad-svc-ttl span').textContent = meta(s); });
        });
      }
      document.getElementById('svc-new').onclick = function () {
        api('service', { service: { name: 'טיפול חדש', active: false } }).then(function (x) {
          if (!x.ok) return toast(svcMsg(x));
          S.settings = null; live = {}; list.push(x.service); draw(list, x.service.id);
          var inp = document.getElementById('n-' + x.service.id); if (inp) { inp.focus(); inp.select(); }
          toast('נוסף טיפול חדש. הוא כבוי עד שתדליקי אותו ✓');
        });
      };
      file.onchange = function () {
        var f = file.files[0], li = picFor; file.value = '';
        if (!f || !li) return;
        shrink(f).then(function (url) { li.querySelector('.ad-svc-pic img').src = url; li._save({ image: url }); live[li.dataset.id] = Object.assign(live[li.dataset.id] || {}, { image: url }); preview(); }, function () { toast(SVC_ERR.image); });
      };
      Array.prototype.forEach.call(ul.children, function (li) { wire(li); });

      function wire(li) {
        var id = li.dataset.id, form = li.querySelector('form'), state = li.querySelector('.ad-svc-state'), pending = null, timer = null, busy = false;
        var cur = function () { return list.filter(function (s) { return s.id === id; })[0]; };
        function flush() {
          if (busy || !pending) return;
          var send = pending; pending = null; busy = true; state.textContent = 'שומרת…'; state.className = 'ad-svc-state';
          api('service', { service: Object.assign({ id: id }, send) }).then(function (x) {
            busy = false;
            if (!x.ok) { state.textContent = 'לא נשמר'; state.className = 'ad-svc-state bad'; toast(svcMsg(x)); }
            else {
              Object.assign(cur(), x.service); S.settings = null; if (!pending) { delete live[id]; preview(); }
              li.querySelector('.ad-svc-ttl b').textContent = x.service.name; li.querySelector('.ad-svc-ttl span').textContent = meta(x.service);
              li.classList.toggle('off', !x.service.active);
              if (!pending) { state.innerHTML = ic('check') + 'נשמר'; state.className = 'ad-svc-state ok'; }
            }
            li.classList.remove('wait'); S.dirty = !!ul.querySelector('.ad-svc.wait');
            if (pending) { li.classList.add('wait'); S.dirty = true; flush(); }
          });
        }
        li._save = function (p, now) {
          pending = Object.assign(pending || {}, p); li.classList.add('wait'); S.dirty = true;
          clearTimeout(timer); timer = setTimeout(flush, now ? 0 : 700);
        };
        form.addEventListener('input', function (e) {
          var el = e.target, v = el.value;
          if (el.name === 'name' && !v.trim()) { state.textContent = 'צריך שם לטיפול'; state.className = 'ad-svc-state bad'; return; }
          var p = {}; p[el.name] = el.name === 'price' ? (v === '' ? null : +v) : el.name === 'durationMin' ? +v : v; li._save(p, el.tagName === 'SELECT');
          live[id] = Object.assign(live[id] || {}, p); preview();
        });
        form.addEventListener('submit', function (e) { e.preventDefault(); });
        li.querySelector('[name="active"]').onchange = function () { li._save({ active: this.checked }, true); live[id] = Object.assign(live[id] || {}, { active: this.checked }); preview(); };
        var toggle = function () { var on = !li.classList.contains('open'); li.classList.toggle('open', on); li.querySelector('.ad-svc-ttl').setAttribute('aria-expanded', on ? 'true' : 'false'); };
        li.querySelector('.ad-svc-ttl').onclick = toggle; li.querySelector('.ad-svc-open').onclick = toggle;
        var choose = function () { picFor = li; file.click(); };
        li.querySelector('.ad-svc-pic').onclick = choose; form.querySelector('[data-act="pic"]').onclick = choose;
        form.querySelector('[data-act="del"]').onclick = function () {
          confirmDialog('למחוק את "' + cur().name + '"?', 'הטיפול יוסר מעמוד הזימון ומהרשימה. תורים שכבר התקיימו נשארים ביומן ובדוח ההכנסות.', 'מחיקה', true).then(function (go) {
            if (!go) return;
            api('serviceDelete', { id: id }).then(function (x) {
              if (!x.ok) return toast(svcMsg(x));
              S.settings = null; list.splice(list.indexOf(cur()), 1); li.remove(); preview(); toast('הטיפול נמחק ✓');
            });
          });
        };
        /* order: drag the handle (mouse or finger), or focus it and use the arrow keys */
        var grip = li.querySelector('.ad-svc-grip');
        var saveOrder = function () {
          var ids = Array.prototype.map.call(ul.children, function (x) { return x.dataset.id; });
          if (ids.join() === list.map(function (s) { return s.id; }).join()) return;
          list.sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); }); preview();
          api('serviceOrder', { ids: ids }).then(function (x) { if (!x.ok) return toast(svcMsg(x)); S.settings = null; toast('הסדר נשמר ✓'); });
        };
        grip.addEventListener('pointerdown', function (e) {
          e.preventDefault(); try { grip.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } ul.classList.add('dragging'); li.classList.add('drag');
          var move = function (ev) {
            var prev = li.previousElementSibling, next = li.nextElementSibling, r;
            if (prev && (r = prev.getBoundingClientRect()) && ev.clientY < r.top + r.height / 2) ul.insertBefore(li, prev);
            else if (next && (r = next.getBoundingClientRect()) && ev.clientY > r.top + r.height / 2) ul.insertBefore(next, li);
          };
          var up = function () {
            grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
            ul.classList.remove('dragging'); li.classList.remove('drag'); saveOrder();
          };
          grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
        });
        grip.addEventListener('keydown', function (e) {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
          e.preventDefault();
          var prev = li.previousElementSibling, next = li.nextElementSibling;
          if (e.key === 'ArrowUp' && prev) ul.insertBefore(li, prev); else if (e.key === 'ArrowDown' && next) ul.insertBefore(next, li); else return;
          grip.focus(); saveOrder();
        });
      }
    }
    /* a chosen photo → a small 4:3 picture kept with the treatment (no storage service needed) */
    function shrink(f) {
      return new Promise(function (res, rej) {
        if (!/^image\//.test(f.type) || f.size > 15e6) return rej();
        var fr = new FileReader(); fr.onerror = rej;
        fr.onload = function () {
          var im = new Image(); im.onerror = rej;
          im.onload = function () {
            var W = 640, H = 480, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
            var k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k;
            cv.getContext('2d').drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
            var out = '', q = 0.82, type = 'image/webp';
            if (cv.toDataURL(type, q).indexOf('data:image/webp') !== 0) type = 'image/jpeg';
            do { out = cv.toDataURL(type, q); q -= 0.12; } while (out.length > 150000 && q > 0.3);
            out.length > 150000 ? rej() : res(out);
          };
          im.src = fr.result;
        };
        fr.readAsDataURL(f);
      });
    }
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, services);
      draw(r.services.slice().sort(function (a, b) { return a.sort - b.sort; }));
    });
  }

  /* ---------- vouchers: each one a gift card; the form opens from "+ שובר חדש" ---------- */
  function vExpired(v) { return v.status === 'expired' || (v.status === 'active' && v.expiresOn && v.expiresOn < S.today); }
  function vState(v) { return vExpired(v) ? 'expired' : v.status; }
  function vouchers() {
    Promise.all([get('vouchers'), loadSettings()]).then(function (res) {
      var r = res[0]; if (!r.ok) return failView(r, vouchers);
      S.today = r.today;
      S.vouchers = r.vouchers; S.vnames = {}; r.services.forEach(function (s) { S.vnames[s.id] = s.name; });
      setMain('<div class="ad-vhead"><div class="ad-pills" role="group" aria-label="סינון לפי מצב" id="vpills"></div>' +
        '<input type="search" id="vq" placeholder="חיפוש לפי קוד או שם" aria-label="חיפוש שוברים" value="' + esc(S.vq) + '">' +
        '<button class="ad-btn pink" type="button" id="v-new">' + ic('plus') + 'שובר חדש</button></div><div class="ad-vgrid" id="vlist"></div>');
      document.getElementById('vq').oninput = function (e) { S.vq = e.target.value; drawVouchers(); };
      drawVouchers();
      if (main().dataset.bound) return;
      main().dataset.bound = '1';
      main().addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var det = b.closest('details'); if (det && !b.matches('summary')) det.open = false;
        if (b.id === 'v-new') return newVoucher();
        if (b.dataset.vpill) { S.vstatus = b.dataset.vpill; return drawVouchers(); }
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
  function newVoucher() {
    dialog('שובר מתנה חדש', '<div><label for="v-s">טיפול</label><select id="v-s" name="svc">' + serviceOptions('', true) + '</select></div>' +
      '<div class="ad-row"><div><label for="v-r">שם המקבלת</label><input id="v-r" name="rc" maxlength="60" autocomplete="off"></div>' +
      '<div><label for="v-e">בתוקף עד</label><input id="v-e" name="exp" type="date" min="' + S.today + '" value="' + addDays(S.today, 365) + '"></div></div>' +
      '<div><label for="v-n">הערה פנימית (מי קנתה, איך שולם)</label><input id="v-n" name="note" maxlength="200"></div>', function (f) {
      return api('voucher', { serviceId: f.svc.value || null, recipient: f.rc.value, expiresOn: f.exp.value, note: f.note.value }).then(function (x) {
        if (!x.ok) return errMsg(x);
        S.newVoucher = x.voucher.code; S.vstatus = 'active'; S.vq = '';
        toast('השובר נוצר ✓'); if (S.tab === 'vouchers') vouchers();
      });
    }, { ok: 'יצירת השובר' });
  }
  function voucherText(code) {
    var v = (S.vouchers || []).filter(function (x) { return x.code === code; })[0] || {};
    return 'שובר מתנה' + (v.serviceId && S.vnames[v.serviceId] ? ' ל' + S.vnames[v.serviceId] : ' לטיפול') + ' אצל דבי מנחם 🌿' + (v.recipient ? '\nעבור: ' + v.recipient : '') +
      '\nקוד: ' + code + (v.expiresOn ? '\nבתוקף עד ' + dFull(v.expiresOn) : '') + '\nלקביעת התור: ' + location.origin + '/booking/ – בשלב הפרטים לוחצים "יש לי שובר מתנה".';
  }
  function copy(text, ok) { navigator.clipboard.writeText(text).then(function () { toast(ok); }, function () { toast('לא הצלחתי להעתיק'); }); }
  function drawVouchers() {
    var q = S.vq.trim().toLowerCase(), all = S.vouchers, cnt = { active: 0, redeemed: 0, expired: 0, cancelled: 0 };
    all.forEach(function (v) { cnt[vState(v)]++; });
    document.getElementById('vpills').innerHTML = [['active', 'פעילים'], ['redeemed', 'מומשו'], ['expired', 'פג תוקף'], ['cancelled', 'בוטלו'], ['all', 'הכול']].map(function (p) {
      return '<button type="button" data-vpill="' + p[0] + '" aria-pressed="' + (S.vstatus === p[0]) + '">' + p[1] + ' <i>' + (p[0] === 'all' ? all.length : cnt[p[0]]) + '</i></button>';
    }).join('');
    var list = all.filter(function (v) {
      if (S.vstatus !== 'all' && vState(v) !== S.vstatus) return false;
      return !q || v.code.toLowerCase().indexOf(q) > -1 || String(v.recipient || '').toLowerCase().indexOf(q) > -1 || String(v.note || '').toLowerCase().indexOf(q) > -1;
    });
    var fresh = S.newVoucher;
    if (fresh) list.sort(function (a, b) { return (b.code === fresh) - (a.code === fresh); });
    document.getElementById('vlist').innerHTML = list.map(function (v) {
      var st = vState(v), code = esc(v.code), left = v.expiresOn ? Math.round((new Date(v.expiresOn + 'T00:00:00Z') - new Date(S.today + 'T00:00:00Z')) / 86400000) : null;
      var soon = st === 'active' && left != null && left <= 30;
      var menu = '<button class="ad-btn sm ghost" type="button" data-vcopy="' + code + '">' + ic('copy') + 'העתקת ההודעה המלאה</button>' + (st === 'active'
        ? '<button class="ad-btn sm ghost" type="button" data-vs="redeemed" data-code="' + code + '">' + ic('check') + 'סימון כמומש</button><button class="ad-btn sm danger" type="button" data-vs="cancelled" data-code="' + code + '">' + ic('x') + 'ביטול השובר</button>'
        : st !== 'expired' ? '<button class="ad-btn sm ghost" type="button" data-vs="active" data-code="' + code + '">' + ic('undo') + 'החזרה לפעיל</button>' : '');
      return '<article class="ad-gift ' + st + (v.code === fresh ? ' fresh' : '') + '"><div class="top"><small>שובר מתנה · דבי מנחם</small><b dir="ltr">' + code + '</b><em>' + esc(v.serviceId ? S.vnames[v.serviceId] || v.serviceId : 'כל טיפול') + '</em></div>' +
        '<div class="bot"><p>' + (v.recipient ? 'עבור ' + esc(v.recipient) + ' · ' : '') + 'עד ' + (v.expiresOn ? dFull(v.expiresOn) : '—') + '</p><span class="ad-st ' + ({ active: 'ok', redeemed: 'done', expired: 'red', cancelled: 'red' })[st] + '">' + V_STATUS[st] + '</span>' +
        (soon ? '<small class="soon">' + (left <= 0 ? 'פג היום' : left === 1 ? 'פג מחר' : 'פג בעוד ' + left + ' ימים') + '</small>' : '') + (v.note ? '<small>' + esc(v.note) + '</small>' : '') + '</div>' +
        '<div class="act">' + (st === 'active' ? '<a class="ad-btn sm wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + encodeURIComponent(voucherText(v.code)) + '">' + ic('chat') + 'שליחה בוואטסאפ</a>' : '') +
        '<button class="ad-btn sm ghost" type="button" data-ccopy="' + code + '">' + ic('copy') + 'העתקת קוד</button>' +
        '<details class="ad-more"><summary class="ad-btn sm ghost" aria-label="פעולות נוספות" title="פעולות נוספות">' + ic('more') + '</summary><div>' + menu + '</div></details></div></article>';
    }).join('') || '<p class="ad-empty ad-empty-big">' + (all.length ? 'אין שוברים שמתאימים לסינון.' : 'עוד אין שוברים. לוחצים על "שובר חדש" כדי ליצור את הראשון.') + '</p>';
  }

  /* ---------- new online bookings: badge, banner, polling ---------- */
  function isNew(a) { return !!(S.newIds && S.newIds[a.id]); }
  function checkNews(silent) {
    return get('news').then(function (r) {
      if (!r.ok) return;
      var before = S.news ? S.news.length : -1, old = S.newIds || {};
      S.news = r.appointments; S.newIds = {};
      S.news.forEach(function (a) { S.newIds[a.id] = true; });
      var n = S.news.length, tab = app.querySelector('[data-tab="cal"]');
      if (tab) tab.querySelector('.tb').innerHTML = n ? '<span class="ad-badge">' + n + '</span>' : '';
      document.title = (n ? '(' + n + ') ' : '') + 'ניהול תורים · דבי מנחם';
      var fresh = S.news.filter(function (a) { return !old[a.id]; });
      if (before >= 0 && fresh.length && !silent) {
        var a = fresh[0];
        toast('תור חדש: ' + first(a.name) + ' · ' + (relDay(a.date) || dShort(a.date)) + ' ' + tm(a.startMin), { label: 'לצפייה', fn: newsDialog });
        if (S.tab === 'cal' && main()) cal();
      } else if (S.tab === 'cal' && document.getElementById('cal-body')) drawNewsBar();
    });
  }
  setInterval(function () { if (document.visibilityState === 'visible' && document.querySelector('.ad-tabs')) checkNews(); }, 90000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && document.querySelector('.ad-tabs')) checkNews(); });
  function newsBar() {
    var n = (S.news || []).length; if (!n) return '';
    return '<div class="ad-news' + (S.view === 'day' || (S.view === 'list' && S.range !== 'past') ? ' railed' : '') + '" role="status">' + ic('inbox') + '<span><b>' + (n === 1 ? 'תור חדש אחד' : n + ' תורים חדשים') + '</b> מאז הפעם הקודמת: ' +
      S.news.slice(0, 3).map(function (a) { return esc(first(a.name)) + ' (' + (relDay(a.date) || dShort(a.date)) + ' ' + tm(a.startMin) + ')'; }).join(', ') + (n > 3 ? '…' : '') +
      '</span><span class="ad-row"><button class="ad-btn sm pink" type="button" id="news-open">לצפייה ושליחת אישור</button><button class="ad-btn sm ghost" type="button" id="news-seen">' + ic('check') + 'ראיתי</button></span></div>';
  }
  function drawNewsBar() {
    var old = document.querySelector('.ad-news'); if (old) old.remove();
    var html = newsBar(); if (!html) return;
    var c2 = document.querySelector('.ad-cal2'); if (c2) c2.insertAdjacentHTML('beforebegin', html);
  }
  function markSeen() {
    return api('seen', {}).then(function (r) {
      if (!r.ok) return toast(errMsg(r));
      S.news = []; S.newIds = {};
      var tab = app.querySelector('[data-tab="cal"] .tb'); if (tab) tab.innerHTML = '';
      document.title = 'ניהול תורים · דבי מנחם';
      if (S.tab === 'cal' && main()) drawCal();
    });
  }
  function newsDialog() {
    var list = S.news || [];
    var d = dialog('תורים חדשים', '<p class="ad-dlg-text">תורים שנקבעו באתר מאז הפעם הקודמת. אפשר לשלוח לכל אחת אישור עם הכתובת וההוראות לפני ההגעה.</p>' +
      (list.length ? '<div class="ad-rem-list">' + list.map(function (a) {
        return '<div class="ad-rem"><span class="tm">' + tm(a.startMin) + '</span><span class="who"><b>' + esc(a.name) + '</b><small>' + esc(dateHe(a.date)) + ' · ' + esc(a.serviceName) +
          ' · נקבע ' + sentTime(a.createdAt) + '</small></span><a class="ad-btn sm pink" target="_blank" rel="noopener noreferrer" href="' + esc(wa(a.phone, templates(a)['אישור תור'])) + '">אישור בוואטסאפ</a></div>';
      }).join('') + '</div>' : '<p class="ad-empty">אין תורים חדשים.</p>'),
      function () { return markSeen(); }, { ok: 'ראיתי את כולם ✓', cancel: 'סגירה' });
    d.classList.add('ad-dlg-wide');
  }

  /* ---------- "what's still free" – a story image + text to share on WhatsApp / Instagram status ---------- */
  function shareRange(kind, day) {
    var t = S.today;
    if (kind === 'day') return { from: day, to: day, label: dateHe(day) };
    if (kind === 'next7') return { from: t, to: addDays(t, 6), label: '7 הימים הקרובים' };
    if (kind === 'nextweek') { var s = addDays(t, 7 - dow(t)); return { from: s, to: addDays(s, 6), label: 'השבוע הבא · ' + dShort(s) + '–' + dShort(addDays(s, 6)) }; }
    return { from: t, to: addDays(t, 6 - dow(t)), label: 'השבוע · ' + dShort(t) + '–' + dShort(addDays(t, 6 - dow(t))) };
  }
  function freeSlots(serviceId, rg) {
    var months = [rg.from.slice(0, 7)]; if (rg.to.slice(0, 7) !== months[0]) months.push(rg.to.slice(0, 7));
    return Promise.all(months.map(function (m) {
      return fetch('/api/availability?' + new URLSearchParams({ service: serviceId, month: m })).then(function (r) { return r.json(); }, function () { return { ok: false }; });
    })).then(function (rs) {
      if (rs.some(function (r) { return !r.ok; })) return null;
      var days = [];
      rs.forEach(function (r) { Object.keys(r.days || {}).forEach(function (d) { if (d >= rg.from && d <= rg.to && r.days[d].length) days.push({ date: d, times: r.days[d].slice().sort(function (a, b) { return a - b; }) }); }); });
      return days.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    });
  }
  function bookingUrl(serviceId) { return location.origin + '/booking/' + (serviceId ? '?t=' + encodeURIComponent(serviceId) : ''); }
  function shareText(days, rg, svc) {
    var lines = days.map(function (d) { return '▫️ ' + 'יום ' + DAYS[dow(d.date)] + ' ' + dShort(d.date) + ' – ' + d.times.map(tm).join(', '); });
    var one = days.reduce(function (n, d) { return n + d.times.length; }, 0) === 1;
    return (rg.kind === 'day' ? (one ? 'התפנה תור ב' : 'יש תורים פנויים ב') + dateHe(rg.from) : (one ? 'נשאר תור אחד פנוי' : 'נשארו כמה תורים פנויים') + ' ' + (rg.kind === 'nextweek' ? 'בשבוע הבא' : rg.kind === 'next7' ? 'בימים הקרובים' : 'השבוע')) + ' 🌿\n' +
      (svc ? svc.name + ' · ' + svc.durationMin + ' דקות\n' : '') + '\n' + lines.join('\n') + '\n\nלקביעת תור בקליק:\n' + bookingUrl(svc && svc.id) + '\nדבי מנחם · רפלקסולוגיה ועיסוי משולב לנשים';
  }
  function loadImg(src) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  /* The story image, in three designs that follow the site's language (1 photo + wave, 2 invitation card on sage, 3 magazine).
     grid = true: every start time is shown, the taken ones in gray with a line through them. */
  var MONTHS_HE = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  function storyImage(days, rg, svc, grid, design) {
    design = design || 1;
    var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d'), A = '../../assets/';
    var K = { sage: '#6b7a69', sageD: '#5e6e5c', pink: '#c9979b', pinkD: '#9b5f64', ink: '#1e1e1e', gray: '#5a5a58', cream: '#f8f5f0', tint: '#eef1ec', rose: '#f4eaea', line: '#e4e1db', off: '#c3c0ba' };
    var need = [document.fonts.load('120px Bellefair'), document.fonts.load('700 44px Assistant'), document.fonts.load('600 40px Assistant'), document.fonts.load('400 40px Assistant'), loadImg(A + 'img/logo.webp'),
      loadImg(A + (design === 1 ? 'img/hero.webp' : design === 3 ? 'img/svc-stones.webp' : 'lotus-small.svg')), loadImg(A + (design === 2 ? 'badge-services.svg' : 'badge-hero-full.svg'))];
    return Promise.all(need).then(function (res) {
      var logo = res[4], pic = res[5], badge = res[6];
      var total = days.reduce(function (n, d) { return n + d.times.length; }, 0);
      var label = rg.kind === 'day' ? dateHe(rg.from) : rg.label;
      var sub = svc ? svc.name + ' · ' + svc.durationMin + ' דקות' : '';
      c.direction = 'rtl'; c.textBaseline = 'alphabetic';
      function sp(v) { try { c.letterSpacing = v; } catch (e) {} }
      function txt(s, x, y, font, color, align) { c.font = font; c.fillStyle = color; c.textAlign = align || 'right'; c.fillText(s, x, y); }
      /* one right-aligned line made of [text, colour] parts */
      function parts(ps, x, y, font, align) {
        c.font = font; var w = ps.reduce(function (n, p) { return n + c.measureText(p[0]).width; }, 0);
        var cx = align === 'center' ? x + w / 2 : x; c.textAlign = 'right';
        ps.forEach(function (p) { c.fillStyle = p[1]; c.fillText(p[0], cx, y); cx -= c.measureText(p[0]).width; });
      }
      function cover(img, x, y, w, h, fy) {
        if (!img) { c.fillStyle = K.tint; c.fillRect(x, y, w, h); return; }
        var s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
        c.drawImage(img, (img.width - sw) / 2, (img.height - sh) * (fy == null ? .5 : fy), sw, sh, x, y, w, h);
      }
      function tinted(img, color, w) {
        var t = document.createElement('canvas'); t.width = w; t.height = Math.round(w * img.height / img.width);
        var x = t.getContext('2d'); x.drawImage(img, 0, 0, t.width, t.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, t.width, t.height); return t;
      }
      function arrowDot(x, y, r) {
        c.fillStyle = K.pink; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 4.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
        c.moveTo(x, y + r * .36); c.lineTo(x, y - r * .36); c.moveTo(x - r * .28, y - r * .08); c.lineTo(x, y - r * .36); c.lineTo(x + r * .28, y - r * .08); c.stroke(); c.lineCap = 'butt';
      }
      function eyebrow(x, y, color, centered) {
        sp('2px'); c.font = '700 34px Assistant'; var w = c.measureText(label).width;
        if (centered) { txt(label, x, y, '700 34px Assistant', color, 'center'); c.fillStyle = K.pink; c.fillRect(x - w / 2 - 106, y - 13, 84, 3); c.fillRect(x + w / 2 + 22, y - 13, 84, 3); }
        else { c.fillStyle = K.pink; c.fillRect(x - 84, y - 13, 84, 3); txt(label, x - 106, y, '700 34px Assistant', color, 'right'); }
        sp('0px');
      }
      function head(a, b) { return total === 1 ? ['נשאר תור', 'אחרון'] : total <= 3 ? ['נשארו רק', total + ' תורים'] : [a, b]; }
      /* the start times of one day, laid out from the left edge; draw(m, free, x, w, fs) paints one of them */
      function times(d, x0, avail, maxW, gap, draw) {
        var list = (grid && d.all ? d.all : d.times).slice(), more = 0;
        var cap = grid ? 5 : 4; if (list.length > cap) { more = list.length - (cap - 1); list = list.slice(0, cap - 1); }
        var n = list.length + (more ? 1 : 0), w = Math.min(maxW, (avail - gap * (n - 1)) / n), x = x0;
        list.forEach(function (m) { draw(tm(m), d.times.indexOf(m) > -1, x, w); x += w + gap; });
        if (more) draw('ועוד ' + more, null, x, w);
      }
      function strike(x, y, w) { c.strokeStyle = K.off; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); }
      function moreDays(n, x, y, color) { if (n > 0) txt('ועוד ' + n + ' ימים עם תורים פנויים', x, y, '400 30px Assistant', color, 'center'); }
      var MAXD = 5, shown = days.slice(0, MAXD), N = Math.max(shown.length, 1);

      if (design === 2) d2(); else if (design === 3) d3(); else d1();
      return cv;

      /* 1 · the hero photo, the sage band with its wave, the round badge, rows with outlined pills */
      function d1() {
        var PH = 660;
        c.fillStyle = K.cream; c.fillRect(0, 0, W, H);
        cover(pic, 0, 0, W, PH, .7);
        var g = c.createLinearGradient(0, 0, 0, PH * .34); g.addColorStop(0, 'rgba(30,30,30,.28)'); g.addColorStop(1, 'rgba(30,30,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, PH);
        c.fillStyle = K.sage; c.beginPath(); c.moveTo(0, 0); c.lineTo(158, 0); c.bezierCurveTo(218, 115, 238, 206, 188, 330); c.bezierCurveTo(138, 454, 108, 561, 168, PH); c.lineTo(0, PH); c.closePath(); c.fill();
        c.strokeStyle = K.cream; c.lineWidth = 4; c.beginPath(); c.moveTo(158, 0); c.bezierCurveTo(218, 115, 238, 206, 188, 330); c.bezierCurveTo(138, 454, 108, 561, 168, PH); c.stroke();
        c.save(); c.translate(86, 300); c.rotate(-Math.PI / 2); sp('9px'); txt('לנשים בלבד · מגדל העמק', 0, 0, '600 28px Assistant', K.tint, 'center'); sp('0px'); c.restore();
        c.fillStyle = K.cream; c.beginPath(); c.moveTo(0, 628); c.bezierCurveTo(180, 584, 330, 578, 520, 614); c.bezierCurveTo(710, 650, 880, 652, W, 602); c.lineTo(W, PH + 12); c.lineTo(0, PH + 12); c.closePath(); c.fill();
        if (logo) { var lw = 250, lh = lw * logo.height / logo.width; c.fillStyle = K.cream; roundRect(c, W - 64 - lw - 80, 56, lw + 80, lh + 44, (lh + 44) / 2); c.fill(); c.drawImage(logo, W - 64 - lw - 40, 78, lw, lh); }
        if (badge) { c.save(); c.shadowColor = 'rgba(30,30,30,.2)'; c.shadowBlur = 30; c.shadowOffsetY = 16; c.drawImage(badge, 96, 470, 270, 270); c.restore(); }
        eyebrow(1000, 800, K.gray);
        var h = head('נשארו תורים', 'אחרונים'), f = '128px Bellefair', sp1 = h[0].lastIndexOf(' ');
        parts(total > 3 || total === 1 ? [[h[0].slice(0, sp1 + 1), K.ink], [h[0].slice(sp1 + 1), K.sage]] : [[h[0], K.ink]], 1000, 938, f);
        parts([[h[1], total > 1 && total <= 3 ? K.sage : K.ink]], 1000, 1066, f);
        var y = 1110; if (sub) { txt(sub, 1000, 1124, '400 34px Assistant', K.gray); y = 1150; }
        var rowH = Math.min(128, (1626 - y - (days.length > MAXD ? 44 : 0)) / N);
        shown.forEach(function (d) {
          c.fillStyle = K.line; c.fillRect(80, y, 920, 2);
          var mid = y + rowH / 2; c.font = '700 46px Assistant'; var dn = DAYS[dow(d.date)], dw = c.measureText(dn).width;
          txt(dn, 1000, mid + 15, '700 46px Assistant', K.ink); txt(dShort(d.date), 1000 - dw - 16, mid + 13, '400 34px Assistant', K.gray);
          times(d, 80, 600, 142, 14, function (s, free, x, w) {
            var ph = Math.min(72, rowH - 30), fs = Math.round(Math.min(38, w * .29));
            if (free === null) { txt(s, x + w / 2, mid + 11, '700 30px Assistant', K.gray, 'center'); return; }
            c.fillStyle = free ? '#fff' : K.cream; roundRect(c, x, mid - ph / 2, w, ph, ph / 2); c.fill(); c.strokeStyle = free ? K.pink : K.line; c.lineWidth = 2.5; c.stroke();
            txt(s, x + w / 2, mid + fs * .35, (free ? '700 ' : '400 ') + fs + 'px Assistant', free ? K.pinkD : K.off, 'center'); if (!free) strike(x + w / 2, mid, c.measureText(s).width);
          });
          y += rowH;
        });
        c.fillStyle = K.line; c.fillRect(80, y, 920, 2);
        moreDays(days.length - MAXD, W / 2, y + 40, K.gray);
        c.fillStyle = K.sage; roundRect(c, 80, 1646, 920, 124, 62); c.fill();
        txt('לקביעת תור – הקישור כאן', 946, 1724, '700 46px Assistant', '#fff'); arrowDot(142, 1708, 48);
        sp('1px'); txt('רפלקסולוגיה ועיסוי משולב לנשים', W / 2, 1846, '400 32px Assistant', K.gray, 'center'); sp('0px');
      }

      /* 2 · sage all over, the times on a cream ticket with big day numbers and a tear-off strip */
      function d2() {
        c.fillStyle = K.sage; c.fillRect(0, 0, W, H);
        c.fillStyle = K.sageD; c.beginPath(); c.arc(140, 120, 380, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#748372'; c.beginPath(); c.arc(930, 1810, 410, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(248,245,240,.22)'; c.lineWidth = 2; c.beginPath(); c.arc(140, 380, 260, 0, Math.PI * 2); c.stroke();
        if (logo) { var wl = tinted(logo, '#ffffff', 300); c.drawImage(wl, (W - 300) / 2, 96); }
        eyebrow(W / 2, 346, K.tint, true);
        var h = head('זמן לעצור', 'רגע בשבילך');
        txt(h[0], W / 2, 502, '140px Bellefair', '#fff', 'center'); txt(h[1], W / 2, 640, '140px Bellefair', '#f0d3d5', 'center');
        if (sub) txt(sub, W / 2, 690, '400 34px Assistant', K.tint, 'center');
        var top = sub ? 730 : 690, stubH = 150, rowH = Math.min(154, (1610 - top - 26 - stubH - (days.length > MAXD ? 50 : 0)) / N), th = 26 + rowH * N + stubH;
        c.save(); c.shadowColor = 'rgba(20,30,20,.5)'; c.shadowBlur = 60; c.shadowOffsetY = 34; c.fillStyle = K.cream; roundRect(c, 70, top, 940, th, 44); c.fill(); c.restore();
        var y = top + 26;
        shown.forEach(function (d, i) {
          var mid = y + rowH / 2, nf = Math.round(Math.min(124, rowH * .82));
          txt(String(+d.date.slice(8)), 884, mid + nf * .34, nf + 'px Bellefair', K.sage, 'center');
          txt('יום ' + DAYS[dow(d.date)], 790, mid - 2, '700 44px Assistant', K.ink); txt(MONTHS_HE[+d.date.slice(5, 7) - 1], 790, mid + 40, '400 32px Assistant', K.gray);
          times(d, 126, 430, 122, 12, function (s, free, x, w) {
            var ph = Math.min(66, rowH - 36), fs = Math.round(Math.min(35, w * .3));
            if (free === null) { txt(s, x + w / 2, mid + 11, '700 30px Assistant', K.gray, 'center'); return; }
            c.fillStyle = free ? K.sage : '#e9e6df'; roundRect(c, x, mid - ph / 2, w, ph, ph / 2); c.fill();
            txt(s, x + w / 2, mid + fs * .35, (free ? '700 ' : '400 ') + fs + 'px Assistant', free ? '#fff' : '#aeaba5', 'center'); if (!free) { c.save(); strike(x + w / 2, mid, c.measureText(s).width); c.restore(); }
          });
          y += rowH;
          if (i < shown.length - 1) { c.strokeStyle = '#d9d5cc'; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(126, y); c.lineTo(954, y); c.stroke(); c.setLineDash([]); }
        });
        c.save(); roundRect(c, 70, top, 940, th, 44); c.clip(); c.fillStyle = K.rose; c.fillRect(70, y, 940, stubH); c.restore();
        c.strokeStyle = K.pink; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(102, y); c.lineTo(978, y); c.stroke(); c.setLineDash([]);
        c.fillStyle = K.sage; c.beginPath(); c.arc(70, y, 32, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(1010, y, 32, 0, Math.PI * 2); c.fill();
        txt('לקביעת תור – הקישור כאן', 954, y + stubH / 2 + 15, '700 44px Assistant', K.sageD); arrowDot(172, y + stubH / 2, 46);
        moreDays(days.length - MAXD, W / 2, top + th + 58, K.tint);
        if (badge) { c.save(); c.translate(152, 560); c.rotate(-12 * Math.PI / 180); c.shadowColor = 'rgba(20,30,20,.35)'; c.shadowBlur = 26; c.shadowOffsetY = 14; c.drawImage(badge, -108, -108, 216, 216); c.restore(); }
        if (pic) { c.globalAlpha = .7; c.drawImage(tinted(pic, '#ffffff', 64), (W - 64) / 2, 1708); c.globalAlpha = 1; }
        sp('2.5px'); txt('רפלקסולוגיה  •  עיסוי משולב  •  אבנים חמות  •  כוסות רוח', W / 2, 1832, '600 32px Assistant', K.tint, 'center'); sp('0px');
      }

      /* 3 · magazine: a huge pink numeral, a photo in an arch, a dotted timeline, a sage wave at the bottom */
      function d3() {
        c.fillStyle = K.cream; c.fillRect(0, 0, W, H);
        var big = String(total), bf = big.length > 1 ? 560 : 760;
        txt(big, 1040, big.length > 1 ? 470 : 590, bf + 'px Bellefair', '#efd9da', 'right');
        c.strokeStyle = K.pink; c.lineWidth = 3; c.beginPath(); c.moveTo(54, 610); c.lineTo(54, 284); c.arc(254, 284, 200, Math.PI, 0); c.lineTo(454, 610); c.stroke();
        c.save(); c.beginPath(); c.moveTo(80, 610); c.lineTo(80, 310); c.arc(280, 310, 200, Math.PI, 0); c.lineTo(480, 610); c.closePath(); c.clip(); cover(pic, 80, 110, 400, 500); c.restore();
        if (logo) { var lw = 270; c.drawImage(logo, 80 + (400 - lw) / 2, 650, lw, lw * logo.height / logo.width); }
        eyebrow(1000, 530, K.gray);
        var h = total === 1 ? ['תור', 'אחרון'] : ['תורים', 'אחרונים'];
        txt(h[0], 1000, 668, '132px Bellefair', K.ink); txt(h[1], 1000, 798, '132px Bellefair', K.sage);
        if (sub) txt(sub, 1000, 852, '400 34px Assistant', K.gray);
        var top = 900, itH = Math.min(146, (1500 - top - (days.length > MAXD ? 40 : 0)) / N);
        c.strokeStyle = K.pink; c.lineWidth = 3; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(977, top + itH / 2); c.lineTo(977, top + itH * (N - .5)); c.stroke(); c.setLineDash([]);
        shown.forEach(function (d, i) {
          var mid = top + itH * i + itH / 2;
          c.fillStyle = K.cream; c.beginPath(); c.arc(977, mid, 23, 0, Math.PI * 2); c.fill(); c.strokeStyle = K.sage; c.lineWidth = 3; c.stroke();
          c.fillStyle = K.sage; c.beginPath(); c.arc(977, mid, 9, 0, Math.PI * 2); c.fill();
          txt('יום ' + DAYS[dow(d.date)], 918, mid - 2, '700 46px Assistant', K.ink); txt(+d.date.slice(8) + ' ב' + MONTHS_HE[+d.date.slice(5, 7) - 1], 918, mid + 42, '400 32px Assistant', K.gray);
          var list = (grid && d.all ? d.all : d.times), cap3 = grid ? 5 : 4, more3 = list.length > cap3 ? list.length - (cap3 - 1) : 0, x = 80;
          if (more3) list = list.slice(0, cap3 - 1);
          c.font = '66px Bellefair'; var need = list.reduce(function (n, m) { return n + c.measureText(tm(m)).width; }, 0) + (list.length - 1) * 37 + (more3 ? 110 : 0), fs = Math.round(Math.max(40, Math.min(66, 66 * 540 / need)));
          if (more3) txt('ועוד ' + more3, 80 + 540 * Math.min(1, need / 540 * fs / 66) + 6, mid + 12, '700 30px Assistant', K.gray, 'left');
          list.forEach(function (m, j) {
            var s = tm(m), free = d.times.indexOf(m) > -1; c.font = fs + 'px Bellefair'; var w = c.measureText(s).width;
            if (j) { txt('•', x + fs * .28, mid + fs * .28, Math.round(fs * .62) + 'px Bellefair', K.pink, 'center'); x += fs * .56; }
            txt(s, x, mid + fs * .34, fs + 'px Bellefair', free ? K.ink : K.off, 'left'); if (!free) strike(x + w / 2, mid, w); x += w;
          });
        });
        moreDays(days.length - MAXD, W / 2, top + itH * N + 30, K.gray);
        c.fillStyle = K.sage; c.beginPath(); c.moveTo(0, 1558); c.bezierCurveTo(200, 1508, 340, 1506, 540, 1544); c.bezierCurveTo(740, 1582, 880, 1578, W, 1528); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
        c.font = '700 50px Assistant'; var cta = 'לקביעת תור – הקישור כאן', tw = c.measureText(cta).width, r0 = (W + tw + 28 + 96) / 2;
        txt(cta, r0, 1740, '700 50px Assistant', '#fff'); arrowDot(r0 - tw - 28 - 48, 1722, 48);
        sp('2.5px'); txt('רפלקסולוגיה  •  עיסוי משולב  •  אבנים חמות  •  כוסות רוח', W / 2, 1856, '600 30px Assistant', K.tint, 'center'); sp('0px');
      }
    });
  }
  function shareDialog(pre) {
    pre = pre || {};
    loadSettings().then(function () {
      var svcs = ((S.settings && S.settings.services) || []).filter(function (s) { return s.active !== false; });
      var d = dialog('שיתוף התורים הפנויים', '<p class="ad-dlg-text">המערכת מכינה תמונה לסטטוס (וואטסאפ / אינסטגרם) וטקסט עם קישור לזימון – לפי מה שבאמת פנוי עכשיו.</p>' +
        '<div class="ad-row"><div><label for="sh-r">אילו תורים</label><select id="sh-r" name="range">' +
        (pre.day ? '<option value="day">' + esc(dateHe(pre.day)) + '</option>' : '') +
        '<option value="week">השבוע</option><option value="next7">7 הימים הקרובים</option><option value="nextweek">השבוע הבא</option></select></div>' +
        '<div><label for="sh-s">טיפול</label><select id="sh-s" name="svc"><option value="">כל הטיפולים</option>' + svcs.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="ad-seg ad-seg-wide" role="group" aria-label="עיצוב התמונה" data-mt="10"><button type="button" data-design="1" aria-pressed="true">1 · צילום</button><button type="button" data-design="2" aria-pressed="false">2 · כרטיס הזמנה</button><button type="button" data-design="3" aria-pressed="false">3 · מגזין</button></div>' +
        '<div class="ad-seg ad-seg-wide" role="group" aria-label="סגנון התמונה" data-mt="10"><button type="button" data-style="grid" aria-pressed="true">כל השעות (התפוסות באפור)</button><button type="button" data-style="list" aria-pressed="false">רק הפנויות</button></div>' +
        '<div id="sh-body" class="ad-share"><p class="ad-loading">מכינה…</p></div>', function () {}, { noOk: true, cancel: 'סגירה' });
      d.classList.add('ad-dlg-wide');
      var f = d.querySelector('form'), body = d.querySelector('#sh-body'), seq = 0, style = 'grid', design = 1;
      try { design = +localStorage.getItem('ad_share_design') || 1; } catch (e) {}
      var dseg = d.querySelector('[aria-label="עיצוב התמונה"]');
      function markDesign() { dseg.querySelectorAll('[data-design]').forEach(function (x) { x.setAttribute('aria-pressed', String(+x.dataset.design === design)); }); }
      markDesign();
      dseg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-design]'); if (!b || +b.dataset.design === design) return;
        design = +b.dataset.design; try { localStorage.setItem('ad_share_design', String(design)); } catch (e2) {}
        markDesign(); build();
      });
      d.querySelector('[aria-label="סגנון התמונה"]').addEventListener('click', function (e) {
        var b = e.target.closest('[data-style]'); if (!b || b.dataset.style === style) return;
        style = b.dataset.style;
        this.querySelectorAll('[data-style]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        build();
      });
      /* every start time of each day (for the "whole schedule" image); past times and fully blocked days are left out */
      function withAll(free, rg) {
        var M = model(), out = [];
        for (var dd = rg.from; dd <= rg.to; dd = addDays(dd, 1)) {
          if (M.dayBlock(dd)) continue;
          var all = M.slots(dd).filter(function (m) { return !M.past(dd, m); });
          var fr = (free.filter(function (x) { return x.date === dd; })[0] || { times: [] }).times;
          fr.forEach(function (m) { if (all.indexOf(m) < 0) all.push(m); });
          if (all.length) out.push({ date: dd, times: fr, all: all.sort(function (a, b) { return a - b; }) });
        }
        return out;
      }
      function build() {
        var my = ++seq, kind = f.range.value, rg = shareRange(kind, pre.day); rg.kind = kind;
        var svc = svcs.filter(function (s) { return s.id === f.svc.value; })[0] || null;
        var probe = svc || svcs[0];
        body.innerHTML = '<p class="ad-loading">מכינה…</p>';
        if (!probe) { body.innerHTML = '<p class="ad-msg">אין טיפולים פעילים.</p>'; return; }
        freeSlots(probe.id, rg).then(function (days) {
          if (my !== seq) return;
          if (!days) { body.innerHTML = '<p class="ad-msg">' + ERR.server + '</p>'; return; }
          if (!days.length) { body.innerHTML = '<p class="ad-empty ad-empty-big">אין תורים פנויים בטווח הזה – הכול מלא 🌿</p>'; return; }
          var text = shareText(days, rg, svc);
          var grid = style === 'grid';
          storyImage(grid ? withAll(days, rg) : days, rg, svc, grid, design).then(function (cv) {
            if (my !== seq) return;
            var url = cv.toDataURL('image/png');
            body.innerHTML = '<img class="ad-story" alt="תצוגה מקדימה של התמונה לסטטוס" src="' + url + '">' +
              '<div class="ad-share-acts"><button class="ad-btn pink" type="button" data-sh="share">שיתוף התמונה</button><a class="ad-btn ghost" download="תורים-פנויים.png" href="' + url + '">הורדת התמונה</a>' +
              '<button class="ad-btn ghost" type="button" data-sh="copy">העתקת הטקסט</button><a class="ad-btn ghost" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + encodeURIComponent(text) + '">טקסט לוואטסאפ</a></div>' +
              '<details class="ad-opt"><summary>הטקסט שיישלח</summary><pre class="ad-share-text">' + esc(text) + '</pre></details>' +
              '<p class="ad-hint">בטלפון: "שיתוף התמונה" ← וואטסאפ ← "הסטטוס שלי" (או אינסטגרם ← סטורי), ומוסיפים את הקישור לזימון. במחשב: מורידים את התמונה. השעות מחושבות כמו בעמוד הזימון – רק מה שאפשר לקבוע עכשיו.</p>';
            body.querySelector('[data-sh="copy"]').onclick = function () { copy(text, 'הטקסט הועתק'); };
            body.querySelector('[data-sh="share"]').onclick = function () {
              cv.toBlob(function (blob) {
                var file = new File([blob], 'תורים-פנויים.png', { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                  navigator.share({ files: [file], text: text }).catch(function () {});
                } else {
                  body.querySelector('a[download]').click();
                  toast('השיתוף הישיר עובד בטלפון. במחשב – התמונה ירדה להורדות.');
                }
              }, 'image/png');
            };
          });
        });
      }
      f.range.onchange = build; f.svc.onchange = build;
      build();
    });
  }

  /* ---------- income: the numbers that matter, the trend, and where the money comes from ---------- */
  function report() {
    if (!S.today) return loadSettings().then(function (r) { if (r.ok) report(); else failView(r, report); });
    if (!S.rmonth) S.rmonth = S.today.slice(0, 7);
    var from = addMonths(S.rmonth, -5) + '-01', to = monthEnd(S.rmonth);
    get('appointments', { from: from, to: to }).then(function (r) {
      if (!r.ok) return failView(r, report);
      S.nowMin = r.nowMin || 0; S.rdata = r.appointments;
      Promise.all([loadWeek(), loadSettings()]).then(function () { if (S.tab === 'report') drawReport(); });
    });
  }
  function drawReport() {
    var ym = S.rmonth, all = S.rdata, inM = function (m) { return all.filter(function (a) { return a.date.slice(0, 7) === m; }); };
    var cur = inM(ym), conf = cur.filter(confirmed), prev = inM(addMonths(ym, -1)).filter(confirmed);
    var done = conf.filter(isPast), ahead = conf.filter(function (a) { return !isPast(a); });
    var sum = function (l) { return l.reduce(function (n, a) { return n + (a.price || 0); }, 0); };
    var paid = function (l) { return l.filter(function (a) { return a.price; }); }, avg = function (l) { var p = paid(l); return p.length ? Math.round(sum(p) / p.length) : null; };
    var vouch = conf.filter(function (a) { return a.voucherCode; }).length;
    var canc = cur.filter(function (a) { return a.status === 'cancelled'; }).length, nsL = cur.filter(function (a) { return a.status === 'no_show'; }), ns = nsL.length;
    var clients = {}; conf.forEach(function (a) { clients[a.phone] = 1; });
    var bySvc = {};
    conf.forEach(function (a) { var k = a.serviceName; bySvc[k] = bySvc[k] || { n: 0, sum: 0 }; bySvc[k].n++; bySvc[k].sum += a.price || 0; });
    var months = []; for (var i = 5; i >= 0; i--) months.push(addMonths(ym, -i));
    var totals = months.map(function (m) { return sum(inM(m).filter(confirmed)); });
    var max = Math.max.apply(null, totals.concat([1]));
    var isCur = ym === S.today.slice(0, 7), isFuture = ym > S.today.slice(0, 7);
    var total = sum(conf), pTotal = sum(prev), delta = pTotal ? Math.round((total - pTotal) / pTotal * 100) : null, pName = MONTHS[+addMonths(ym, -1).slice(5, 7) - 1];
    var a1 = avg(conf), a0 = avg(prev), held = done.length + ns, nsPct = held ? Math.round(ns / held * 100) : 0;
    var K = function (b, label, em, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><b>' + b + '</b><span>' + label + '</span><em>' + (em || '') + '</em></div>'; };
    var keys = Object.keys(bySvc).sort(function (a, b) { return bySvc[b].sum - bySvc[a].sum || bySvc[b].n - bySvc[a].n; });
    setMain((S.wk && S.settings ? '<section class="ad-rep-today" aria-label="היום והשבוע"><h2>היום והשבוע</h2><div class="ad-kpis">' + kpis(weekStats()) + '</div></section>' : '') +
      '<div class="ad-week"><button class="ad-btn ghost sm" type="button" data-rm="-1" aria-label="חודש קודם">' + ic('prev') + '</button><strong>' + monthName(ym) + '</strong>' +
      '<button class="ad-btn ghost sm" type="button" data-rm="1" aria-label="חודש הבא">' + ic('next') + '</button></div>' +
      '<div class="ad-kpis ad-kpis-rep">' +
      K(money(sum(done)), isFuture ? 'התקבל' : 'התקבל מטיפולים שהתקיימו', done.length ? nApp(done.length) : '', 'lead') +
      K(money(sum(ahead)), 'צפוי עוד החודש', ahead.length ? nApp(ahead.length) : 'אין תורים קדימה') +
      K(a1 == null ? '—' : money(a1), 'ממוצע לתור', a1 != null && a0 != null && a1 !== a0 ? '<i class="' + (a1 > a0 ? 'up' : 'down') + '">' + (a1 > a0 ? '+' : '−') + money(Math.abs(a1 - a0)) + '</i> מ' + pName : '') +
      K(nsPct + '%', 'לא הגיעו', ns ? nApp(ns) + (sum(nsL) ? ' · ' + money(sum(nsL)) : '') : 'כולן הגיעו', ns ? 'warn' : '') + '</div>' +
      '<div class="ad-rep2"><section class="ad-card ad-chartcard"><h2>הכנסות · חצי שנה אחרונה</h2><p class="ad-big"><b>' + money(total) + '</b><span>' + monthName(ym) + (isCur && ahead.length ? ' (כולל הצפוי)' : '') + '</span>' +
      (delta == null ? '' : '<i class="' + (delta >= 0 ? 'up' : 'down') + '">' + (delta >= 0 ? '▲' : '▼') + ' ' + Math.abs(delta) + '% מ' + pName + '</i>') + '</p><div class="ad-bars v2">' + months.map(function (m, i) {
        var exp = m === S.today.slice(0, 7) ? sum(inM(m).filter(confirmed).filter(function (a) { return !isPast(a); })) : m > S.today.slice(0, 7) ? totals[i] : 0;
        return '<button type="button" class="ad-barcol' + (m === ym ? ' on' : '') + '" data-rgo="' + m + '" aria-label="' + MONTHS[+m.slice(5, 7) - 1] + ': ' + money(totals[i]) + '"><span class="v">' + (totals[i] ? money(totals[i]) : '—') + '</span>' +
          '<span class="b" data-h="' + Math.round(totals[i] / max * 100) + '">' + (exp && totals[i] ? '<i data-h="' + Math.round(exp / totals[i] * 100) + '"></i>' : '') + '</span><span class="l">' + MONTHS[+m.slice(5, 7) - 1] + '</span></button>';
      }).join('') + '</div><p class="ad-chart-key"><span class="solid">התקבל</span><span class="exp">צפוי (תורים שעוד לפנינו)</span></p></section>' +
      '<section class="ad-card"><h2>מאיפה ההכנסה מגיעה</h2>' + (keys.length ? '<div class="ad-split">' + keys.map(function (k) {
        var p = total ? Math.round(bySvc[k].sum / total * 100) : 0;
        return '<div><span class="n">' + esc(k) + '</span><b>' + money(bySvc[k].sum) + '</b><span class="m">' + nApp(bySvc[k].n) + (total ? ' · ' + p + '%' : '') + '</span><i class="ad-meter"><i data-w="' + (total ? Math.max(p, 2) : 0) + '"></i></i></div>';
      }).join('') + '</div><p class="ad-split-sum"><span>סה״כ ' + nApp(conf.length) + ' · ' + Object.keys(clients).length + ' לקוחות שונות</span><b>' + money(total) + '</b></p>' : '<p class="ad-empty">אין תורים בחודש הזה.</p>') +
      '<p class="ad-hint">' + (vouch ? 'מתוכם ' + vouch + ' מימושי שוברים (לא נספרים בהכנסה – השובר שולם כשנמכר). ' : '') + (canc ? canc + ' ביטולים. ' : '') +
      'המחירים לפי המחיר שהיה בזמן הקביעה.</p></section></div>' +
      '<div class="ad-row"><button class="ad-btn ghost" type="button" id="rep-csv">הורדת התורים של ' + MONTHS[+ym.slice(5, 7) - 1] + ' לאקסל (CSV)</button></div>');
    main().querySelectorAll('.ad-bars [data-h]').forEach(function (b) { b.style.height = Math.max(+b.dataset.h, 2) + '%'; });
    main().querySelectorAll('.ad-meter [data-w]').forEach(function (b) { b.style.width = b.dataset.w + '%'; });
    main().onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rm) { S.rmonth = addMonths(S.rmonth, +b.dataset.rm); loading(); report(); }
      else if (b.dataset.rgo && b.dataset.rgo !== S.rmonth) { S.rmonth = b.dataset.rgo; report(); }
      else if (b.id === 'rep-csv') csv(cur, ym);
    };
  }
  function csv(list, ym) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['תאריך', 'שעה', 'שם', 'טלפון', 'טיפול', 'סטטוס', 'מחיר', 'שובר', 'נקבע']].concat(list.slice().sort(function (a, b) { return a.date === b.date ? a.startMin - b.startMin : a.date < b.date ? -1 : 1; }).map(function (a) {
      return [dFull(a.date), tm(a.startMin), a.name, phoneFmt(a.phone), a.serviceName, A_STATUS[a.status], a.price || 0, a.voucherCode || '', a.source === 'admin' ? 'ידנית' : 'באתר'];
    }));
    var blob = new Blob(['\ufeff' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'תורים-' + ym + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- search from every screen + the client card ---------- */
  function loadClients() {
    if (S.clients && Date.now() - S.clientsAt < 60000) return Promise.resolve({ ok: true, clients: S.clients });
    return get('clients').then(function (r) { if (r.ok) { S.clients = r.clients; S.clientsAt = Date.now(); S.today = r.today; } return r; });
  }
  function findDialog() {
    if (document.querySelector('dialog.ad-find')) return;
    var d = document.createElement('dialog'); d.className = 'ad-find'; d.setAttribute('aria-label', 'חיפוש לקוחה');
    d.innerHTML = '<div class="ad-find-in">' + ic('search') + '<input type="search" placeholder="שם או טלפון" aria-label="חיפוש לקוחה לפי שם או טלפון" autocomplete="off" enterkeyhint="search">' +
      '<button class="ad-icon-btn" type="button" data-x aria-label="סגירה">' + ic('x') + '</button></div><div class="ad-find-res" aria-live="polite"><div class="ad-skel"><i></i><i></i><i></i></div></div>';
    document.body.appendChild(d);
    var inp = d.querySelector('input'), box = d.querySelector('.ad-find-res'), list = null;
    function draw() {
      if (!list) return;
      var q = inp.value.trim().toLowerCase(), qd = q.replace(/\D/g, '').replace(/^972/, '0');
      var key = function (c) { return c.next ? '1' + c.next.date : '0' + (c.last || ''); };
      var res = list.filter(function (c) { return !q || c.name.toLowerCase().indexOf(q) > -1 || (qd.length >= 3 && c.phone.indexOf(qd) > -1); });
      if (q) res.sort(function (a, b) { return (b.name.toLowerCase().indexOf(q) === 0) - (a.name.toLowerCase().indexOf(q) === 0) || a.name.localeCompare(b.name, 'he'); });
      else res.sort(function (a, b) { var ka = key(a), kb = key(b); return ka[0] !== kb[0] ? kb[0] - ka[0] : ka[0] === '1' ? (ka < kb ? -1 : 1) : (ka < kb ? 1 : -1); });
      var n = res.length; res = res.slice(0, q ? 30 : 8);
      box.innerHTML = (q ? '' : '<p class="ad-find-h">' + (list.length ? 'קרובות ואחרונות' : '') + '</p>') + (res.map(function (c) {
        var meta = (c.visits === 1 ? 'ביקור אחד' : c.visits ? c.visits + ' ביקורים' : 'עוד לא ביקרה') + (c.next ? ' · התור הבא ' + (relDay(c.next.date) || dShort(c.next.date)) + ' ' + tm(c.next.startMin) : c.last ? ' · ביקור אחרון ' + dFull(c.last) : '');
        return '<button type="button" class="ad-find-row" data-client="' + esc(c.phone) + '"><span class="av" aria-hidden="true">' + esc(c.name.trim().charAt(0)) + '</span><span class="w"><b>' + esc(c.name) + '</b><small>' + esc(meta) + '</small></span><span class="p" dir="ltr">' + phoneFmt(c.phone) + '</span></button>';
      }).join('') || '<p class="ad-empty">' + (list.length ? 'לא נמצאה לקוחה שמתאימה לחיפוש.' : 'עוד אין לקוחות. הן יופיעו כאן אחרי התור הראשון.') + '</p>') + (n > res.length ? '<p class="ad-find-h">ועוד ' + (n - res.length) + '. אפשר לדייק את החיפוש.</p>' : '');
    }
    inp.addEventListener('input', draw);
    inp.addEventListener('keydown', function (e) {
      var rows = box.querySelectorAll('.ad-find-row'); if (!rows.length) return;
      if (e.key === 'Enter') { e.preventDefault(); rows[0].click(); } else if (e.key === 'ArrowDown') { e.preventDefault(); rows[0].focus(); }
    });
    box.addEventListener('keydown', function (e) {
      var r = e.target.closest('.ad-find-row'); if (!r || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault(); var to = e.key === 'ArrowDown' ? r.nextElementSibling : r.previousElementSibling;
      if (to && to.classList.contains('ad-find-row')) to.focus(); else if (e.key === 'ArrowUp') inp.focus();
    });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal(); inp.focus();
    loadClients().then(function (r) { if (!r.ok) { box.innerHTML = '<p class="ad-msg">' + esc(errMsg(r)) + '</p>'; return; } list = r.clients; draw(); });
  }
  function clientDrawer(phone) {
    var old = document.querySelector('dialog.ad-drawer'); if (old) old.close();
    var d = document.createElement('dialog'); d.className = 'ad-drawer'; d.setAttribute('aria-label', 'כרטיס לקוחה');
    d.innerHTML = '<button class="ad-icon-btn ad-drawer-x" type="button" data-x aria-label="סגירה">' + ic('x') + '</button><div class="ad-drawer-in"><div class="ad-skel" role="status" aria-label="טוענת"><i></i><i></i><i></i></div></div>';
    document.body.appendChild(d);
    var box = d.querySelector('.ad-drawer-in'), timer = null, info = null;
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-x]')) return d.close();
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.op) { d.close(); return runOp(b); }
      if (b.dataset.newfor != null && info) { d.close(); return newAppt({ name: info.name, phone: phone }); }
    });
    d.addEventListener('close', function () { clearTimeout(timer); d.remove(); });
    d.showModal();
    get('client', { phone: phone }).then(function (r) {
      if (!r.ok) { box.innerHTML = '<p class="ad-msg">' + esc(errMsg(r)) + '</p>'; return; }
      S.today = r.today; S.nowMin = r.nowMin || 0;
      var c = r.client, list = r.appointments.slice().sort(function (a, b) { return a.date === b.date ? b.startMin - a.startMin : a.date < b.date ? 1 : -1; });
      if (!c) { box.innerHTML = '<p class="ad-empty ad-empty-big">לא נמצאו תורים למספר הזה.</p>'; return; }
      info = c; S.xtra = list; S.cv = S.cv || {}; S.cv[phone] = c.visits;
      var up = list.filter(function (a) { return confirmed(a) && !isPast(a); }).reverse(), hist = list.filter(function (a) { return !(confirmed(a) && !isPast(a)); });
      var gap = '—';
      if (c.visits >= 2) { var days = Math.round((new Date(c.last + 'T00:00:00Z') - new Date(c.first + 'T00:00:00Z')) / 86400000 / (c.visits - 1)); gap = days < 14 ? (days <= 1 ? 'יום' : days + ' ימים') : Math.round(days / 7) + ' שב׳'; }
      var row = function (a, ops) {
        return '<div class="ad-hrow ' + a.status + '"><span class="dt">' + (relDay(a.date) || dFull(a.date)) + '</span><span class="w"><b>' + esc(a.serviceName) + '</b><small>' + tm(a.startMin) + (a.status !== 'confirmed' ? ' · ' + A_STATUS[a.status] : '') + (a.voucherCode ? ' · שובר' : '') + (a.note ? ' · ' + esc(a.note) : '') + '</small></span>' +
          (ops ? '<span class="o"><button class="ad-btn sm ghost" type="button" data-op="move" data-id="' + a.id + '">' + ic('move') + 'הזזה</button><button class="ad-btn sm danger" type="button" data-op="cancel" data-id="' + a.id + '">' + ic('x') + 'ביטול</button></span>' : '<span class="pr">' + (a.status === 'confirmed' && a.price ? money(a.price) : '') + '</span>') + '</div>';
      };
      box.innerHTML = '<header class="ad-cl-head"><span class="av" aria-hidden="true">' + esc(c.name.trim().charAt(0)) + '</span><div><h2>' + esc(c.name) + '</h2>' +
        '<p><a href="tel:' + esc(phone) + '" dir="ltr">' + phoneFmt(phone) + '</a> · ' + (c.first ? 'לקוחה מאז ' + MONTHS[+c.first.slice(5, 7) - 1] + ' ' + c.first.slice(0, 4) : 'לקוחה חדשה') + '</p></div></header>' +
        '<div class="ad-cl-k"><div><b>' + c.visits + '</b><span>ביקורים</span></div><div><b>' + money(c.total) + '</b><span>סה״כ שולם</span></div><div><b>' + gap + '</b><span>בין ביקור לביקור</span></div></div>' +
        (c.noShows ? '<p class="ad-cl-warn">' + ic('userx') + (c.noShows === 1 ? 'פעם אחת לא הגיעה לתור' : c.noShows + ' פעמים לא הגיעה לתור') + '</p>' : '') +
        '<label class="ad-cl-l" for="cl-note">הערה קבועה <span class="ad-cl-state" id="cl-state" role="status"></span></label>' +
        '<textarea id="cl-note" rows="2" maxlength="500" placeholder="למשל: רגישות, העדפות, מה חשוב לזכור. רק את רואה את זה.">' + esc(r.note) + '</textarea>' +
        (up.length ? '<h3>תורים קרובים</h3><div class="ad-hist">' + up.map(function (a) { return row(a, true); }).join('') + '</div>' : '') +
        '<h3>היסטוריה</h3><div class="ad-hist">' + (hist.map(function (a) { return row(a); }).join('') || '<p class="ad-empty">עוד אין ביקורים קודמים.</p>') + '</div>' +
        '<footer class="ad-cl-foot"><a class="ad-btn wa" target="_blank" rel="noopener noreferrer" href="' + esc(wa(phone)) + '">' + ic('chat') + 'וואטסאפ</a><button class="ad-btn" type="button" data-newfor>' + ic('plus') + 'קביעת תור חדש</button></footer>';
      var ta = box.querySelector('#cl-note'), st = box.querySelector('#cl-state');
      ta.addEventListener('input', function () {
        st.textContent = 'שומרת…'; st.className = 'ad-cl-state';
        clearTimeout(timer); timer = setTimeout(function () {
          api('clientNote', { phone: phone, note: ta.value }).then(function (x) {
            if (!document.body.contains(st)) return;
            st.textContent = x.ok ? 'נשמר' : 'לא נשמר'; st.className = 'ad-cl-state ' + (x.ok ? 'ok' : 'bad'); if (x.ok) S.clients = null;
          });
        }, 800);
      });
      ta.addEventListener('blur', function () { if (timer && st.textContent === 'שומרת…') { clearTimeout(timer); api('clientNote', { phone: phone, note: ta.value }).then(function (x) { if (x.ok) S.clients = null; }); } });
    });
  }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-find]'), c = e.target.closest('[data-client]');
    if (f) return findDialog();
    if (e.target.closest('#new-appt')) return newAppt();
    if (e.target.closest('[data-setback]')) return guard().then(function (go) { if (go) setTab('settings'); });
    if (!c || !document.querySelector('.ad-tabs')) return;
    var det = c.closest('details'); if (det) det.open = false;
    var dl = c.closest('dialog'); if (dl) dl.close();
    clientDrawer(c.dataset.client);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K' || e.key === 'ל') && document.querySelector('.ad-tabs')) { e.preventDefault(); if (!document.querySelector('dialog[open]')) findDialog(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('.ad-appt[data-aid]')) return;
    var a = findAppt(e.target.dataset.aid); if (a) { e.preventDefault(); apptPanel(a); }
  });

  /* ---------- clients: everyone who booked, with what matters for the next call ---------- */
  function clientsScreen() {
    loadClients().then(function (r) {
      if (!r.ok) return failView(r, clientsScreen);
      if (S.tab === 'clients') drawClients(r.clients);
    });
  }
  function drawClients(list) {
    var ym = S.today.slice(0, 7), old = addDays(S.today, -60);
    var F = [['all', 'כולן', function () { return true; }], ['fresh', 'חדשות החודש', function (c) { return c.first ? c.first.slice(0, 7) === ym : !!c.next; }],
      ['away', 'לא ביקרו חודשיים+', function (c) { return !!c.last && c.last < old; }], ['next', 'עם תור קרוב', function (c) { return !!c.next; }]];
    var cur = F.filter(function (x) { return x[0] === S.cfilter; })[0] || F[0];
    var res = list.filter(cur[2]).sort(function (a, b) { return cur[0] === 'away' ? (a.last < b.last ? -1 : 1) : cur[0] === 'next' ? (a.next.date + a.next.startMin < b.next.date + b.next.startMin ? -1 : 1) : a.name.localeCompare(b.name, 'he'); });
    setMain('<div class="ad-cfilters" role="group" aria-label="סינון לקוחות">' + F.map(function (x) {
      return '<button type="button" class="ad-cf" data-cf="' + x[0] + '" aria-pressed="' + (x === cur) + '">' + x[1] + ' <i>' + list.filter(x[2]).length + '</i></button>';
    }).join('') + '</div>' + (res.length ? '<div class="ad-clist"><div class="ad-chead" aria-hidden="true"><span>לקוחה</span><span>ביקור אחרון</span><span>ביקורים</span><span>סה״כ שולם</span><span>התור הבא</span></div>' + res.map(function (c) {
      var nm = c.name.trim(), again = !!c.last && c.last < old && !c.next;
      return '<div class="ad-crow"><button type="button" class="m" data-client="' + esc(c.phone) + '" aria-label="' + esc(nm) + ' – כרטיס הלקוחה"><span class="who"><span class="av" aria-hidden="true">' + esc(nm.charAt(0)) + '</span><span class="w"><b>' + esc(nm) + (again ? '<i class="ad-tag pink">להזמין שוב</i>' : '') + '</b><small dir="ltr">' + phoneFmt(c.phone) + '</small></span></span>' +
        '<span class="c last"><small>ביקור אחרון </small>' + (c.last ? dFull(c.last) : '—') + '</span><span class="c vis"><small>ביקורים </small>' + c.visits + '</span><span class="c tot"><small>סה״כ שולם </small>' + money(c.total) + '</span>' +
        '<span class="c nx"><small>התור הבא </small>' + (c.next ? (relDay(c.next.date) || dShort(c.next.date)) + ' ' + tm(c.next.startMin) : '—') + '</span></button>' +
        '<span class="o"><a class="ad-btn sm wa ico" target="_blank" rel="noopener noreferrer" href="' + esc(wa(c.phone)) + '" aria-label="וואטסאפ ל' + esc(first(nm)) + '" title="וואטסאפ">' + ic('chat') + '</a>' +
        '<button class="ad-btn sm ghost" type="button" data-cnew="' + esc(c.phone) + '" aria-label="תור חדש ל' + esc(nm) + '">' + ic('plus') + 'תור</button></span></div>';
    }).join('') + '</div>' : '<p class="ad-empty ad-empty-big">' + (list.length ? 'אין לקוחות שמתאימות לסינון הזה.' : 'עוד אין לקוחות. הן יופיעו כאן אחרי התור הראשון.') + '</p>'));
    main().onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cf) { S.cfilter = b.dataset.cf; drawClients(list); }
      else if (b.dataset.cnew) { var c = list.filter(function (x) { return x.phone === b.dataset.cnew; })[0]; if (c) newAppt({ name: c.name, phone: c.phone }); }
    };
  }

  /* ---------- settings: one screen of cards that show the current state; each opens its own screen with a way back ---------- */
  function settingsScreen() {
    if (S.sub === 'blocks') return blocks();
    if (S.sub) { S.hsec = S.sub; return hours(); }
    loadSettings(true).then(function (r) {
      if (!r.ok) return failView(r, settingsScreen);
      if (S.tab !== 'settings' || S.sub) return;
      var c = r.config, t = r.today, open = [], n = 0, url = bookingUrl();
      c.hours.forEach(function (l, d) { if (l.length) { open.push(DAYS_S[d]); n += l.length; } });
      var bl = (r.blocks || []).filter(function (b) { return b.dateTo >= t; }).sort(function (a, b) { return a.dateFrom < b.dateFrom ? -1 : 1; }), ex = (r.extras || []).filter(function (x) { return x.date >= t; });
      var st = {
        hrs: ['clock', open.length ? 'פתוח בימים ' + open.join(' ') + ' · ' + n + ' שעות התחלה בשבוע' : 'אין שעות קבלה, ולכן אי אפשר לקבוע תור'],
        blocks: ['lock', (bl.length ? (bl.length === 1 ? 'חסימה אחת קרובה' : bl.length + ' חסימות קרובות') + ' · הקרובה: ' + blockWhen(bl[0]) : 'אין חסימות קרובות') + (ex.length ? ' · ' + (ex.length === 1 ? 'שעה נוספת אחת' : ex.length + ' שעות נוספות') : '')],
        rules: ['sliders', 'עד ' + c.horizonDays + ' ימים קדימה · לפחות ' + (c.minLeadMin / 60) + ' שעות מראש · ביטול עצמי עד ' + c.cancelWindowH + ' שעות לפני'],
        texts: ['doc', c.texts.address ? 'כתובת: ' + c.texts.address : 'עוד לא הוזנה כתובת']
      };
      if (SETS.wa) { var A = r.autoRemind || {}; st.wa = ['bell', !A.configured ? 'עוד לא מחובר. בינתיים שולחים מ"תזכורות למחר" ביומן' : A.enabled ? 'פועל · נשלחות לבד ' + autoVia(A) + ' כל יום בסביבות 17:00' : 'כבוי']; }
      setMain('<div class="ad-setgrid">' + Object.keys(SETS).filter(function (id) { return st[id]; }).map(function (id) {
        return '<button type="button" class="ad-setcard" data-set="' + id + '"><span class="ic">' + ic(st[id][0]) + '</span><span class="w"><b>' + SETS[id][0] + '</b><small>' + esc(st[id][1]) + '</small></span><span class="go">' + ic('next') + '</span></button>';
      }).join('') + '<div class="ad-setcard static"><span class="ic">' + ic('ext') + '</span><span class="w"><b>עמוד הזימון</b><small dir="ltr">' + esc(url.replace(/^https?:\/\//, '')) + '</small></span>' +
        '<span class="o"><a class="ad-btn sm ghost" href="../" target="_blank" rel="noopener">' + ic('ext') + 'פתיחה</a><button class="ad-btn sm ghost" type="button" data-copylink>' + ic('copy') + 'העתקת הקישור</button></span></div></div>');
      main().onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.set) setTab('settings', false, b.dataset.set);
        else if (b.dataset.copylink != null) navigator.clipboard.writeText(url).then(function () { toast('הקישור הועתק ✓'); }, function () { toast('לא הצלחתי להעתיק'); });
      };
    });
  }

  /* ---------- boot ---------- */
  get('me').then(function (r) {
    if (r.ok && r.admin) shell();
    else if (r.ok && !r.configured) app.innerHTML = '<div class="ad-login"><p class="ad-msg">' + ERR.not_configured + '</p></div>';
    else login();
  });
})();
