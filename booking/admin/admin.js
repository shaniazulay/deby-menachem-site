/* דבי מנחם – admin (calendar, manual bookings, blocks, hours, treatments, vouchers). Mobile first. */
(function () {
  'use strict';
  var app = document.getElementById('ad-app');
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var V_STATUS = { active: 'פעיל', redeemed: 'מומש', expired: 'פג תוקף', cancelled: 'בוטל' };
  var A_STATUS = { confirmed: 'מאושר', cancelled: 'בוטל', no_show: 'לא הגיעה' };
  var ERR = { auth: 'צריך להתחבר מחדש', password: 'הסיסמה לא נכונה', rate: 'יותר מדי ניסיונות. נסי שוב מחר או פני לשני.', taken: 'השעה הזאת כבר תפוסה', fields: 'חסר או לא תקין באחד השדות', voucher: 'השובר לא תקין או לא פעיל', not_configured: 'ממשק הניהול עוד לא הוגדר (חסרה סיסמה בהגדרות השרת)', net: 'אין חיבור לאינטרנט', server: 'משהו השתבש. נסי שוב.' };

  var S = { tab: 'cal', week: null, today: null, settings: null };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function toMin(v) { var p = String(v || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : NaN; }
  function addDays(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dow(s) { return new Date(s + 'T00:00:00Z').getUTCDay(); }
  function dateHe(s) { return 'יום ' + DAYS[dow(s)] + ', ' + +s.slice(8, 10) + ' ב' + MONTHS[+s.slice(5, 7) - 1]; }
  function dShort(s) { return +s.slice(8, 10) + '.' + +s.slice(5, 7); }
  function phoneFmt(p) { return p ? p.slice(0, 3) + '-' + p.slice(3) : ''; }
  function wa(phone, text) { return 'https://wa.me/972' + String(phone).replace(/^0/, '') + '?text=' + encodeURIComponent(text); }
  function first(name) { return String(name || '').split(' ')[0]; }

  function api(action, body) {
    var url = '/api/admin' + (body ? '' : '?' + new URLSearchParams(Object.assign({ action: action }, S.q || {})));
    S.q = null;
    return fetch(url, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(Object.assign({ action: action }, body)) : undefined
    }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'server' }; }); }, function () { return { ok: false, error: 'net' }; })
      .then(function (r) { if (!r.ok && r.error === 'auth') login(); return r; });
  }
  function get(action, q) { S.q = q; return api(action); }

  function toast(msg) {
    var t = document.createElement('div'); t.className = 'ad-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  function errMsg(r) { return ERR[r.error] || ERR.server; }

  function dialog(title, inner, onSubmit) {
    var d = document.createElement('dialog');
    d.innerHTML = '<h2>' + esc(title) + '</h2><form method="dialog">' + inner +
      '<p class="ad-msg" role="alert"></p><div class="ad-row"><button class="ad-btn" value="ok">שמירה</button><button class="ad-btn ghost" value="cancel" formnovalidate>ביטול</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form');
    f.addEventListener('submit', function (e) {
      if (e.submitter && e.submitter.value === 'cancel') return;
      e.preventDefault();
      Promise.resolve(onSubmit(f)).then(function (err) { if (err) f.querySelector('.ad-msg').textContent = err; else d.close(); });
    });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
    return d;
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
      api('login', { password: f.pw.value }).then(function (r) {
        if (r.ok) shell(); else f.querySelector('.ad-msg').textContent = errMsg(r);
      });
    });
  }

  /* ---------- shell ---------- */
  var TABS = [['cal', 'יומן'], ['blocks', 'חסימות וחופשות'], ['hours', 'שעות והגדרות'], ['services', 'טיפולים'], ['vouchers', 'שוברים']];
  function shell() {
    app.innerHTML = '<header class="ad-top"><a href="../../"><img src="../../assets/img/logo.webp" alt="דבי מנחם – לאתר"></a><h1>ניהול תורים</h1>' +
      '<button class="ad-btn ghost sm" id="logout">יציאה</button></header>' +
      '<nav class="ad-tabs" role="tablist">' + TABS.map(function (t) {
        return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</nav><main class="ad-main" id="ad-main"></main>';
    document.getElementById('logout').onclick = function () { api('logout', {}).then(login); };
    app.querySelector('.ad-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      S.tab = b.dataset.tab;
      app.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      route();
    });
    route();
  }
  function main() { return document.getElementById('ad-main'); }
  function route() { var m = main(), n = m.cloneNode(false); m.replaceWith(n); ({ cal: cal, blocks: blocks, hours: hours, services: services, vouchers: vouchers })[S.tab](); }
  function loadSettings() { return get('settings').then(function (r) { if (r.ok) { S.settings = r; S.today = r.today; } return r; }); }

  /* ---------- calendar ---------- */
  function cal() {
    var from = S.week || null;
    get('appointments', from ? { from: from, to: addDays(from, 6) } : {}).then(function (r) {
      if (!r.ok) return;
      S.today = r.today;
      if (!S.week) { S.week = addDays(r.today, -dow(r.today)); return cal(); }
      var byDay = {};
      r.appointments.forEach(function (a) { (byDay[a.date] = byDay[a.date] || []).push(a); });
      var html = '<div class="ad-week"><button class="ad-btn ghost sm" data-w="-7" aria-label="שבוע קודם">→</button><strong>' +
        dShort(S.week) + ' – ' + dShort(addDays(S.week, 6)) + '</strong><button class="ad-btn ghost sm" data-w="7" aria-label="שבוע הבא">←</button></div>' +
        '<div class="ad-row" data-mb="16"><button class="ad-btn pink" id="new-appt">+ תור ידני</button><button class="ad-btn ghost" data-w="0">השבוע</button></div>';
      for (var i = 0; i < 7; i++) {
        var d = addDays(S.week, i), list = byDay[d] || [];
        html += '<section class="ad-day' + (d === r.today ? ' today' : '') + '"><h3>' + esc(dateHe(d)) + '</h3>' +
          (list.length ? list.map(apptCard).join('') : '<p class="ad-empty">אין תורים</p>') + '</section>';
      }
      main().innerHTML = html;
      S.appts = r.appointments;
    });
  }
  function apptCard(a) {
    var tags = '<span class="ad-tag ' + (a.status === 'confirmed' ? '' : 'red') + '">' + A_STATUS[a.status] + '</span>' +
      (a.voucherCode ? '<span class="ad-tag pink">שובר ' + esc(a.voucherCode) + '</span>' : '') +
      (a.source === 'admin' ? '<span class="ad-tag">נקבע ידנית</span>' : '') +
      (a.price ? '<span class="ad-tag">₪' + a.price + '</span>' : '');
    var ops = a.status === 'confirmed'
      ? '<button class="ad-btn sm ghost" data-op="wa" data-id="' + a.id + '">וואטסאפ</button><button class="ad-btn sm ghost" data-op="move" data-id="' + a.id + '">הזזה</button>' +
        '<button class="ad-btn sm ghost" data-op="copy" data-id="' + a.id + '">קישור</button><button class="ad-btn sm ghost" data-op="no_show" data-id="' + a.id + '">לא הגיעה</button>' +
        '<button class="ad-btn sm danger" data-op="cancel" data-id="' + a.id + '">ביטול</button>'
      : '<button class="ad-btn sm ghost" data-op="restore" data-id="' + a.id + '">החזרה למאושר</button>';
    return '<article class="ad-appt ' + a.status + '"><span class="tm">' + tm(a.startMin) + '</span><div><p class="nm">' + esc(a.name) +
      ' · <a href="tel:' + esc(a.phone) + '" dir="ltr">' + phoneFmt(a.phone) + '</a></p><p class="sv">' + esc(a.serviceName) + (a.note ? ' · ' + esc(a.note) : '') +
      '</p><div class="tags">' + tags + '</div></div><div class="ops">' + ops + '</div></article>';
  }

  function serviceOptions(sel, withAny) {
    var list = (S.settings && S.settings.services) || [];
    return (withAny ? '<option value="">לבחירה (כל טיפול)</option>' : '') + list.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');
  }

  function waMenu(a) {
    var when = dateHe(a.date) + ' בשעה ' + tm(a.startMin);
    var addr = S.settings ? S.settings.config.texts.address : '';
    var t = {
      'אישור תור': 'היי ' + first(a.name) + ' 🌿\nהתור שלך נקבע: ' + a.serviceName + ', ' + when + '.\n📍 ' + addr + '\nכל הפרטים, והאפשרות להזיז או לבטל:\n' + a.link + '\nמחכה לך, דבי',
      'תזכורת ליום שלפני': 'היי ' + first(a.name) + ', רק מזכירה שמחר ' + tm(a.startMin) + ' יש לך ' + a.serviceName + ' אצלי 🌿\n📍 ' + addr + '\nאם משהו השתנה – כאן: ' + a.link,
      'שינוי מועד': 'היי ' + first(a.name) + ', עדכנתי את התור שלך ל' + when + '.\nהפרטים כאן: ' + a.link
    };
    var inner = '<div class="ad-wa">' + Object.keys(t).map(function (k) {
      return '<a class="ad-btn ghost" target="_blank" rel="noopener noreferrer" href="' + esc(wa(a.phone, t[k])) + '">' + k + '</a>';
    }).join('') + '</div>';
    var d = dialog('הודעה ל' + first(a.name), inner, function () {});
    d.querySelector('[value="ok"]').remove();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !main() || !main().contains(b)) return;
    if (b.dataset.w != null) { S.week = b.dataset.w === '0' ? null : addDays(S.week, +b.dataset.w); return cal(); }
    if (b.id === 'new-appt') return newAppt();
    if (!b.dataset.op) return;
    var a = (S.appts || []).filter(function (x) { return x.id === b.dataset.id; })[0]; if (!a) return;
    var op = b.dataset.op;
    if (op === 'wa') { (S.settings ? Promise.resolve() : loadSettings()).then(function () { waMenu(a); }); return; }
    if (op === 'copy') { navigator.clipboard.writeText(a.link).then(function () { toast('הקישור הועתק'); }); return; }
    if (op === 'move') {
      return dialog('הזזת התור של ' + first(a.name), '<div><label>תאריך</label><input name="date" type="date" required value="' + a.date + '"></div>' +
        '<div><label>שעה</label><input name="time" type="time" step="300" required value="' + tm(a.startMin) + '"></div>', function (f) {
        return api('move', { id: a.id, date: f.date.value, startMin: toMin(f.time.value) }).then(function (r) { if (!r.ok) return errMsg(r); toast('התור הוזז'); cal(); });
      });
    }
    var status = op === 'cancel' ? 'cancelled' : op === 'no_show' ? 'no_show' : 'confirmed';
    if (op === 'cancel' && !confirm('לבטל את התור של ' + a.name + ' (' + dateHe(a.date) + ', ' + tm(a.startMin) + ')?')) return;
    api('status', { id: a.id, status: status }).then(function (r) { if (!r.ok) return toast(errMsg(r)); toast(A_STATUS[status]); cal(); });
  });

  function newAppt() {
    (S.settings ? Promise.resolve() : loadSettings()).then(function () {
      dialog('תור ידני', '<div><label>טיפול</label><select name="svc">' + serviceOptions() + '</select></div>' +
        '<div class="ad-row"><div><label>תאריך</label><input name="date" type="date" required value="' + S.today + '"></div><div><label>שעה</label><input name="time" type="time" step="300" required></div></div>' +
        '<div><label>שם מלא</label><input name="name" required maxlength="60"></div><div><label>טלפון נייד</label><input name="phone" type="tel" required dir="ltr"></div>' +
        '<div><label>קוד שובר (לא חובה)</label><input name="voucher" dir="ltr"></div><div><label>הערה (לא חובה)</label><input name="note" maxlength="300"></div>', function (f) {
        return api('create', { serviceId: f.svc.value, date: f.date.value, startMin: toMin(f.time.value), name: f.name.value, phone: f.phone.value, voucher: f.voucher.value, note: f.note.value })
          .then(function (r) { if (!r.ok) return errMsg(r); toast('התור נוסף'); S.week = addDays(f.date.value, -dow(f.date.value)); cal(); });
      });
    });
  }

  /* ---------- blocks & extra slots ---------- */
  function blocks() {
    loadSettings().then(function (r) {
      if (!r.ok) return;
      var bl = r.blocks.map(function (b) {
        var when = b.dateFrom === b.dateTo ? dateHe(b.dateFrom) : dShort(b.dateFrom) + ' – ' + dShort(b.dateTo);
        var hrs = b.startMin == null ? 'כל היום' : tm(b.startMin) + '–' + tm(b.endMin);
        return '<div><span><b>' + esc(when) + '</b> · ' + hrs + (b.note ? ' · ' + esc(b.note) : '') + '</span><button class="ad-btn sm danger" data-rb="' + b.id + '">הסרה</button></div>';
      }).join('') || '<p class="ad-empty">אין חסימות קרובות</p>';
      var ex = r.extras.map(function (x) {
        return '<div><span><b>' + esc(dateHe(x.date)) + '</b> · ' + tm(x.startMin) + '</span><button class="ad-btn sm danger" data-rx="' + x.id + '">הסרה</button></div>';
      }).join('') || '<p class="ad-empty">אין שעות נוספות</p>';
      main().innerHTML =
        '<section class="ad-card"><h2>חסימה / חופשה</h2><form id="bf"><div class="ad-row"><div><label>מתאריך</label><input name="from" type="date" required value="' + r.today + '"></div>' +
        '<div><label>עד תאריך</label><input name="to" type="date" value="' + r.today + '"></div></div>' +
        '<div class="ad-row" data-mt="10"><div><label>משעה (ריק = כל היום)</label><input name="s" type="time" step="300"></div><div><label>עד שעה</label><input name="e" type="time" step="300"></div></div>' +
        '<div class="ad-row" data-mt="10"><div><label>הערה</label><input name="note" placeholder="חופשה, חג, סידורים…" maxlength="80"></div><button class="ad-btn">הוספת חסימה</button></div></form>' +
        '<h3>חסימות קרובות</h3><div class="ad-list">' + bl + '</div></section>' +
        '<section class="ad-card"><h2>שעה נוספת חריגה</h2><p class="ad-empty">פותחת שעה שלא קיימת בשעות הקבועות, ביום מסוים.</p><form id="xf" class="ad-row"><div><label>תאריך</label><input name="d" type="date" required value="' + r.today + '"></div>' +
        '<div><label>שעה</label><input name="t" type="time" step="300" required></div><button class="ad-btn">הוספה</button></form>' +
        '<h3>שעות נוספות</h3><div class="ad-list">' + ex + '</div></section>';
      document.getElementById('bf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target;
        api('addBlock', { dateFrom: f.from.value, dateTo: f.to.value || f.from.value, startMin: f.s.value ? toMin(f.s.value) : null, endMin: f.e.value ? toMin(f.e.value) : null, note: f.note.value })
          .then(function (x) { toast(x.ok ? 'החסימה נוספה' : errMsg(x)); if (x.ok) blocks(); });
      };
      document.getElementById('xf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target;
        api('addExtra', { date: f.d.value, startMin: toMin(f.t.value) }).then(function (x) { toast(x.ok ? 'השעה נוספה' : errMsg(x)); if (x.ok) blocks(); });
      };
      main().querySelectorAll('[data-rb],[data-rx]').forEach(function (b) {
        b.onclick = function () {
          api(b.dataset.rb ? 'removeBlock' : 'removeExtra', { id: b.dataset.rb || b.dataset.rx }).then(function (x) { toast(x.ok ? 'הוסר' : errMsg(x)); blocks(); });
        };
      });
    });
  }

  /* ---------- hours & settings ---------- */
  function hours() {
    loadSettings().then(function (r) {
      if (!r.ok) return;
      var c = JSON.parse(JSON.stringify(r.config));
      function draw() {
        main().innerHTML = '<section class="ad-card"><h2>שעות התחלה קבועות</h2><p class="ad-empty">בכל יום – השעות שבהן אפשר להתחיל טיפול. יום בלי שעות = סגור.</p><div class="ad-hours">' +
          c.hours.map(function (list, d) {
            return '<div class="d"><b>' + DAYS[d] + '</b><div class="ad-chips">' + list.map(function (m, i) {
              return '<span class="ad-chip">' + tm(m) + '<button type="button" aria-label="הסרת ' + tm(m) + '" data-del="' + d + ':' + i + '">×</button></span>';
            }).join('') + '<input class="ad-chip-add" type="time" step="300" aria-label="הוספת שעה ליום ' + DAYS[d] + '" data-add="' + d + '"></div></div>';
          }).join('') + '</div></section>' +
          '<section class="ad-card"><h2>כללי זימון</h2><div class="ad-row">' +
          '<div><label>כמה ימים קדימה</label><input id="hz" type="number" min="7" max="365" value="' + c.horizonDays + '"></div>' +
          '<div><label>מינימום שעות לפני תור</label><input id="ml" type="number" min="0" max="48" step="0.5" value="' + c.minLeadMin / 60 + '"></div>' +
          '<div><label>ביטול עצמי עד (שעות לפני)</label><input id="cw" type="number" min="0" max="168" value="' + c.cancelWindowH + '"></div>' +
          '<div><label>תורים עתידיים לטלפון</label><input id="mx" type="number" min="1" max="20" value="' + c.maxFuturePerPhone + '"></div></div>' +
          '<h3>טקסטים בעמוד הזימון</h3><div><label>כתובת</label><input id="t-address" value="' + esc(c.texts.address) + '"></div>' +
          '<div data-mt="10"><label>לפני שמגיעים</label><textarea id="t-prep">' + esc(c.texts.prep) + '</textarea></div>' +
          '<div data-mt="10"><label>מדיניות ביטול</label><textarea id="t-policy">' + esc(c.texts.policy) + '</textarea></div>' +
          '<p data-mt="16"><button class="ad-btn pink" id="save-cfg">שמירת השינויים</button></p></section>';
      }
      draw();
      main().addEventListener('click', function (e) {
        var b = e.target.closest('[data-del]'); if (!b) return;
        var p = b.dataset.del.split(':'); c.hours[+p[0]].splice(+p[1], 1); draw();
      });
      main().addEventListener('change', function (e) {
        if (e.target.dataset.add == null || !e.target.value) return;
        var d = +e.target.dataset.add, m = toMin(e.target.value);
        if (c.hours[d].indexOf(m) < 0) { c.hours[d].push(m); c.hours[d].sort(function (x, y) { return x - y; }); }
        draw();
      });
      main().addEventListener('click', function (e) {
        if (e.target.id !== 'save-cfg') return;
        var v = function (id) { return document.getElementById(id).value; };
        api('config', { config: { hours: c.hours, horizonDays: +v('hz'), minLeadMin: Math.round(+v('ml') * 60), cancelWindowH: +v('cw'), maxFuturePerPhone: +v('mx'),
          texts: { address: v('t-address'), prep: v('t-prep'), policy: v('t-policy') } } }).then(function (x) { toast(x.ok ? 'נשמר ✓' : errMsg(x)); });
      });
    });
  }

  /* ---------- treatments ---------- */
  function services() {
    loadSettings().then(function (r) {
      if (!r.ok) return;
      main().innerHTML = r.services.map(function (s) {
        return '<section class="ad-card"><h2>' + esc(s.name) + '</h2><form data-svc="' + esc(s.id) + '"><div class="ad-row">' +
          '<div><label>שם</label><input name="name" value="' + esc(s.name) + '"></div><div><label>מחיר (₪)</label><input name="price" type="number" min="0" value="' + (s.price == null ? '' : s.price) + '"></div>' +
          '<div><label>משך</label><select name="dur">' + [30, 45, 60, 75, 90, 120].map(function (m) { return '<option' + (m === s.durationMin ? ' selected' : '') + ' value="' + m + '">' + m + ' דק׳</option>'; }).join('') + '</select></div>' +
          '<div><label>פתוח לזימון</label><select name="active"><option value="1"' + (s.active ? ' selected' : '') + '>כן</option><option value="0"' + (s.active ? '' : ' selected') + '>לא</option></select></div></div>' +
          '<div data-mt="10"><label>הערה שמופיעה כשבוחרים את הטיפול</label><textarea name="note">' + esc(s.note || '') + '</textarea></div>' +
          '<p data-mt="12"><button class="ad-btn">שמירה</button></p></form></section>';
      }).join('');
      main().querySelectorAll('form[data-svc]').forEach(function (f) {
        f.onsubmit = function (e) {
          e.preventDefault();
          api('service', { service: { id: f.dataset.svc, name: f.name.value, price: f.price.value === '' ? null : +f.price.value, durationMin: +f.dur.value, active: f.active.value === '1', note: f.note.value } })
            .then(function (x) { toast(x.ok ? 'נשמר ✓' : errMsg(x)); if (x.ok) S.settings = null; });
        };
      });
    });
  }

  /* ---------- vouchers ---------- */
  function vouchers() {
    Promise.all([get('vouchers'), S.settings ? Promise.resolve(S.settings) : loadSettings()]).then(function (res) {
      var r = res[0]; if (!r.ok) return;
      var names = {}; r.services.forEach(function (s) { names[s.id] = s.name; });
      var list = r.vouchers.map(function (v) {
        var ops = v.status === 'active'
          ? '<button class="ad-btn sm ghost" data-vs="redeemed" data-code="' + v.code + '">סימון מומש</button><button class="ad-btn sm danger" data-vs="cancelled" data-code="' + v.code + '">ביטול</button>'
          : v.status !== 'expired' ? '<button class="ad-btn sm ghost" data-vs="active" data-code="' + v.code + '">החזרה לפעיל</button>' : '';
        return '<div><span><span class="ad-code">' + esc(v.code) + '</span><br>' + esc(v.serviceId ? names[v.serviceId] : 'לבחירה') +
          (v.recipient ? ' · ' + esc(v.recipient) : '') + ' · עד ' + (v.expiresOn ? dShort(v.expiresOn) + '.' + v.expiresOn.slice(2, 4) : '—') +
          ' · <span class="ad-tag ' + (v.status === 'active' ? '' : 'pink') + '">' + V_STATUS[v.status] + '</span></span>' + ops + '</div>';
      }).join('') || '<p class="ad-empty">עוד אין שוברים</p>';
      main().innerHTML = '<section class="ad-card"><h2>שובר מתנה חדש</h2><form id="vf"><div class="ad-row">' +
        '<div><label>טיפול</label><select name="svc">' + serviceOptions('', true) + '</select></div>' +
        '<div><label>שם המקבלת</label><input name="rc" maxlength="60"></div>' +
        '<div><label>בתוקף עד</label><input name="exp" type="date" value="' + addDays(r.today, 365) + '"></div></div>' +
        '<div data-mt="10"><label>הערה פנימית (מי קנתה, איך שולם)</label><input name="note" maxlength="200"></div>' +
        '<p data-mt="12"><button class="ad-btn pink">יצירת קוד</button></p></form><div id="vnew"></div></section>' +
        '<section class="ad-card"><h2>כל השוברים</h2><div class="ad-list">' + list + '</div></section>';
      document.getElementById('vf').onsubmit = function (e) {
        e.preventDefault(); var f = e.target;
        api('voucher', { serviceId: f.svc.value || null, recipient: f.rc.value, expiresOn: f.exp.value, note: f.note.value }).then(function (x) {
          if (!x.ok) return toast(errMsg(x));
          var v = x.voucher, text = 'שובר מתנה לטיפול אצל דבי מנחם 🌿\nקוד: ' + v.code + '\nלקביעת התור: ' + location.origin + '/booking/ – בשלב הפרטים לוחצים "יש לי שובר מתנה".';
          vouchers();
          setTimeout(function () {
            var box = document.getElementById('vnew');
            if (box) box.innerHTML = '<p data-mt="14">נוצר הקוד <span class="ad-code">' + esc(v.code) + '</span></p><p class="ad-row" data-mt="8"><button class="ad-btn ghost sm" id="vcopy">העתקת הודעה לשליחה</button></p>';
            var c = document.getElementById('vcopy'); if (c) c.onclick = function () { navigator.clipboard.writeText(text).then(function () { toast('ההודעה הועתקה'); }); };
          }, 300);
        });
      };
      main().querySelectorAll('[data-vs]').forEach(function (b) {
        b.onclick = function () { api('voucherStatus', { code: b.dataset.code, status: b.dataset.vs }).then(function (x) { toast(x.ok ? 'עודכן' : errMsg(x)); vouchers(); }); };
      });
    });
  }

  /* ---------- boot ---------- */
  get('me').then(function (r) {
    if (r.ok && r.admin) shell();
    else if (r.ok && !r.configured) app.innerHTML = '<div class="ad-login"><p class="ad-msg">' + ERR.not_configured + '</p></div>';
    else login();
  });
})();
