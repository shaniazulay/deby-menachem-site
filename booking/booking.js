/* דבי מנחם – booking flow (4 steps) + personal appointment page.
   body[data-mode="book"]  → /booking/
   body[data-mode="appt"]  → /booking/tor/?id=<token>  (view / move / cancel) */
(function () {
  'use strict';

  /* brand:start — the business identity. The Cloudflare build replaces this block for another business (scripts/build-cf.mjs). */
  var BR = { name: 'דבי מנחם', sign: 'דבי', wa: '972584502900', voucherPrefix: 'DEBI', logo: 'img/logo.webp', fallbackImage: 'svc-reflex.webp',
    shareTag: 'רפלקסולוגיה ועיסוי משולב לנשים', shareLine: 'רפלקסולוגיה  •  עיסוי משולב  •  אבנים חמות  •  כוסות רוח', shareSide: 'לנשים בלבד · מגדל העמק',
    sharePhoto: 'img/hero.webp', sharePhoto3: 'img/svc-stones.webp', badge: 'badge-hero-full.svg', badge2: 'badge-services.svg', colors: {} };
  /* brand:end */
  var WA = BR.wa;
  var BASE = document.body.dataset.base || '../';
  var MODE = document.body.dataset.mode;
  var HE_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var HE_DOW = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

  var ERR = {
    name: 'צריך שם מלא, לפחות שתי אותיות',
    phone: 'מספר נייד לא תקין, למשל 050-1234567',
    voucher: 'קוד השובר לא תקין או שכבר מומש. אפשר לבדוק איתי בוואטסאפ.',
    voucher_service: 'השובר הזה מיועד לטיפול אחר. אפשר לחזור ולבחור אותו, או לכתוב לי.',
    taken: 'השעה הזאת נתפסה ממש עכשיו. בחרי שעה אחרת מהרשימה המעודכנת.',
    limit: 'כבר יש שני תורים קרובים על המספר הזה. לתיאום נוסף אפשר לכתוב לי בוואטסאפ.',
    rate: 'היו יותר מדי ניסיונות מהחיבור הזה היום. אפשר לכתוב לי בוואטסאפ ואקבע לך ידנית.',
    window: 'נשארו פחות מ־24 שעות לתור, אז שינוי או ביטול – רק מולי בוואטסאפ.',
    notfound: 'לא מצאתי את התור הזה. אולי הקישור לא הועתק עד הסוף?',
    server: 'משהו השתבש בשמירה. נסי שוב בעוד רגע, או כתבי לי בוואטסאפ.',
    net: 'נראה שאין חיבור לאינטרנט. בדקי את החיבור ונסי שוב.'
  };

  /* ---------------- helpers ---------------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function dParts(s) { return { y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10) }; }
  function dow(s) { var p = dParts(s); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); }
  function dateHe(s) { var p = dParts(s); return 'יום ' + HE_DAYS[dow(s)] + ', ' + p.d + ' ב' + HE_MONTHS[p.m - 1]; }
  function dateShort(s) { var p = dParts(s); return HE_DOW[dow(s)] + ' ' + p.d + '.' + p.m; }
  function addMonths(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1); }
  function addDays(s, n) { var p = dParts(s); return new Date(Date.UTC(p.y, p.m - 1, p.d + n)).toISOString().slice(0, 10); }
  function durHe(m) { return m === 60 ? 'שעה' : m === 90 ? 'שעה וחצי' : m === 120 ? 'שעתיים' : m + ' דקות'; }
  function priceHe(a) { return a.voucher ? 'שובר מתנה' : a.price != null ? '₪' + a.price : 'בתיאום'; }
  function waLink(text) { return 'https://wa.me/' + WA + (text ? '?text=' + encodeURIComponent(text) : ''); }

  function api(path, opts) {
    opts = opts || {};
    return fetch('/api/' + path, {
      method: opts.body ? 'POST' : 'GET', credentials: 'same-origin',
      headers: opts.body ? { 'Content-Type': 'application/json' } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'server' }; });
    }, function () { return { ok: false, error: 'net' }; });
  }

  /* ---------------- state ---------------- */
  var S = {
    step: 1, services: [], rules: {}, texts: {}, today: null,
    service: null, month: null, months: {}, date: null, start: null,
    name: '', phone: '', voucher: '', voucherOpen: false,
    appt: null, link: null, moving: false, busy: false
  };
  var stage = $('#bk-stage'), bar = $('#bk-bar'), next = $('#bk-next'), barSum = $('#bk-bar-sum');

  /* ---------------- aside / progress / bar ---------------- */
  function syncChrome() {
    var sum = {
      service: S.service ? S.service.name : '—',
      when: S.date && S.start != null ? dateShort(S.date) + ' · ' + tm(S.start) : '—',
      who: S.step > 3 || (S.appt && S.step === 4) ? (S.appt ? S.appt.name : S.name) : (S.name || '—'),
      done: S.step === 4 ? (S.appt && S.appt.status === 'cancelled' ? 'בוטל' : 'נקבע ✓') : '—'
    };
    $$('[data-sum]').forEach(function (el) { el.textContent = sum[el.dataset.sum]; });
    $$('#bk-path li').forEach(function (li) {
      var n = +li.dataset.step;
      li.classList.toggle('filled', n < S.step || (n === 4 && S.step === 4));
      li.classList.toggle('current', n === S.step && S.step !== 4);
    });
    $$('.bk-progress i').forEach(function (i, idx) { i.className = idx + 1 < S.step || S.step === 4 ? 'on' : idx + 1 === S.step ? 'now' : ''; });

    var showBar = S.step === 2 || S.step === 3;
    bar.hidden = !showBar;
    if (!showBar) return;
    var line = S.service ? '<b>' + esc(S.service.name) + '</b>' : '';
    line += S.date && S.start != null ? esc(dateHe(S.date) + ' · ' + tm(S.start)) : 'בחרי יום ושעה';
    barSum.innerHTML = line;
    var label = S.step === 2 ? (S.moving ? 'שמירת המועד החדש' : 'המשך') : 'קביעת התור';
    if (S.busy) label = S.moving ? 'שומרת…' : 'קובעת…';
    next.querySelector('span').textContent = label;
    next.classList.toggle('busy', S.busy);
    next.disabled = S.busy || (S.step === 2 && (S.date == null || S.start == null));
  }

  function go(step, opts) {
    S.step = step;
    if (!(opts && opts.noHistory) && MODE === 'book') {
      try { history.pushState({ step: step }, '', step === 1 ? location.pathname : location.pathname + location.search); } catch (e) { /* ignore */ }
    }
    render();
    if (!(opts && opts.keepScroll)) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      var h = $('.bk-step h1', stage); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }

  function render() {
    if (S.step === 1) renderServices();
    else if (S.step === 2) renderWhen();
    else if (S.step === 3) renderDetails();
    else renderDone();
    syncChrome();
  }

  function head(n, title, sub) {
    return '<div class="bk-head"><p class="bk-overline"><i></i><span>' + (S.moving ? 'הזזת התור' : 'שלב ' + n + ' מתוך 4') + '</span></p>' +
      '<h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';
  }
  function backBtn() { return '<button class="bk-back" type="button" data-back>חזרה</button>'; }

  /* ---------------- step 1 ---------------- */
  function renderServices() {
    var cards = S.services.map(function (s) {
      return '<li><button class="bk-svc" type="button" data-svc="' + esc(s.id) + '">' +
        '<span class="ph"><img src="' + esc(/^data:image\//.test(s.image || '') ? s.image : BASE + 'assets/img/' + (s.image || BR.fallbackImage)) + '" alt="" loading="lazy"></span>' +
        '<span class="txt"><span class="nm">' + esc(s.name) + '</span><span class="meta"><span>' + durHe(s.durationMin) + '</span><i></i><span>' +
        (s.price != null ? '₪' + s.price : 'בתיאום') + '</span></span><span class="blurb">' + esc(s.blurb || '') + '</span></span>' +
        '<span class="go" aria-hidden="true"><img src="' + BASE + 'assets/icon-arrow.svg" alt=""></span></button></li>';
    }).join('');
    stage.innerHTML = '<section class="bk-step">' + head(1, 'איזה טיפול <em>מתאים לך היום?</em>', 'כל הטיפולים אישיים, לנשים בלבד. אחרי הבחירה נעבור ללוח ולשעות הפנויות.') +
      (cards ? '<ul class="bk-services">' + cards + '</ul>' : '<p class="bk-empty">כרגע אין טיפולים פתוחים לקביעה. אפשר לכתוב לי בוואטסאפ.</p>') + '</section>';
  }

  /* ---------------- step 2 ---------------- */
  function loadMonth(ym) {
    var key = S.service.id + '|' + ym;
    if (S.months[key]) return Promise.resolve(S.months[key]);
    var q = 'availability?service=' + encodeURIComponent(S.service.id) + '&month=' + ym + (S.moving && S.appt ? '&id=' + encodeURIComponent(S.token) : '');
    return api(q).then(function (r) {
      if (!r.ok) throw r;
      S.months[key] = r.days || {};
      return S.months[key];
    });
  }
  function maxMonth() { return addDays(S.today, S.rules.horizonDays || 60).slice(0, 7); }

  function renderWhen() {
    var note = S.service.note ? '<p class="bk-note">' + esc(S.service.note) + '</p>' : '';
    stage.innerHTML = '<section class="bk-step">' + (S.moving ? '' : backBtn()) +
      head(2, S.moving ? 'לאיזה מועד <em>להזיז?</em>' : 'מתי <em>נוח לך?</em>') +
      '<p class="bk-chosen">' + esc(S.service.name) + ' · ' + durHe(S.service.durationMin) + '</p>' + note +
      '<div class="bk-two"><div class="bk-cal" id="bk-cal"><p class="bk-empty">טוענת את הלוח…</p></div>' +
      '<div class="bk-times" id="bk-times"></div></div></section>';
    drawCalendar();
  }

  function drawCalendar() {
    var cal = $('#bk-cal'); if (!cal) return;
    var ym = S.month, first = ym + '-01', lead = dow(first);
    var p = dParts(first), daysIn = new Date(Date.UTC(p.y, p.m, 0)).getUTCDate();
    var minM = S.today.slice(0, 7), maxM = maxMonth();
    loadMonth(ym).then(function (days) {
      var cells = '';
      for (var i = 0; i < lead; i++) cells += '<span aria-hidden="true"></span>';
      for (var d = 1; d <= daysIn; d++) {
        var ds = ym + '-' + pad(d), free = (days[ds] || []).length > 0;
        cells += '<button class="bk-day' + (ds === S.today ? ' today' : '') + '" type="button" data-day="' + ds + '"' +
          (free ? '' : ' disabled') + ' aria-pressed="' + (ds === S.date) + '" aria-label="' + esc(dateHe(ds)) + (free ? '' : ', אין שעות פנויות') + '">' + d + '</button>';
      }
      cal.innerHTML = '<div class="bk-cal-head"><h2>' + HE_MONTHS[p.m - 1] + ' ' + p.y + '</h2><div class="bk-cal-nav">' +
        '<button class="prev" type="button" data-month="-1" aria-label="החודש הקודם"' + (ym <= minM ? ' disabled' : '') + '><img src="' + BASE + 'assets/c-chevron.svg" alt=""></button>' +
        '<button class="next" type="button" data-month="1" aria-label="החודש הבא"' + (ym >= maxM ? ' disabled' : '') + '><img src="' + BASE + 'assets/c-chevron.svg" alt=""></button></div></div>' +
        '<div class="bk-dow" aria-hidden="true">' + HE_DOW.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
        '<div class="bk-days" role="group" aria-label="ימים בחודש">' + cells + '</div>' +
        '<p class="bk-cal-legend"><i></i>יש שעות פנויות</p>';
      drawTimes();
      // First visit to a month with nothing free: jump forward once, quietly.
      if (!S.date && !Object.keys(days).some(function (k) { return days[k].length; }) && ym < maxM && !S._jumped) {
        S._jumped = true; S.month = addMonths(ym, 1); drawCalendar();
      }
    }, function (r) {
      cal.innerHTML = '<p class="bk-error-box">' + esc(ERR[r && r.error] || ERR.server) + '</p>';
    });
  }

  function drawTimes() {
    var box = $('#bk-times'); if (!box) return;
    if (!S.date) { box.innerHTML = '<p class="bk-empty">בחרי יום בלוח, והשעות הפנויות יופיעו כאן.</p>'; return; }
    var slots = (S.months[S.service.id + '|' + S.date.slice(0, 7)] || {})[S.date] || [];
    if (!slots.length) { box.innerHTML = '<p class="bk-empty">לא נשארו שעות פנויות ביום הזה. נסי יום אחר.</p>'; return; }
    var groups = [['בוקר', 0, 720], ['צהריים', 720, 1020], ['ערב', 1020, 1440]];
    var html = '<h3 class="day-title">' + esc(dateHe(S.date)) + '</h3>';
    groups.forEach(function (g) {
      var list = slots.filter(function (m) { return m >= g[1] && m < g[2]; });
      if (!list.length) return;
      html += '<h3>' + g[0] + '</h3><div class="bk-slots">' + list.map(function (m) {
        return '<button class="bk-slot" type="button" data-start="' + m + '" aria-pressed="' + (m === S.start) + '">' + tm(m) + '</button>';
      }).join('') + '</div>';
    });
    box.innerHTML = html;
  }

  /* ---------------- step 3 ---------------- */
  function renderDetails() {
    stage.innerHTML = '<section class="bk-step">' + backBtn() + head(3, 'שני פרטים <em>וסיימנו</em>', esc(S.service.name) + ' · ' + esc(dateHe(S.date)) + ' · ' + tm(S.start)) +
      '<form class="bk-form" id="bk-form" novalidate>' +
      '<div class="bk-field"><label for="f-name">שם מלא</label><input id="f-name" name="name" autocomplete="name" maxlength="60" required value="' + esc(S.name) + '" aria-describedby="e-name"><span class="err" id="e-name" role="alert"></span></div>' +
      '<div class="bk-field"><label for="f-phone">טלפון נייד</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" required placeholder="050-1234567" value="' + esc(S.phone) + '" aria-describedby="e-phone"><span class="err" id="e-phone" role="alert"></span></div>' +
      '<div class="bk-hp" aria-hidden="true"><label for="f-web">אתר</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>' +
      '<button class="bk-voucher-toggle" type="button" aria-expanded="' + S.voucherOpen + '" aria-controls="v-box">יש לי שובר מתנה</button>' +
      '<div class="bk-field" id="v-box"' + (S.voucherOpen ? '' : ' hidden') + '><label for="f-voucher">קוד השובר</label><input id="f-voucher" name="voucher" autocomplete="off" maxlength="14" placeholder="' + BR.voucherPrefix + '-XXXXXX" dir="ltr" value="' + esc(S.voucher) + '" aria-describedby="e-voucher"><span class="err" id="e-voucher" role="alert"></span></div>' +
      '<p class="bk-terms"><b>מדיניות ביטול:</b> ' + esc(S.texts.policy || '') + '<br>בקביעת התור את מאשרת את התנאים.</p>' +
      '<div class="bk-error-box" id="bk-form-err" hidden></div>' +
      '<p class="bk-privacy">השם והטלפון נשמרים רק לניהול התור שלך אצלי, ולא מועברים לאף אחד. אפשר לבקש למחוק אותם בכל רגע. <a href="' + BASE + 'privacy/">למדיניות הפרטיות</a></p>' +
      '</form></section>';
  }

  function fieldErr(name, code) {
    var input = $('#f-' + name), out = $('#e-' + name);
    if (!input || !out) return;
    input.setAttribute('aria-invalid', code ? 'true' : 'false');
    out.textContent = code ? ERR[code] || ERR.server : '';
  }

  function validLocal() {
    var ok = true;
    var letters = (S.name.match(/[A-Za-z֐-׿]/g) || []).length;
    fieldErr('name', letters >= 2 ? '' : 'name'); if (letters < 2) ok = false;
    var digits = S.phone.replace(/\D/g, '').replace(/^972/, '0');
    var phoneOk = /^05\d{8}$/.test(digits);
    fieldErr('phone', phoneOk ? '' : 'phone'); if (!phoneOk) ok = false;
    if (!ok) { var bad = $('[aria-invalid="true"]', stage); if (bad) bad.focus(); }
    return ok;
  }

  function submitBooking() {
    var f = $('#bk-form'); if (!f || S.busy) return;
    S.name = f.name.value; S.phone = f.phone.value; S.voucher = S.voucherOpen && f.voucher ? f.voucher.value.trim() : '';
    $('#bk-form-err').hidden = true;
    fieldErr('voucher', '');
    if (!validLocal()) return;
    S.busy = true; syncChrome();
    api('book', { body: { service: S.service.id, date: S.date, startMin: S.start, name: S.name, phone: S.phone, voucher: S.voucher, website: f.website.value } })
      .then(function (r) {
        S.busy = false;
        if (r.ok) { S.appt = r.appointment; S.token = r.appointment.token; S.link = r.link; S.texts = r.texts || S.texts; go(4); return; }
        if (r.error === 'fields' && r.fields) { Object.keys(r.fields).forEach(function (k) { fieldErr(k, r.fields[k]); }); syncChrome(); return; }
        if (r.error === 'taken') { delete S.months[S.service.id + '|' + S.date.slice(0, 7)]; S.start = null; go(2); flash(ERR.taken); return; }
        var box = $('#bk-form-err'); box.innerHTML = esc(ERR[r.error] || ERR.server) + ' <a href="' + waLink('היי ' + BR.sign + ', ניסיתי לקבוע תור באתר ולא הצלחתי') + '" target="_blank" rel="noopener noreferrer">לוואטסאפ</a>';
        box.hidden = false; syncChrome();
      });
  }

  function flash(msg) {
    var h = $('.bk-head', stage);
    if (h) h.insertAdjacentHTML('afterend', '<p class="bk-error-box" role="alert">' + esc(msg) + '</p>');
  }

  /* ---------------- step 4 / appointment page ---------------- */
  function gcalUrl(a) {
    var p = dParts(a.date), s = new Date(Date.UTC(p.y, p.m - 1, p.d, 0, a.startMin)), e = new Date(s.getTime() + a.durationMin * 60000);
    var f = function (d) { return d.toISOString().slice(0, 19).replace(/[-:]/g, ''); };
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
      action: 'TEMPLATE', text: a.serviceName + ' אצל ' + BR.name, dates: f(s) + '/' + f(e), ctz: 'Asia/Jerusalem',
      location: S.texts.address || '', details: 'פרטי התור ושינוי מועד:\n' + S.link
    });
  }

  function renderDone() {
    var a = S.appt, cancelled = a.status === 'cancelled', fresh = MODE === 'book';
    var waText = 'התור שלי אצל ' + BR.name + ': ' + a.serviceName + ', ' + dateHe(a.date) + ' בשעה ' + tm(a.startMin) + '\n' + S.link;
    var title = cancelled ? 'התור <em>בוטל</em>' : fresh ? 'התור נקבע, <em>נתראה!</em>' : a.past ? 'התור <em>הזה עבר</em>' : 'התור <em>שלך</em>';
    var statusTag = cancelled ? '<span class="t-status cancelled">בוטל</span>' : a.status === 'no_show' ? '' : a.arrived && !a.past ? '<span class="t-status">אישרת הגעה ✓</span>' : '<span class="t-status">מאושר</span>';
    var html = '<section class="bk-step">' +
      (fresh ? '<div class="bk-done-mark" aria-hidden="true"><svg viewBox="0 0 30 30"><path d="M7 15.5l5.2 5.2L23.5 9.5"/></svg></div>' : '') +
      '<div class="bk-head"><p class="bk-overline"><i></i><span>' + (fresh ? 'שלב 4 מתוך 4' : 'הקישור האישי שלך') + '</span></p><h1>' + title + '</h1>' +
      (fresh ? '<p class="sub">התור נכנס ליומן שלי, ואני מחכה לך.</p>' : '') + '</div>' +
      '<div class="bk-ticket">' + statusTag + '<p class="t-svc">' + esc(a.serviceName) + '</p><p class="t-when">' + esc(dateHe(a.date)) + ' · ' + tm(a.startMin) + '</p>' +
      '<dl><dt>על שם</dt><dd>' + esc(a.name) + '</dd><dt>משך</dt><dd>' + durHe(a.durationMin) + '</dd><dt>מחיר</dt><dd>' + priceHe(a) + '</dd></dl></div>';

    if (!cancelled && !a.past && !fresh) {
      html += a.arrived
        ? '<div class="bk-arrive done" role="status"><b>אישרת הגעה, תודה!</b><p>מחכה לך ' + esc(dateHe(a.date)) + ' בשעה ' + tm(a.startMin) + '.</p></div>'
        : '<div class="bk-arrive"><p>מגיעה? אישור קטן עוזר לי להתכונן.</p><button class="bk-act primary" type="button" data-arrive>מאשרת הגעה</button></div>';
    }
    if (!cancelled && !a.past) {
      if (fresh) {
        html += '<div class="bk-link-box"><b>הקישור האישי לתור שלך</b><p>כדאי לשמור אותו. דרכו אפשר תמיד לראות מתי התור, להוסיף ליומן, להזיז או לבטל.</p>' +
          '<div class="bk-link-row"><input id="bk-link" readonly value="' + esc(S.link) + '" aria-label="הקישור לתור"><button class="bk-act" type="button" data-copy>העתקה</button></div></div>';
      }
      html += '<div class="bk-actions">' +
        '<a class="bk-act wa" href="https://wa.me/?text=' + encodeURIComponent(waText) + '" target="_blank" rel="noopener noreferrer"><i class="ic"><img src="' + BASE + 'assets/icon-whatsapp.svg" alt=""></i>שמירה בוואטסאפ</a>' +
        '<a class="bk-act" href="' + esc(gcalUrl(a)) + '" target="_blank" rel="noopener noreferrer"><i class="ic"><img src="' + BASE + 'assets/c-clock.svg" alt=""></i>יומן גוגל</a>' +
        '<a class="bk-act wide" href="/api/appointment?id=' + encodeURIComponent(S.token) + '&amp;format=ics"><i class="ic"><img src="' + BASE + 'assets/c-clock.svg" alt=""></i>הוספה ליומן באייפון / אאוטלוק</a>';
      if (!fresh) {
        if (a.canChange) {
          html += '<button class="bk-act" type="button" data-move>הזזת התור</button><button class="bk-act danger" type="button" data-cancel>ביטול התור</button>';
        } else {
          html += '<p class="bk-terms full">' + esc(ERR.window) + '</p>' +
            '<a class="bk-act wa wide" href="' + waLink('היי ' + BR.sign + ', לגבי התור שלי ב' + dateHe(a.date) + ' בשעה ' + tm(a.startMin)) + '" target="_blank" rel="noopener noreferrer"><i class="ic"><img src="' + BASE + 'assets/icon-whatsapp.svg" alt=""></i>לכתוב ל' + BR.sign + '</a>';
        }
      }
      html += '</div>';
    }
    if (cancelled || a.past || fresh) {
      html += '<div class="bk-actions"><a class="bk-act wide" href="' + (MODE === 'book' ? './' : '../') + '">קביעת תור ' + (cancelled ? 'חדש' : 'נוסף') + '</a></div>';
    }

    if (!cancelled && !a.past) {
      var svc = S.services.filter(function (s) { return s.id === a.serviceId; })[0];
      var addr = S.texts.address || '';
      html += '<div class="bk-know"><h3>חשוב לדעת</h3>' +
        (addr ? '<div><img src="' + BASE + 'assets/c-pin.svg" alt=""><p><b>הכתובת</b>' + esc(addr) + ' · <a href="https://waze.com/ul?q=' + encodeURIComponent(addr) + '&amp;navigate=yes" target="_blank" rel="noopener noreferrer">ניווט בוויז</a></p></div>' : '') +
        (S.texts.prep ? '<div><img src="' + BASE + 'assets/c-clock.svg" alt=""><p><b>לפני שמגיעים</b>' + esc(S.texts.prep) + '</p></div>' : '') +
        (svc && svc.note ? '<div><img src="' + BASE + 'assets/c-chat.svg" alt=""><p><b>על ' + esc(svc.name) + '</b>' + esc(svc.note) + '</p></div>' : '') +
        (S.texts.policy ? '<div><img src="' + BASE + 'assets/c-phone.svg" alt=""><p><b>מדיניות ביטול</b>' + esc(S.texts.policy) + '</p></div>' : '') +
        '</div>';
    }
    html += '</section>';
    stage.innerHTML = html;
  }

  function confirmCancel() {
    var dlg = document.createElement('dialog');
    dlg.className = 'bk-dialog';
    dlg.innerHTML = '<h2>לבטל את התור?</h2><p>' + esc(S.appt.serviceName + ', ' + dateHe(S.appt.date) + ' בשעה ' + tm(S.appt.startMin)) + '. אחרי הביטול השעה תתפנה לאחרות.</p>' +
      '<div class="bk-actions"><button class="bk-act" type="button" value="no">השארת התור</button><button class="bk-act danger" type="button" value="yes">כן, לבטל</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) {
      var v = e.target.closest('button') && e.target.closest('button').value;
      if (!v) return;
      if (v === 'no') { dlg.close(); return; }
      e.target.disabled = true; e.target.textContent = 'מבטלת…';
      api('appointment', { body: { id: S.token, action: 'cancel' } }).then(function (r) {
        dlg.close();
        if (r.ok) { S.appt = r.appointment; render(); } else { alert(ERR[r.error] || ERR.server); }
      });
    });
    dlg.addEventListener('close', function () { dlg.remove(); });
    dlg.showModal();
  }

  function startMove() {
    S.moving = true; S.date = null; S.start = null; S.months = {}; S._jumped = false;
    S.month = S.appt.date.slice(0, 7) < S.today.slice(0, 7) ? S.today.slice(0, 7) : S.appt.date.slice(0, 7);
    go(2);
    stage.querySelector('.bk-step').insertAdjacentHTML('afterbegin', '<button class="bk-back" type="button" data-cancel-move>חזרה לתור</button>');
  }

  function saveMove() {
    if (S.busy) return;
    S.busy = true; syncChrome();
    api('appointment', { body: { id: S.token, action: 'move', date: S.date, startMin: S.start } }).then(function (r) {
      S.busy = false;
      if (r.ok) { S.appt = r.appointment; S.moving = false; go(4); return; }
      if (r.error === 'taken') { S.months = {}; S.start = null; render(); flash(ERR.taken); return; }
      syncChrome(); flash(ERR[r.error] || ERR.server);
    });
  }

  /* ---------------- events ---------------- */
  stage.addEventListener('click', function (e) {
    var t = e.target.closest('button, a'); if (!t) return;
    if (t.dataset.svc) {
      var svc = S.services.filter(function (s) { return s.id === t.dataset.svc; })[0];
      if (S.service !== svc) { S.date = null; S.start = null; S._jumped = false; }
      S.service = svc; S.month = S.month || S.today.slice(0, 7); go(2);
    } else if (t.hasAttribute('data-back')) {
      go(S.step - 1);
    } else if (t.dataset.month) {
      S.month = addMonths(S.month, +t.dataset.month); drawCalendar();
    } else if (t.dataset.day) {
      S.date = t.dataset.day; S.start = null;
      $$('.bk-day', stage).forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      drawTimes(); syncChrome();
      if (window.innerWidth < 1100) { var tb = $('#bk-times'); if (tb) tb.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    } else if (t.dataset.start) {
      S.start = +t.dataset.start;
      $$('.bk-slot', stage).forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      syncChrome();
    } else if (t.classList.contains('bk-voucher-toggle')) {
      S.voucherOpen = !S.voucherOpen; t.setAttribute('aria-expanded', String(S.voucherOpen));
      $('#v-box').hidden = !S.voucherOpen; if (S.voucherOpen) $('#f-voucher').focus();
    } else if (t.hasAttribute('data-copy')) {
      var inp = $('#bk-link');
      (navigator.clipboard ? navigator.clipboard.writeText(S.link) : Promise.reject()).catch(function () { inp.select(); document.execCommand('copy'); })
        .then(function () { t.textContent = 'הועתק ✓'; setTimeout(function () { t.textContent = 'העתקה'; }, 2200); });
    } else if (t.hasAttribute('data-arrive')) {
      t.disabled = true; t.textContent = 'רגע…';
      api('appointment', { body: { id: S.token, action: 'arrive' } }).then(function (r) {
        if (r.ok) { S.appt = r.appointment; render(); } else { t.disabled = false; t.textContent = 'מאשרת הגעה'; flash(ERR[r.error] || ERR.server); }
      });
    } else if (t.hasAttribute('data-cancel')) {
      confirmCancel();
    } else if (t.hasAttribute('data-move')) {
      startMove();
    } else if (t.hasAttribute('data-cancel-move')) {
      S.moving = false; S.date = S.appt.date; S.start = S.appt.startMin; go(4);
    }
  });

  stage.addEventListener('input', function (e) {
    if (e.target.name === 'name') S.name = e.target.value;
    if (e.target.name === 'phone') S.phone = e.target.value;
    if (e.target.getAttribute('aria-invalid') === 'true') fieldErr(e.target.name, '');
  });
  stage.addEventListener('submit', function (e) { e.preventDefault(); submitBooking(); });

  next.addEventListener('click', function () {
    if (S.step === 2) { if (S.moving) saveMove(); else go(3); }
    else if (S.step === 3) submitBooking();
  });

  window.addEventListener('popstate', function (e) {
    if (MODE !== 'book' || S.step === 4) return;
    var step = e.state && e.state.step ? e.state.step : 1;
    if (step >= 2 && !S.service) step = 1;
    if (step >= 3 && (S.date == null || S.start == null)) step = 2;
    go(step, { noHistory: true });
  });

  /* ---------------- boot ---------------- */
  function fatal(code) {
    stage.innerHTML = '<div class="bk-step"><p class="bk-error-box">' + esc(ERR[code] || ERR.server) +
      ' <a href="' + waLink() + '" target="_blank" rel="noopener noreferrer">לוואטסאפ</a></p></div>';
  }

  api('services').then(function (r) {
    if (!r.ok) return fatal(r.error);
    S.services = r.services; S.rules = r.rules; S.texts = r.texts; S.today = r.today; S.month = r.today.slice(0, 7);

    if (MODE === 'appt') {
      S.token = new URLSearchParams(location.search).get('id') || '';
      if (!S.token) return fatal('notfound');
      return api('appointment?id=' + encodeURIComponent(S.token)).then(function (a) {
        if (!a.ok) return fatal(a.error);
        S.appt = a.appointment; S.link = a.link; S.texts = a.texts || S.texts;
        S.service = S.services.filter(function (s) { return s.id === a.appointment.serviceId; })[0] ||
          { id: a.appointment.serviceId, name: a.appointment.serviceName, durationMin: a.appointment.durationMin };
        S.date = a.appointment.date; S.start = a.appointment.startMin; S.name = a.appointment.name;
        go(4, { keepScroll: true });
      });
    }

    var pre = new URLSearchParams(location.search).get('t');
    var svc = S.services.filter(function (s) { return s.id === pre; })[0];
    try { history.replaceState({ step: 1 }, ''); } catch (e) { /* ignore */ }
    if (svc) { S.service = svc; go(2, { keepScroll: true }); } else go(1, { keepScroll: true, noHistory: true });
  });
})();
