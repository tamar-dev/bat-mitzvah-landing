/* ---------- חיבור: באתר פונים לסקריפט ב-fetch. בהדגמה הכול קורה בדפדפן, עם נתונים בדויים ---------- */
const SEND = 'https://script.google.com/macros/s/AKfycbx3Ip5EIvVAt7jxTt1Gja_kv9xSg-BR3UPK8gaMwjZiXLMHkS_qJEXFF6iZ25C3E5c5Ug/exec';
const server = async (fn, ...a) => {
  if (isDemo) return demo(...a);
  const r = await (
    await fetch(SEND, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ type: 'api', fn, args: a }),
    })
  ).json();
  if (r.status !== 'ok') throw Error(r.status === 'error' ? '' : 'המערכת עוד לא הותקנה בסקריפט. בינתיים אפשר לצפות בהדגמה.');
  return r.result;
};
let isDemo = false;
const $ = (i) => document.getElementById(i);
let S = null,
  tab = 'today',
  card = '',
  cust = '',
  q = '',
  f = 'open',
  busy = false,
  form = null,
  timer,
  token = '';
try {
  token = localStorage.getItem('t') || '';
} catch (e) {}
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  il = (d) => (d ? d.split('-').reverse().join('/') : ''),
  when = (t) => new Date(t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
/* הדפדפן מחזיר ספרות: 20 בשבט 5787 -> כ׳ בשבט תשפ״ז */
const hebNum = (s) =>
  s.replace(/\d+/g, (n) => {
    const x = n % 1000,
      y = x % 100,
      tens = '-יכלמנסעפצ'[Math.floor(y / 10)],
      ones = '-אבגדהוזחט'[y % 10],
      r =
        'ת'.repeat(x / 400) +
        ['', 'ק', 'ר', 'ש'][Math.floor((x % 400) / 100)] +
        ({ 15: 'טו', 16: 'טז' }[y] || (tens + ones).replace(/-/g, ''));
    return r.length > 1 ? r.slice(0, -1) + '״' + r.slice(-1) : r + '׳';
  });
const week = (d) => new Date(d + 'T12:00').toLocaleDateString('he-IL', { weekday: 'long' }),
  heb = (d) => hebNum(new Date(d + 'T12:00').toLocaleDateString('he-IL-u-ca-hebrew', { day: 'numeric', month: 'long' }));
const run = server;
let undo = null;
const say = (s, u) => {
  undo = u || null;
  $('toast').textContent = s;
  if (u) $('toast').insertAdjacentHTML('beforeend', '<button type="button" data-a="undo">ביטול</button>');
  $('toast').hidden = !s;
  clearTimeout(timer);
  if (s)
    timer = setTimeout(
      () => {
        $('toast').hidden = true;
        undo = null;
      },
      u ? 12000 : 5000,
    );
};
const wa = (phone, text) => 'https:/' + '/wa.me/972' + phone.slice(1) + '?text=' + encodeURIComponent(text);
/* מה שהעדכון ברקע צריך לדעת: התשובה האחרונה, מונה פעולות, תקלות ברצף, והזמנות שעוד לא נפתחו */
let raw = '',
  ticket = 0,
  fails = 0;
const unseen = new Set();
const act = async (a, d, done, back) => {
  if (busy) return false;
  busy = true;
  ticket++;
  if (!S && !isDemo) loading();
  document.body.setAttribute('aria-busy', 'true');
  say(a ? 'שומרים...' : S ? 'מרעננים...' : '');
  try {
    const x = await run('crm', token, a || '', d || {}),
      r = JSON.parse(x);
    raw = x;
    fails = 0;
    if (r.login) {
      show(false);
      say('');
      return false;
    }
    S = r;
    show(true);
    if (r.error) {
      if ($('dlg').open) $('ferr').textContent = r.error;
      say(r.error);
      draw();
      return false;
    }
    say(done ? '✓ ' + done : '', back);
    $('dlg').close();
    draw();
    return true;
  } catch (x) {
    const m = 'אין תקשורת עם השרת. כדאי לרענן ולבדוק אם הפעולה נשמרה.';
    say(m);
    if ($('dlg').open) $('ferr').textContent = m;
    if (!S) {
      say('');
      loading('לא הצלחנו לטעון את ההזמנות. כדאי לבדוק את החיבור לאינטרנט.');
    }
    return false;
  } finally {
    busy = false;
    document.body.removeAttribute('aria-busy');
  }
};
const loading = (err) => {
  $('app').hidden = $('login').hidden = true;
  $('ld').hidden = false;
  $('lt').textContent = err || 'טוענים את ההזמנות...';
  $('lr').hidden = !err;
  $('sk').hidden = !!err;
};
const show = (on) => {
  $('ld').hidden = true;
  $('app').hidden = !on;
  $('login').hidden = on;
  if (!on) $('dlg').close();
};
tag = (t, c) => `<span class="tag ${c || ''}">${e(t)}</span>`;
/* ---------- מצב ההזמנה: תשלום, קבצים, אונקי. y הושלם, n ממתין, r דחוף, o עוד לא הגיע הזמן ---------- */
const hasTask = (o, a) => S.tasks.some((t) => t.id === o.id && (!a || t.act === a));
const state = (o) => {
  if (o.pay !== 'paid') return [o.pay === 'reported' ? ['r', 'לאמת'] : ['n', 'ממתין'], ['o', 'עוד לא'], ['o', 'עוד לא']];
  return [
    ['y', 'שולם'],
    o.content === 'נשלח'
      ? ['y', 'נשלחו']
      : o.content === 'ממתין לתמונות'
        ? ['n', 'חסרות תמונות']
        : o.content === 'בעריכה'
          ? ['n', 'בעריכה']
          : ['n', 'לשלוח'],
    o.onki === 'הוחזר'
      ? ['y', 'הוחזר']
      : hasTask(o, 'back')
        ? ['r', 'באיחור']
        : o.onki
          ? ['n', 'אצל הלקוחה']
          : ['o', 'אצל הנציגה'],
  ];
};
const bars = (o) =>
  o.pay === 'cancelled'
    ? `<span class="pg">${tag('בוטלה', 'o')}</span>`
    : `<span class="pg">${state(o)
        .map(([c, w], i) => `<span class="${c}"><i></i><small>${['תשלום', 'קבצים', 'אונקי'][i]}</small> <b>${w}</b></span>`)
        .join('')}</span>`;
/* הצעד הבא: משפט אחד, ופעולה אחת. a היא הפעולה, v הערך שלה */
const next = (o) => {
  const past = o.day < S.today;
  if (o.pay === 'cancelled') return { text: 'ההזמנה בוטלה.' };
  if (o.pay === 'reported') return { text: 'דיווחה על העברה. לאמת בבנק ולאשר.', label: 'לאשר תשלום', a: 'approve' };
  if (o.pay === 'waiting')
    return past ? { text: 'התאריך עבר בלי תשלום.' } : { text: 'ממתינה לתשלום.', label: 'להכין תזכורת', a: 'mail', v: 'pay' };
  if (!o.unit && !o.onki && !past && S.units.some((u) => u.point === o.spot))
    return { text: `אין אונקי פנוי ב${o.spot} לתאריך הזה.`, label: 'להחליף נקודה או תאריך', a: 'edit' };
  if (o.content === 'ממתין לתמונות') return { text: 'חסרות תמונות מהלקוחה.', label: 'לבקש תמונות', a: 'mail', v: 'photos' };
  if (o.content !== 'נשלח')
    return o.personal && !o.file
      ? { text: 'התמונות הגיעו. לערוך ולצרף קובץ מוכן.', label: 'להוסיף קובץ מוכן', a: 'edit' }
      : { text: 'הקבצים עוד לא נשלחו.', label: 'לשלוח את הקבצים', a: 'send' };
  if (o.onki === 'הוחזר') return { text: 'הכול הושלם.' };
  if (past) return { text: 'האירוע עבר, והאונקי עוד לא סומן כהוחזר.', label: 'לסמן שהאונקי חזר', a: 'onki', v: 'הוחזר' };
  return o.onki
    ? { text: 'האונקי אצל הלקוחה. אין מה לעשות עד אחרי האירוע.' }
    : { text: 'מוכנה למסירה.', label: 'לסמן שהאונקי נמסר', a: 'onki', v: 'אצל הלקוחה' };
};
const closed = (o) =>
  o.pay === 'cancelled' || (o.pay === 'paid' && o.onki === 'הוחזר') || (o.pay === 'waiting' && o.day < S.today);
const link = (id) => '#orders/' + encodeURIComponent(id);
const short = (d) => +d.slice(8) + '/' + +d.slice(5, 7) + (d.slice(0, 4) === S.today.slice(0, 4) ? '' : '/' + d.slice(2, 4));
const line = (o, own) =>
  `<a class="ord" href="${link(o.id)}" target="_self" ${o.id === card ? 'aria-current="true"' : ''}><span><b>${short(o.day)}</b><small>${week(o.day)}, ${heb(o.day)}</small></span><span><b>${e(own ? o.program : o.name)}</b>${unseen.has(o.id) ? ' <em>חדש</em>' : ''}<small>${own ? `${e(o.spot)}, ${e(o.sum)} ₪` : `${e(o.program)}, ${e(o.spot)}`}</small></span>${bars(o)}</a>`;
const list = (L) => L.map((o) => line(o)).join('');
const empty = (title, text, x) =>
  `<div class="empty"><h2>${title}</h2><p>${text}</p>${x ? `<div class="acts">${x}</div>` : ''}</div>`;
const gap = (d) => Math.round((new Date(d + 'T12:00') - new Date(S.today + 'T12:00')) / 864e5),
  auto = (w) => /^(אוטומטי|SUMIT|נציגה:|הלקוחה|תשלום מדומה)/.test(w),
  pic = (k, c) => `<span class="im ${c} ${k.replace('2', '')}" aria-hidden="true"></span>`;
const plus = (day, n) => {
  const d = new Date(day + 'T12:00');
  d.setDate(d.getDate() + n);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};
/* מספר ימים מההגדרות. null כשהערך לא התקבל מהשרת */
const num = (k) => {
  const v = (S.settings || []).find((s) => s[0] === k)?.[1];
  return /^\d+$/.test(v) ? +v : null;
};
/* ---------- פניות. מי שהגיעה מהדף ולא אישרה פנייה: בלי כפתור מייל ---------- */
const gone = (l) => !!l.order || l.stage === 'הזמינה' || l.stage === 'לא רלוונטי',
  due = (l) => !gone(l) && !!l.next && l.next <= S.today,
  talked = (l) => l.stage === 'דיברנו' || l.stage === 'מתלבטת',
  mayMail = (l) => !!l.email && (!String(l.source).includes('מהדף') || !!l.consent);
const STAGES = {
  due: ['לחזור אליהן', due, 'אין למי לחזור היום', 'פנייה תופיע כאן ביום שנקבע לחזור אליה.'],
  new: [
    'חדשות',
    (l) => !gone(l) && !due(l) && !talked(l),
    'אין פניות חדשות',
    'בקשות מהדף נכנסות לכאן לבד. שיחת טלפון מוסיפים בכפתור למעלה.',
  ],
  talk: ['בשיחה', (l) => !gone(l) && !due(l) && talked(l), 'אין פניות בשיחה', 'פנייה עוברת לכאן אחרי עדכון שיחה.'],
  won: [
    'הזמינו',
    (l) => !!l.order || l.stage === 'הזמינה',
    'עוד אין פניות שהזמינו',
    'פנייה מתחברת להזמנה לבד, לפי מייל או טלפון.',
  ],
  lost: ['לא רלוונטי', (l) => !l.order && l.stage === 'לא רלוונטי', 'אין פניות שנסגרו', ''],
  all: ['הכול', () => true, 'עוד אין פניות', 'בקשות מהדף נכנסות לכאן לבד.'],
};
let lf = '',
  lq = '',
  llimit = 40;
const leadTag = (l) =>
  due(l)
    ? tag(l.next === S.today ? 'לחזור היום' : 'היה צריך לחזור ב-' + short(l.next), 'h')
    : gone(l)
      ? tag(l.order ? 'הזמינה' : l.stage, l.stage === 'לא רלוונטי' && !l.order ? 'o' : '')
      : tag(l.stage + (l.next ? ', לחזור ב-' + short(l.next) : ''), 'w');
/* שם, ואם אין שם: טלפון או מייל, שמוצגים משמאל לימין */
const nameHtml = (s) => (/^[\d+@\w.-]+$/.test(s) ? `<bdi dir="ltr">${e(s)}</bdi>` : e(s));
/* ---------- לקוחה: כל ההזמנות והפניות עם אותו טלפון או אותו מייל. מגיעים אליה ממזהה של הזמנה או של פנייה ---------- */
const custLink = (id) => '#customer/' + encodeURIComponent(id);
const customer = (id) => {
  const all = [...S.orders, ...S.leads],
    first = all.find((r) => r.id === id);
  if (!first) return null;
  const mine = new Set([first]),
    keys = new Set(),
    keysOf = (r) =>
      [r.id, r.order, r.phone && 'tel:' + digits(r.phone), r.email && 'mail:' + r.email.trim().toLowerCase()].filter(Boolean);
  /* עוברים שוב עד שלא מצטרף אף רישום: טלפון אחד יכול לחבר שני מיילים */
  keysOf(first).forEach((k) => keys.add(k));
  for (let n = 0; n !== mine.size; ) {
    n = mine.size;
    all.forEach((r) => {
      if (mine.has(r) || !keysOf(r).some((k) => keys.has(k))) return;
      mine.add(r);
      keysOf(r).forEach((k) => keys.add(k));
    });
  }
  const newest = (a, b) => b.at - a.at,
    orders = S.orders.filter((o) => mine.has(o)).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : newest(a, b))),
    leads = S.leads.filter((l) => mine.has(l)).sort(newest),
    recs = [...[...orders].sort(newest), ...leads],
    uniq = (L) => [...new Set(L.map((x) => String(x || '').trim()).filter(Boolean))],
    names = uniq(recs.map((r) => r.name)),
    phones = uniq([...recs.map((r) => digits(r.phone)), ...recs.map((r) => digits(r.phone2))]),
    emails = uniq(recs.map((r) => (r.email || '').toLowerCase()));
  return {
    id,
    orders,
    leads,
    names,
    phones,
    emails,
    name: names[0] || phones[0] || emails[0] || 'בלי שם',
    live: orders.filter((o) => o.pay !== 'cancelled').sort((a, b) => a.at - b.at),
    paid: orders.reduce((n, o) => n + (o.pay === 'paid' ? +o.sum || 0 : 0), 0),
    places: uniq(orders.map((o) => [o.street, o.city].filter(Boolean).join(', '))),
    from: uniq(orders.map((o) => o.from)),
  };
};
const NTH = ['ראשונה', 'שנייה', 'שלישית', 'רביעית', 'חמישית', 'שישית', 'שביעית', 'שמינית', 'תשיעית', 'עשירית'];
const custLine = (o) => {
  const L = customer(o.id).live,
    i = L.indexOf(o),
    s = L.length > 1 ? 'לקוחה חוזרת' : 'לקוחה חדשה';
  return i < 0 ? (L.length ? 'יש לה גם הזמנות אחרות' : 'אין לה הזמנה פעילה') : s + ', הזמנה ' + (NTH[i] || 'מספר ' + (i + 1));
};
/* מה קרה: הזמנות, פניות ויומן, מהחדש לישן, בקבוצות לפי יום והזמנה */
const events = (c) => {
  const E = [],
    ids = new Map(c.orders.map((o) => [o.id, o])),
    added = new Set();
  S.log.forEach(([at, , id, text]) => {
    if (ids.has(id)) {
      if (text === 'ההזמנה נוספה ידנית') added.add(id);
      E.push([at, ids.get(id), text.replace(/^אונקי: אצל הלקוחה/, 'האונקי נמסר לה').replace(/^אונקי: הוחזר/, 'האונקי הוחזר')]);
    } else if (!id && c.emails.some((m) => text.toLowerCase().startsWith('נשלח מייל אל ' + m + ':'))) E.push([at, null, text]);
  });
  c.orders.forEach((o) => added.has(o.id) || E.push([o.at, o, 'ההזמנה נרשמה']));
  c.leads.forEach((l) => l.at && E.push([l.at, null, 'פנייה: ' + [l.source, l.program].filter(Boolean).join(', ')]));
  const G = [];
  E.sort((a, b) => b[0] - a[0]).forEach(([at, o, text]) => {
    const day = new Date(at).toLocaleDateString('sv-SE'),
      g = G[G.length - 1];
    if (g && g.day === day && g.o === o) g.L.push(text);
    else G.push({ day, o, L: [text] });
  });
  return G;
};
const eventRow = (g) => {
  const t = g.L.join('\n'),
    c = /בוטלה|נכשלה|עם תקלה/.test(t) ? 'bad' : g.day === S.today ? 'now' : /התשלום אושר|האונקי הוחזר/.test(t) ? 'ok' : '';
  return `<li class="${c}"><time datetime="${g.day}">${g.day === S.today ? 'היום' : +g.day.slice(8) + '/' + +g.day.slice(5, 7) + '/' + g.day.slice(2, 4)}${g.o ? ', ' + e(g.o.program) + ', אירוע ב-' + short(g.o.day) : ''}</time>${g.L.map(e).join('<br>')}</li>`;
};
const leadRow = (l) => {
  const o = l.order && S.orders.find((o) => o.id === l.order),
    who = l.name || l.phone || l.email,
    B = (a, t, c, k) => `<button class="${c}" data-a="${a}" data-${k || 'id'}="${e(l.id)}">${t}</button>`;
  return `<div class="ld"><div><b><a class="cu" href="${custLink(l.id)}" target="_self">${nameHtml(who)}</a></b> ${leadTag(l)}<p>${e(
    [
      l.program,
      l.day && 'אירוע ב-' + il(l.day),
      l.source,
      l.at && 'נכנסה ב-' + new Date(l.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' }),
    ]
      .filter(Boolean)
      .join(' · '),
  )}</p>${l.notes ? `<p class="say">${e(l.notes)}</p>` : ''}</div><div class="ct">${l.phone ? `<a href="tel:${e(l.phone)}" target="_self"><bdi dir="ltr">${e(l.phone)}</bdi></a>` : ''}${l.email && l.email !== who ? `<bdi dir="ltr">${e(l.email)}</bdi>` : ''}${l.email && !mayMail(l) && !gone(l) ? '<small>לא אישרה פנייה במייל</small>' : ''}</div><div class="acts">${
    o
      ? `<a class="btn q lo" href="${link(o.id)}" target="_self">להזמנה</a>`
      : (mayMail(l) && !gone(l) ? B('leadmail', 'מייל', 'q') : '') +
        B('new', 'להזמנה חדשה', 'q', 'lead') +
        B('lead', 'עדכון', due(l) ? '' : 'q')
  }</div></div>`;
};
const leadRows = () => {
  const w = lq.trim().toLowerCase(),
    n = digits(lq),
    hit = (l) =>
      !w ||
      [l.name, l.email, l.program, l.source, l.notes].join(' ').toLowerCase().includes(w) ||
      (n.length > 2 && digits(l.phone || '').includes(n)),
    /* מי שמחכה הכי הרבה זמן ראשונה. בשאר: מהחדשה לישנה */
    L = S.leads.filter(hit).sort((a, b) => (lf === 'due' ? (a.next < b.next ? -1 : 1) : b.at - a.at)),
    A = L.filter(STAGES[lf][1]),
    B = w ? L.filter((l) => !STAGES[lf][1](l)) : [];
  $('ll').innerHTML =
    (A.length
      ? `<div class="sheet">${A.slice(0, llimit).map(leadRow).join('')}</div>`
      : B.length
        ? ''
        : w
          ? empty('לא נמצאו פניות', 'כדאי לבדוק את האיות, או לחפש לפי טלפון.')
          : empty(STAGES[lf][2], STAGES[lf][3])) +
    (A.length > llimit
      ? `<div class="acts"><button class="q" data-a="moreleads">להציג עוד ${Math.min(40, A.length - llimit)} מתוך ${A.length - llimit}</button></div>`
      : '') +
    (B.length ? `<h2>נמצאו גם ברשימות אחרות</h2><div class="sheet">${B.slice(0, 40).map(leadRow).join('')}</div>` : '');
};
/* ---------- לוח האונקים: 14 ימים. אונקי תפוס מכמה ימים לפני האירוע ועד אחריו, לפי ההגדרות ---------- */
let page = 0;
/* ---------- פניות של נציגות. סקריפט ישן לא מחזיר S.asks, ואז האזור לא מוצג ---------- */
const LEVEL = { רגילה: 'o', דחופה: 'w', 'דחופה מאוד': 'h' },
  askTag = (k) => tag(k.level, LEVEL[k.level] || 'o');
const askRow = (k) =>
  `<div class="iss"><div><b>${e(k.fromName)}</b>${askTag(k)}<p>אל ${e(k.toName)}, ${when(k.at)}${k.state === 'פתוחה' ? '' : '. ' + e(k.state) + ' ב-' + when(k.doneAt)}</p><p class="say">${e(k.text)}</p>${k.reply ? `<p class="say"><b>המענה:</b>${e(k.reply)}</p>` : ''}</div>${k.state === 'פתוחה' ? `<button class="${k.to === 'מילכה' ? '' : 'q'}" data-a="answer" data-id="${e(k.id)}">מענה</button>` : ''}</div>`;
const askList = () => {
  if (!S.asks?.length) return '';
  const n = Object.keys(LEVEL),
    L = [...S.asks].sort((a, b) => n.indexOf(b.level) - n.indexOf(a.level) || b.at - a.at),
    open = L.filter((k) => k.state === 'פתוחה'),
    done = L.filter((k) => k.state !== 'פתוחה').sort((a, b) => b.doneAt - a.doneAt);
  return `<h2>פניות מנציגות</h2>${open.length ? `<div class="sheet">${open.map(askRow).join('')}</div>` : '<p>אין פניות פתוחות.</p>'}${done.length ? `<details><summary>פניות שנסגרו (${done.length})</summary><div class="sheet">${done.map(askRow).join('')}</div></details>` : ''}`;
};
const holds = (u) =>
  S.orders
    .filter((o) => o.unit === u.id && o.pay === 'paid' && o.onki !== 'הוחזר')
    .map((o) => {
      const end = plus(o.day, num('after') ?? 0),
        late = hasTask(o, 'back');
      return { o, late, from: plus(o.day, -(num('before') ?? 0)), to: o.day < S.today && end < S.today ? S.today : end };
    })
    .sort((a, b) => (a.from < b.from ? -1 : 1));
const track = (u) => {
  const at = (d) => gap(d) - page * 14,
    ends = [],
    B = holds(u)
      .map((h) => ({ ...h, a: Math.max(0, at(h.from)), b: Math.min(13, at(h.to)) }))
      .filter((h) => h.b >= h.a && h.a < 14)
      .map((h) => {
        let n = ends.findIndex((x) => x < h.a);
        if (n < 0) n = ends.length;
        ends[n] = h.b;
        const w = h.late ? 'באיחור' : h.o.onki ? 'אצל הלקוחה' : 'שמור';
        return `<a class="bk ${h.late ? 'r' : h.o.onki ? 'n' : ''}" style="grid-area:${n + 1}/${h.a + 1}/auto/${h.b + 2}" href="${link(h.o.id)}" target="_self" title="${e(h.o.name)}, אירוע ב-${il(h.o.day)}, ${w}" aria-label="${e(h.o.name)}, אירוע ב-${il(h.o.day)}, ${w}">${e(h.o.name)}</a>`;
      });
  return `<div class="bt" style="grid-template-rows:repeat(${Math.max(1, ends.length)},32px)">${days()
    .map((d, i) => `<i class="${dayClass(d)}" style="grid-column:${i + 1}/${i + 2}"></i>`)
    .join('')}${B.join('')}</div>`;
};
const days = () => Array.from({ length: 14 }, (_, i) => plus(S.today, page * 14 + i)),
  dayClass = (d) => (d === S.today ? 'now' : new Date(d + 'T12:00').getDay() === 6 ? 'sh' : '');
const usbIssues = () => {
  const L = [];
  S.units.forEach((u) => {
    const H = holds(u),
      coming = H.filter((h) => h.o.day >= S.today);
    H.filter((h) => h.late).forEach((h) => {
      const n = coming.find((x) => x.o !== h.o);
      L.push([
        true,
        `אונקי ${e(u.id)} לא חזר ל${e(u.point)}`,
        `אצל <a href="${link(h.o.id)}" target="_self" class="lk">${e(h.o.name)}</a>, האירוע היה ב-${il(h.o.day)}.${n ? ` ההזמנה הבאה שמחכה לו: ${e(n.o.name)}, ${il(n.o.day)}.` : ''}`,
        `<button data-a="onki" data-id="${e(h.o.id)}" data-v="הוחזר">האונקי חזר</button>`,
      ]);
    });
    if (u.state !== 'תקין')
      L.push([
        coming.length > 0,
        `תקלה באונקי ${e(u.id)}, ${e(u.point)}`,
        (u.notes ? e(u.notes) + '. ' : '') +
          (coming.length ? `משובץ ל${e(coming[0].o.name)}, ${il(coming[0].o.day)}.` : 'אין הזמנות שמחכות לו.'),
        `<button class="q" data-a="fixed" data-id="${e(u.id)}">האונקי תוקן</button>`,
      ]);
  });
  S.orders
    .filter((o) => o.pay === 'paid' && !o.unit && !o.onki && o.day >= S.today && S.units.some((u) => u.point === o.spot))
    .forEach((o) =>
      L.push([
        true,
        `אין אונקי פנוי ב${e(o.spot)}`,
        `ל<a href="${link(o.id)}" target="_self" class="lk">${e(o.name)}</a>, אירוע ב-${il(o.day)}.`,
        `<button data-a="edit" data-id="${e(o.id)}">להחליף נקודה או תאריך</button>`,
      ]),
    );
  return L.sort((a, b) => b[0] - a[0]);
};
/* לחיצה על מספר במסך הנתונים: סינון זמני, שמופיע כמו כל סינון ונעלם כשבוחרים אחר */
/* ---------- דשבורד. כל הזמנה פתוחה נמצאת בשלב אחד בלבד: הראשון ברשימה שמתאים לה ---------- */
const STEPS = [
  ['late', 'האירוע עבר, האונקי לא סומן שחזר', (o) => o.pay === 'paid' && o.day < S.today],
  ['wait', 'ממתינות לתשלום או לאימות', (o) => o.pay !== 'paid'],
  ['photos', 'חסרות תמונות מהלקוחה', (o) => o.content === 'ממתין לתמונות'],
  ['files', 'לערוך או לשלוח קבצים', (o) => o.content !== 'נשלח'],
  ['ready', 'מחכות למסירת האונקי', (o) => !o.onki],
  ['out', 'האונקי אצל הלקוחה, לפני האירוע', () => true],
];
const stepOf = (o) => (closed(o) ? '' : STEPS.find((s) => s[2](o))[0]),
  coming = (o, a, b) => o.pay === 'paid' && o.day >= S.today && o.day >= a && o.day <= b;
/* שבועות מראשון עד שבת. השבוע הראשון מתחיל היום */
const weeks = () => {
  const sun = plus(S.today, -new Date(S.today + 'T12:00').getDay());
  return [0, 1, 2, 3, 4].map((i) => [i ? plus(sun, i * 7) : S.today, plus(sun, i * 7 + 6)]);
};
const LEADS = {
  won: ['הזמינו', (l) => !!l.order || l.stage === 'הזמינה'],
  talk: ['בשיחה', (l) => !gone(l) && talked(l)],
  new: ['חדשות, עוד לא דיברנו', (l) => !gone(l) && !talked(l)],
  lost: ['לא רלוונטי', (l) => !l.order && l.stage === 'לא רלוונטי'],
};
const picked = (v) => {
  const d = new Date(S.today + 'T12:00'),
    from = new Date(d.getFullYear(), d.getMonth() - span + 1, 1).getTime(),
    paid = (o) => o.pay === 'paid' && (o.paidAt || o.at) >= from,
    x = v.slice(2),
    last = `, ${span} חודשים`;
  if (v === 'open') return FILTERS.open;
  if (v === 'usb') return ['האונקי אצל הלקוחה', (o) => o.pay === 'paid' && o.onki === 'אצל הלקוחה'];
  if (v.startsWith('t:')) return [STEPS.find((s) => s[0] === x)[1], (o) => stepOf(o) === x];
  if (v.startsWith('w:')) {
    const [a, b] = x.split('_');
    return ['אירועים ' + short(a) + ' עד ' + short(b), (o) => coming(o, a, b)];
  }
  if (v.startsWith('l:')) return [LEADS[x][0] + last, (l) => l.at >= from && LEADS[x][1](l)];
  if (v.startsWith('n:')) return [x + last, (o) => paid(o) && o.spot === x];
  if (v[0] === 'm') {
    const [y, m] = x.split('-').map(Number);
    return [
      'שולמו ב' + new Date(y, m, 1).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }),
      (o) => {
        const d = new Date(o.paidAt || o.at);
        return o.pay === 'paid' && d.getFullYear() === y && d.getMonth() === m;
      },
    ];
  }
  if (v.startsWith('p:')) return [S.programs[x].name + last, (o) => paid(o) && o.key.replace('2', '') === x];
  if (v.startsWith('s:')) return [x + last, (o) => paid(o) && (o.from || 'לא צוין') === x];
  return ['שולמו' + last, paid];
};
let span = 6,
  meas = 's';
/* פירוט הפעולות שנעשו בלי הצוות: המערכת, SUMIT, נציגות ולקוחות. מקובץ לפי ימים, מהחדש לישן */
const autoList = (L) => {
  const days = [];
  [...L]
    .reverse()
    .sort((a, b) => b[0] - a[0])
    .forEach((l) => {
      const d = new Date(l[0]).toLocaleDateString('sv-SE');
      if (days.at(-1)?.d !== d) days.push({ d, L: [] });
      days.at(-1).L.push(l);
    });
  return days
    .map(
      (x) =>
        `<h3>${x.d === S.today ? 'היום' : x.d === plus(S.today, -1) ? 'אתמול' : week(x.d) + ', ' + short(x.d)}</h3><ul class="log">${x.L.map((l) => {
          const o = l[2] && S.orders.find((o) => o.id === l[2]),
            by = l[1] === 'אוטומטי' ? 'המערכת' : l[1];
          return `<li><time>${new Date(l[0]).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</time> ${e(l[3])}<span class="hint">${o ? `<a href="${link(o.id)}" target="_self">${e(o.name)}</a>, ` : ''}${e(by)}</span></li>`;
        }).join('')}</ul>`,
    )
    .join('');
};
const V = {
  today() {
    const soon = S.orders
        .filter((o) => o.pay === 'paid' && o.day >= S.today && gap(o.day) <= 14)
        .sort((a, b) => (a.day < b.day ? -1 : 1)),
      T = S.tasks.length,
      D = S.log.filter((l) => !auto(l[1]) && l[2] && new Date(l[0]).toDateString() === new Date().toDateString()).length,
      out = S.orders.filter((o) => o.pay === 'paid' && o.onki === 'אצל הלקוחה').length,
      wait = S.orders.filter((o) => o.pay === 'waiting' && o.day >= S.today).length,
      wk = S.log.filter((l) => auto(l[1]) && Date.now() - l[0] < 7 * 864e5);
    const row = ([t, i]) => {
      const o = S.orders.find((o) => o.id === t.id),
        s = step(t, o);
      return `<div class="task">${o ? pic(o.key, 'k') : `<div class="ic">${t.act === 'unit' ? 'אונקי' : t.act === 'ask' ? 'נציגה' : 'פנייה'}</div>`}<div>${o ? `<a href="${link(o.id)}" target="_self">${e(t.name)}</a>` : `<b>${e(t.name)}</b>`}<p>${e(t.text)}</p></div><button class="${t.hot ? '' : 'q'}" data-a="task" data-i="${i}">${e(s.label)}</button></div>`;
    };
    const all = S.tasks.map((t, i) => [t, i]),
      group = (n, L, c) => (L.length ? `<h2 class="${c}">${n}</h2><div class="sheet">${L.map(row).join('')}</div>` : '');
    const hot = all.filter(([t]) => t.hot),
      rest = all.filter(([t]) => !t.hot);
    return `<div class="top"><h1>${T > 1 ? T + ' דברים מחכים לך' : T ? 'דבר אחד מחכה לך' : 'הכול מטופל'}</h1><p>${week(S.today)}, ${heb(S.today)}, ${short(S.today)}${D ? '. ' + (D === 1 ? 'פעולה אחת נעשתה היום' : D + ' פעולות נעשו היום') : ''}</p></div>
<div class="day"><div>${T ? group('דחוף', hot, 'hot') + group(hot.length ? 'אחר כך' : 'לטיפול', rest, '') : `<div class="empty"><span class="im hero-pic" aria-hidden="true"></span><h2>אין משימות פתוחות</h2><p>כשמשהו ידרוש טיפול הוא יופיע כאן.</p></div>`}</div>
<div><h2>אירועים קרובים</h2><div class="sheet">${
      soon
        .map(
          (o) =>
            `<a class="ev" href="${link(o.id)}" target="_self"><b>${e(o.name)}</b><span>${gap(o.day) === 0 ? 'היום, מזל טוב!' : gap(o.day) === 1 ? 'מחר' : 'בעוד ' + gap(o.day) + ' ימים'}, ${week(o.day)}, ${heb(o.day)}</span><span>${e(o.spot)}. ${e(next(o).text)}</span></a>`,
        )
        .join('') || '<p class="pad">אין אירועים ששולמו בשבועיים הקרובים.</p>'
    }</div><h2>במספרים</h2><dl class="sum">${[
      ['אונקים אצל לקוחות', out],
      ['ממתינות לתשלום', wait],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
      .join('')}</dl>${wk.length ? `<details class="autos"><summary><span>פעולות שנעשו לבד השבוע</span><b>${wk.length}</b></summary><p class="hint">פעולות של המערכת, SUMIT, הנציגות והלקוחות, מהחדשה לישנה.</p>${autoList(wk)}</details>` : ''}</div></div>`;
  },
  stats() {
    const M = [];
    for (let i = span - 1; i >= 0; i--) {
      const d = new Date(S.today + 'T12:00');
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      M.push({
        y: d.getFullYear(),
        m: d.getMonth(),
        n: 0,
        s: 0,
        name: d.toLocaleDateString('he-IL', { month: span > 3 ? 'short' : 'long' }),
        full: d.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }),
      });
    }
    const from = new Date(M[0].y, M[0].m, 1).getTime(),
      P = S.orders.filter((o) => o.pay === 'paid' && (o.paidAt || o.at) >= from);
    P.forEach((o) => {
      const d = new Date(o.paidAt || o.at),
        x = M.find((x) => x.y === d.getFullYear() && x.m === d.getMonth());
      if (x) {
        x.n++;
        x.s += o.sum;
      }
    });
    const $$ = (n) => n.toLocaleString('he-IL') + ' ₪',
      cash = S.owner && meas === 's',
      val = (x) => (cash ? x.s : x.n),
      fmt = (n) => (cash ? $$(n) : String(n)),
      top = Math.max(1, ...M.map(val)),
      best = M.reduce((a, b) => (val(b) >= val(a) ? b : a)),
      cur = M[span - 1],
      prev = M[span - 2],
      diff = val(cur) - val(prev);
    const rowsOf = (L, f) => {
      const m = Math.max(1, ...L.map((x) => x[1]));
      return L.map(
        ([n, v, h, tip, to]) =>
          `<div class="br"><div class="nm">${h || ''}<span>${e(n)}</span></div><button class="bx" ${v ? `data-a="pick" data-v="${e(to)}"` : 'disabled'} data-tip="${e(tip || f(v))}" data-l="${e(n)}" aria-label="${e(n)}: ${e(tip || f(v))}"><i style="width:${(v / m) * 78}%"></i><b>${f(v)}</b></button></div>`,
      ).join('');
    };
    const pr = ['keter', 'shia', 'zehut']
      .filter((k) => S.programs[k])
      .map((k) => {
        const L = P.filter((o) => o.key.replace('2', '') === k),
          x = L.filter((o) => o.personal).length;
        return [
          S.programs[k].name,
          L.length,
          pic(k, 'k'),
          L.length + ' הזמנות' + (x ? ', מהן ' + x + ' עם תוספת אישית' : ''),
          'p:' + k,
        ];
      })
      .sort((a, b) => b[1] - a[1]);
    const F = {};
    P.forEach((o) => {
      const k = o.from || 'לא צוין';
      F[k] = (F[k] || 0) + 1;
    });
    const src = Object.entries(F)
      .sort((a, b) => (a[0] === 'לא צוין') - (b[0] === 'לא צוין') || b[1] - a[1])
      .slice(0, 6)
      .map(([n, v]) => [n, v, '', v + ' הזמנות', 's:' + n]);
    /* התקופה המקבילה הקודמת: אותו מספר חודשים, עד אותו יום בחודש */
    const now = new Date(S.today + 'T12:00'),
      end = new Date(now.getFullYear(), now.getMonth() - span + 1, 0).getDate(),
      pFrom = new Date(now.getFullYear(), now.getMonth() - span * 2 + 1, 1).getTime(),
      pTo = new Date(now.getFullYear(), now.getMonth() - span, Math.min(now.getDate(), end), 23, 59, 59).getTime(),
      was = (t) => t >= pFrom && t <= pTo,
      Q = S.orders.filter((o) => o.pay === 'paid' && was(o.paidAt || o.at)),
      sum = (L) => L.reduce((a, o) => a + o.sum, 0),
      avg = (L) => Math.round(sum(L) / L.length),
      vs = (L, f) => (L.length ? 'בתקופה הקודמת: ' + f(L) : '');
    const Ld = S.leads.filter((l) => l.at >= from),
      won = Ld.filter(LEADS.won[1]).length,
      au = S.log.filter((l) => l[0] >= from && auto(l[1])).length,
      al = S.log.filter((l) => l[0] >= from && l[2]).length;
    /* המצב עכשיו */
    const open = S.orders.filter((o) => !closed(o)),
      at = (k) => open.filter((o) => stepOf(o) === k),
      wait = at('wait'),
      usb = S.orders.filter(picked('usb')[1]),
      late = usb.filter((o) => o.day < S.today).length,
      hot = S.tasks.filter((t) => t.hot).length,
      fresh = S.leads.filter(STAGES.new[1]).length,
      call = S.leads.filter(due).length,
      asks = S.asks?.filter((k) => k.state === 'פתוחה').length,
      wk = [S.today, plus(S.today, 6)],
      week7 = S.orders.filter((o) => coming(o, ...wk)).length,
      W = weeks().map(([a, b]) => [a, b, S.orders.filter((o) => coming(o, a, b)).length]),
      wTop = Math.max(1, ...W.map((w) => w[2])),
      most = Math.max(1, ...STEPS.map(([k]) => at(k).length));
    const tile = (v, n, x, to, href) => {
      const T = `<b>${v}</b><small>${n}</small>${x ? `<small class="x">${x}</small>` : ''}`;
      return href
        ? `<a class="kp" href="${href}" target="_self">${T}</a>`
        : to
          ? `<button class="kp" data-a="pick" data-v="${e(to)}">${T}</button>`
          : `<div class="kp">${T}</div>`;
    };
    const stray = P.filter((o) => !S.points.some((p) => p.name === o.spot)).length;
    const red = (t) => `<span class="hot">${t}</span>`;
    const pt = S.points
      .map((p) => {
        const U = S.units.filter((u) => u.point === p.name);
        const L = P.filter((o) => o.spot === p.name);
        return [
          p,
          U.length,
          U.filter((u) =>
            S.orders.some(
              (o) =>
                o.unit === u.id && o.pay === 'paid' && o.onki !== 'הוחזר' && (o.onki || (gap(o.day) >= 0 && gap(o.day) <= 14)),
            ),
          ).length,
          L.length,
          sum(L),
          S.orders.filter((o) => o.spot === p.name && coming(o, S.today, W[4][1])).length,
          usb.filter((o) => o.spot === p.name && o.day < S.today).length,
        ];
      })
      .sort((a, b) => b[3] - a[3] || b[5] - a[5]);
    return `<div class="top"><h1>דשבורד</h1><p>לחיצה על מספר פותחת את הרשימה שמאחוריו.</p></div>
<h2>המצב עכשיו</h2><div class="kps now">${[
      tile(S.tasks.length, 'דברים לטיפול', hot ? red(hot === 1 ? 'אחד דחוף' : hot + ' דחופים') : '', '', '#today'),
      tile(open.length, 'הזמנות פתוחות', '', open.length && 'open'),
      tile(S.owner ? $$(sum(wait)) : wait.length, 'ממתין לתשלום', S.owner && wait.length ? (wait.length === 1 ? 'הזמנה אחת' : wait.length + ' הזמנות') : '', wait.length && 't:wait'),
      tile(week7, 'אירועים בשבוע הקרוב', '', week7 && 'w:' + wk.join('_')),
      tile(usb.length, 'אונקים אצל לקוחות', late ? red(late === 1 ? 'אחד אחרי האירוע' : late + ' אחרי האירוע') : '', usb.length && 'usb'),
      tile(fresh, 'פניות חדשות', call ? red('לחזור היום: ' + call) : '', fresh && 'g:new'),
      asks === undefined ? '' : tile(asks, 'פניות פתוחות מנציגות', '', '', '#onki'),
    ].join('')}</div>
<div class="duo"><div class="panel"><h2>איפה עומדות ההזמנות?</h2><p>${open.length ? 'כל ההזמנות הפתוחות, לפי מה שחסר בהן' : 'אין הזמנות פתוחות.'}</p>${
      open.length
        ? ['wait', 'photos', 'files', 'ready', 'out', 'late']
            .map((k) => {
              const n = at(k).length,
                t = STEPS.find((s) => s[0] === k)[1];
              return `<div class="br st"><div class="nm"><span>${t}</span></div><button class="bx${k === 'late' ? ' r' : ''}" ${n ? `data-a="pick" data-v="t:${k}"` : 'disabled'} aria-label="${t}: ${n}"><i style="width:${(n / most) * 78}%"></i><b>${n}</b></button></div>`;
            })
            .join('')
        : ''
    }</div>
<div class="panel"><h2>אירועים בחמשת השבועות הקרובים</h2><p>הזמנות ששולמו, לפי תאריך האירוע. כל עמודה היא שבוע, מיום ראשון</p><div class="cols wks" style="--n:5">${W.map(([a, b, n]) => `<button ${n ? `data-a="pick" data-v="w:${a}_${b}"` : ''} data-l="${short(a)} עד ${short(b)}" data-tip="${n === 1 ? 'אירוע אחד' : n + ' אירועים'}" aria-label="${short(a)} עד ${short(b)}: ${n} אירועים"><span>${n}</span><i style="height:${(n / wTop) * 80}%"></i></button>`).join('')}</div><div class="mon" style="--n:5">${W.map(([a], i) => `<span>${i ? +a.slice(8) + '/' + +a.slice(5, 7) : 'השבוע'}</span>`).join('')}</div></div></div>
<div class="head bh"><h2>לפי תקופה</h2><div class="seg" role="group" aria-label="תקופה">${[3, 6, 12].map((n) => `<button data-a="span" data-v="${n}" aria-pressed="${n === span}">${n} חודשים</button>`).join('')}</div></div>${Q.length ? '<p class="hint">ההשוואה היא לאותו מספר חודשים שלפני כן, עד אותו יום בחודש.</p>' : ''}
<div class="kps">${[
      S.owner && tile($$(sum(P)), 'הכנסות', vs(Q, (L) => $$(sum(L))), P.length && 'paid'),
      tile(P.length, 'הזמנות ששולמו', vs(Q, (L) => L.length), P.length && 'paid'),
      S.owner && P.length && tile($$(avg(P)), 'ממוצע להזמנה', vs(Q, (L) => $$(avg(L)))),
      tile(Ld.length ? Math.round((won / Ld.length) * 100) + '%' : 'אין עדיין', 'מהפניות הפכו להזמנה', Ld.length ? won + ' מתוך ' + Ld.length : '', won && 'l:won'),
      al && tile(Math.round((au / al) * 100) + '%', 'מהפעולות נעשו לבד', au + ' מתוך ' + al),
    ]
      .filter(Boolean)
      .join('')}</div>
<div class="panel"><h2>${cash ? 'הכנסות' : 'הזמנות ששולמו'} לפי חודש</h2><p>${P.length ? `החודש החזק: ${best.full}, ${fmt(val(best))}. החודש עד עכשיו: ${fmt(val(cur))}${prev ? `, לעומת ${fmt(val(prev))} בכל החודש הקודם` : ''}.` : 'עוד אין תשלומים בתקופה הזו.'}</p>${
      S.owner
        ? `<div class="seg" role="group" aria-label="מה להציג">${[
            ['s', 'הכנסות'],
            ['n', 'הזמנות'],
          ]
            .map(([k, l]) => `<button data-a="meas" data-v="${k}" aria-pressed="${k === meas}">${l}</button>`)
            .join('')}</div>`
        : ''
    }
<div class="cols" style="--n:${span}">${M.map((x) => `<button ${x.n ? `data-a="pick" data-v="m:${x.y}-${x.m}"` : ''} data-l="${x.full}" data-tip="${S.owner ? $$(x.s) + ', ' : ''}${x.n} הזמנות" aria-label="${x.full}: ${fmt(val(x))}">${val(x) && (x === best || x === cur || span < 12) ? `<span class="${x === best || x === cur ? '' : 'sm'}">${fmt(val(x))}</span>` : ''}<i style="height:${(val(x) / top) * 84}%"></i></button>`).join('')}</div><div class="mon" style="--n:${span}">${M.map((x) => `<span>${x.name}</span>`).join('')}</div>
<details><summary>הנתונים בטבלה</summary><table><thead><tr><th>חודש</th><th>הזמנות</th>${S.owner ? '<th>הכנסות</th>' : ''}</tr></thead><tbody>${M.map((x) => `<tr><td>${x.full}</td><td>${x.n}</td>${S.owner ? `<td>${$$(x.s)}</td>` : ''}</tr>`).join('')}</tbody></table></details></div>
<div class="duo"><div class="panel"><h2>איזו תכנית הכי אהובה?</h2><p>הזמנות ששולמו בתקופה</p>${rowsOf(pr, String)}</div><div class="panel"><h2>איך מגיעות אלינו?</h2><p>לפי מה שהלקוחות סימנו בהזמנה</p>${src.length ? rowsOf(src, String) : '<p>עוד אין נתונים.</p>'}</div>
<div class="panel"><h2>מה קרה עם הפניות?</h2><p>${Ld.length ? 'פניות שנכנסו בתקופה, לפי המצב שלהן היום' : 'עוד אין פניות בתקופה הזו.'}</p>${Ld.length ? rowsOf(Object.entries(LEADS).map(([k, [n, t]]) => [n, Ld.filter(t).length, '', Ld.filter(t).length + ' פניות', 'l:' + k]), String) : ''}</div></div>
<div class="panel pts"><h2>נקודות האיסוף</h2><p>הזמנות${S.owner ? ' והכנסות' : ''} בתקופה שנבחרה. שאר העמודות מראות את המצב עכשיו.</p><div class="scr" tabindex="0" role="region" aria-label="טבלת נקודות האיסוף"><table><thead><tr><th>נקודה</th><th>הזמנות</th>${S.owner ? '<th>הכנסות</th>' : ''}<th>אירועים קרובים</th><th>אונקים תפוסים</th><th>לא חזרו</th></tr></thead><tbody>${pt.map(([p, a, b, n, m, c, l]) => `<tr><td><b>${e(p.name)}</b><small>${p.rep ? e(p.rep) : 'חסרה נציגה'}</small></td><td>${n ? `<button class="lk" data-a="pick" data-v="n:${e(p.name)}" aria-label="${e(p.name)}: ${n} הזמנות">${n}</button>` : '0'}</td>${S.owner ? `<td>${$$(m)}</td>` : ''}<td>${c}</td><td>${a ? b + ' מתוך ' + a : 'לא הוגדרו'}</td><td>${l ? red(l) : '0'}</td></tr>`).join('')}</tbody></table></div>${stray ? `<p class="hint">עוד ${stray} הזמנות בתקופה רשומות בנקודה שכבר לא ברשימה.</p>` : ''}</div>`;
  },
  orders() {
    const chips = Object.entries(FILTERS)
      .map(
        ([k, [n, test]]) =>
          `<button data-a="flt" data-v="${k}" aria-pressed="${k === f}">${e(n)} <small>${S.orders.filter(test).length}</small></button>`,
      )
      .join('');
    return `<div class="split ${card ? 'on' : ''}"><section class="pick"><div class="head"><${card ? 'h2' : 'h1'} class="t">הזמנות</${card ? 'h2' : 'h1'}><button data-a="new">הזמנה חדשה</button></div><div class="bar"><input id="find" type="search" aria-label="חיפוש" placeholder="שם, טלפון, מייל, עיר או תכנית" value="${e(q)}"></div><div class="seg" role="group" aria-label="סינון">${chips}</div><div id="ls"></div></section>${card ? `<section class="one" aria-label="כרטיס הזמנה">${V.card()}</section>` : ''}</div>`;
  },
  card() {
    const o = S.orders.find((o) => o.id === card),
      close = `<button class="q" data-a="back">${side.matches ? 'סגירה' : 'חזרה'}</button>`;
    if (!o) return `<div class="head"><h1>ההזמנה לא נמצאה</h1>${close}</div><p>ייתכן שהקישור ישן או שלא הועתק במלואו.</p>`;
    const p = S.points.find((p) => p.name === o.spot) || {},
      paid = o.pay === 'paid',
      n = next(o),
      B = (a, t, v, c) =>
        a === n.a && (v || '') === (n.v || '')
          ? ''
          : `<button class="${c || 'q'}" data-a="${a}" data-id="${o.id}" ${v === undefined ? '' : `data-v="${e(v)}"`}>${t}</button>`;
    const folder = o.folder
      ? `<a class="btn q" href="https:&#47;&#47;drive.google.com/drive/folders/${e(o.folder)}">לתמונות</a>`
      : '';
    const T = (name, L, i, b) =>
      `<div class="trk"><h3>${name}</h3><ol>${L.map((s, j) => `<li class="${j === i ? 'on' : j < i ? 'was' : ''}" ${j === i ? 'aria-current="step"' : ''}>${s}</li>`).join('')}</ol>${b ? `<div class="acts">${b}</div>` : ''}</div>`;
    const C = o.personal ? ['ממתין לתמונות', 'בעריכה', 'נשלח'] : ['לשלוח ידנית', 'נשלח'];
    const files = !paid
      ? ''
      : (o.content === 'ממתין לתמונות' ? B('content', 'התמונות הגיעו בדרך אחרת') : '') +
        folder +
        (o.personal && !o.file
          ? o.content === 'נשלח'
            ? ''
            : B('edit', 'הוספת קובץ מוכן')
          : B('send', o.content === 'נשלח' ? 'שליחה חוזרת' : 'שליחת הקבצים'));
    const usb = !paid
      ? ''
      : (o.onki === '' ? B('onki', 'נמסר', 'אצל הלקוחה') : '') +
        (o.onki === 'אצל הלקוחה' || (o.onki === '' && o.day < S.today) ? B('onki', 'חזר', 'הוחזר') : '') +
        (o.onki === 'אצל הלקוחה' && o.day < S.today ? B('mail', 'תזכורת במייל', 'back') : '') +
        (o.onki ? B('onki', 'ביטול הסימון', '') : p.email ? B('rep', 'מייל לנציגה') : '');
    return `<div class="head"><h1>${e(o.name)}</h1>${close}</div><p class="sub">${e(o.program)}, ${o.sum} ₪<br>${week(o.day)}, ${il(o.day)} (${heb(o.day)})<br>איסוף: ${e(o.spot)}${o.unit ? ', אונקי ' + e(o.unit) : ''}</p>${o.notes ? `<p class="note">${e(o.notes)}</p>` : ''}
<div class="tocust"><span>${custLine(o)}</span><a class="btn q" href="${custLink(o.id)}" target="_self">לכרטיס הלקוחה</a></div>
<div class="next"><h2>הצעד הבא</h2><p>${e(n.text)}${o.pay === 'cancelled' && o.reason ? ' הסיבה: ' + e(o.reason) : ''}</p>${n.a ? `<button data-a="${n.a}" data-id="${o.id}" ${n.v ? `data-v="${e(n.v)}"` : ''}>${e(n.label)}</button>` : ''}</div>
<div class="acts"><a class="btn q" href="tel:${e(o.phone)}" target="_self"><bdi dir="ltr">${e(o.phone)}</bdi></a>${`<button class="q" data-a="mail" data-id="${o.id}">מייל</button><button class="q" data-a="edit" data-id="${o.id}">עריכה</button>`}</div>
${o.pay === 'cancelled' ? '' : T('תשלום', ['ממתין', 'לאימות', 'שולם'], ['waiting', 'reported', 'paid'].indexOf(o.pay), paid ? '' : B('approve', 'התשלום התקבל')) + T('קבצים', C, paid ? C.indexOf(o.content) : -1, files) + T('אונקי', ['אצל הנציגה', 'אצל הלקוחה', 'הוחזר'], paid ? ['', 'אצל הלקוחה', 'הוחזר'].indexOf(o.onki) : -1, usb)}
<h2>פרטים</h2><p>${o.street || o.city ? e([o.street, o.city].filter(Boolean).join(', ')) + '<br>' : ''}${o.email ? `<bdi dir="ltr">${e(o.email)}</bdi>` : 'אין מייל בהזמנה'}${o.phone2 ? '<br><bdi dir="ltr">' + e(o.phone2) + '</bdi>' : ''}${o.from ? '<br>הגיעה דרך: ' + e(o.from) : ''}<br>נציגה: ${e(p.rep || 'לא הוגדרה')}${p.phone ? ', <bdi dir="ltr">' + e(p.phone) + '</bdi>' : ''}</p>
<h2>מה קרה</h2><ul class="log"><li><time>${when(o.at)}</time> ההזמנה נרשמה</li>${S.log
      .filter((l) => l[2] === o.id)
      .map((l) => `<li><time>${when(l[0])}</time> ${e(l[3])} <span class="hint">(${e(l[1])})</span></li>`)
      .join('')}</ul>
<details><summary>עוד פעולות</summary><div class="acts"><a class="btn q" href="${e(wa(o.phone, 'שלום ' + o.name + ', זו ההזמנה לבת המצווה ב-' + il(o.day) + '. '))}">וואטסאפ</a>${o.pay !== 'cancelled' ? `<button class="x" data-a="cancel" data-id="${o.id}">ביטול ההזמנה</button>` : ''}</div></details>`;
  },
  customer() {
    const c = customer(cust),
      close = '<button class="q" data-a="home">חזרה</button>';
    if (!c)
      return `<div class="head"><h1>הלקוחה לא נמצאה</h1>${close}</div><p>ייתכן שהקישור ישן או שלא הועתק במלואו.</p>`;
    const n = c.live.length,
      tel = c.phones[0],
      /* המייל וההזמנה הבאה: לפי האירוע הקרוב, ואם אין, לפי ההזמנה האחרונה */
      main = [...c.orders].reverse().find((o) => !closed(o)) || c.orders[0],
      open = c.leads.find((l) => !gone(l)),
      ask = !main && c.leads.find(mayMail),
      G = events(c),
      sum = [
        n > 1 ? 'לקוחה חוזרת, ' + n + ' הזמנות' : n ? 'הזמנה אחת' : c.orders.length ? 'אין הזמנה פעילה' : 'עוד לא הזמינה',
        c.paid && 'שילמה ' + c.paid.toLocaleString('he-IL') + ' ₪',
      ]
        .filter(Boolean)
        .join(', '),
      ltr = (s) => `<bdi dir="ltr">${e(s)}</bdi>`,
      facts = [
        ...c.emails.map(ltr),
        ...c.places.map(e),
        c.phones.length > 1 && 'טלפון נוסף: ' + c.phones.slice(1).map(ltr).join(', '),
        c.names.length > 1 && 'רשומה גם בשם: ' + e(c.names.slice(1).join(', ')),
        c.from.length && 'הגיעה דרך: ' + e(c.from.join(', ')),
        ...c.orders.filter((o) => o.notes).map((o) => 'הערה מההזמנה ל-' + short(o.day) + ': ' + e(o.notes)),
      ].filter(Boolean);
    return `<div class="head"><h1>${nameHtml(c.name)}</h1>${close}</div><p class="csum">${sum}</p>
<div class="acts">${tel ? `<a class="btn q" href="tel:${e(tel)}" target="_self">${ltr(tel)}</a><a class="btn q" href="${e(wa(tel, 'שלום' + (c.names[0] ? ' ' + c.names[0] : '') + ', '))}">וואטסאפ</a>` : ''}${main ? `<button class="q" data-a="mail" data-id="${e(main.id)}">מייל</button>` : ask ? `<button class="q" data-a="leadmail" data-id="${e(ask.id)}">מייל</button>` : ''}<button class="${c.leads.some(due) ? 'q' : ''}" data-a="new" ${main ? `data-id="${e(c.id)}"` : `data-lead="${e((open || c.leads[0]).id)}"`}>הזמנה חדשה</button></div>
<div class="cust"><div>${c.orders.length ? `<h2>הזמנות</h2><div class="sheet os">${c.orders.map((o) => line(o, true)).join('')}</div>` : ''}${
      c.leads.length
        ? `<h2>פניות</h2><div class="sheet">${c.leads
            .map(
              (l) =>
                `<div class="iss"><div><b>${e(l.program || 'פנייה')}</b> ${leadTag(l)}<p>${e([l.source, l.day && 'אירוע ב-' + il(l.day), l.at && new Date(l.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' })].filter(Boolean).join(' · '))}</p>${l.notes ? `<p class="say">${e(l.notes)}</p>` : ''}</div>${l.order ? '' : `<button class="${due(l) ? '' : 'q'}" data-a="lead" data-id="${e(l.id)}">עדכון</button>`}</div>`,
            )
            .join('')}</div>`
        : ''
    }${facts.length ? `<h2>פרטים</h2><div class="panel facts">${facts.map((s) => `<p>${s}</p>`).join('')}</div>` : ''}</div>
<div><h2>מה קרה</h2><div class="panel"><ul class="tl">${G.slice(0, 15).map(eventRow).join('')}</ul>${G.length > 15 ? `<details><summary>להציג את כל ההיסטוריה</summary><ul class="tl">${G.slice(15).map(eventRow).join('')}</ul></details>` : ''}${S.log.length >= 1500 ? '<p class="hint">פעולות ישנות מאוד לא מוצגות כאן.</p>' : ''}</div></div></div>`;
  },
  leads() {
    if (!lf) lf = S.leads.some(due) ? 'due' : 'new';
    const chips = Object.entries(STAGES)
      .map(
        ([k, [n, test]]) =>
          `<button data-a="lflt" data-v="${k}" aria-pressed="${k === lf}">${n} <small>${S.leads.filter(test).length}</small></button>`,
      )
      .join('');
    return `<div class="head"><h1>פניות</h1><button data-a="lead">פנייה חדשה</button></div><div class="bar"><input id="lfind" type="search" aria-label="חיפוש בפניות" placeholder="שם, טלפון, מייל או הערה" value="${e(lq)}"></div><div class="seg" role="group" aria-label="סינון">${chips}</div><div id="ll"></div>`;
  },
  onki() {
    const D = days(),
      I = usbIssues(),
      P = [...S.points.map((p) => p.name), ...S.units.map((u) => u.point)].filter(
        (p, i, a) => a.indexOf(p) === i && S.units.some((u) => u.point === p),
      ),
      all = progs().filter(([k]) => !k.endsWith('2')),
      has = (u) => {
        const K = u.programs.split(',').filter(Boolean);
        return all.length > 1 && all.every(([k]) => K.includes(k))
          ? 'כל התכניות'
          : K.map((k) => S.programs[k]?.name || k).join(', ');
      };
    return `<div class="head"><h1>אונקים</h1><button data-a="unit">הוספת אונקים</button></div>${
      I.length
        ? `<h2 class="${I[0][0] ? 'hot' : ''}">לטיפול</h2><div class="sheet">${I.map(([, t, s, b]) => `<div class="iss"><div><b>${t}</b><p>${s}</p></div>${b}</div>`).join('')}</div>`
        : ''
    }${askList()}${
      S.units.length
        ? `<div class="head bh"><h2>${short(D[0])} עד ${short(D[13])}</h2><div class="acts"><button class="q" data-a="page" data-v="-1" ${page ? '' : 'disabled'}>לשבועיים הקודמים</button><button class="q" data-a="page" data-v="1" ${page > 11 ? 'disabled' : ''}>לשבועיים הבאים</button></div></div><div class="board" role="group" aria-label="לוח אונקים"><div class="bu bd"><span></span><div class="bt">${D.map((d) => `<span class="${dayClass(d)}">${'אבגדהוש'[new Date(d + 'T12:00').getDay()]}׳<b>${short(d)}</b><small>${heb(d).split(' ')[0]}</small></span>`).join('')}</div></div>${P.map(
            (p) =>
              `<h3>${e(p)}</h3>` +
              S.units
                .filter((u) => u.point === p)
                .map(
                  (u) =>
                    `<div class="bu"><button class="un" data-a="unit" data-id="${e(u.id)}" aria-label="עריכת אונקי ${e(u.id)}"><b>${e(u.id)}</b>${u.state === 'תקין' ? '' : tag(u.state, 'h')}<small>${e(has(u))}</small></button>${track(u)}</div>`,
                )
                .join(''),
          ).join(
            '',
          )}</div><p class="key"><span class="s"></span>שמור להזמנה <span class="n"></span>אצל הלקוחה <span class="r"></span>באיחור. ${
            num('before') === null || num('after') === null
              ? 'מוצג יום האירוע בלבד.'
              : `אונקי שמור ${num('before')} ימים לפני האירוע ו-${num('after')} אחריו.`
          }</p>`
        : empty(
            'עוד לא הוגדרו אונקים',
            'אחרי שמוסיפים אונקים לנקודה, המערכת משבצת אותם לבד, והדף לא מקבל הזמנה כשאין אונקי פנוי.',
          )
    }<div class="head bh"><h2>נקודות ונציגות</h2><button class="q" data-a="point">נקודה חדשה</button></div><div class="sheet">${S.points
      .map((p) => {
        const n = S.units.filter((u) => u.point === p.name).length;
        return `<div class="ld"><div><b>${e(p.name)}</b> ${p.active === 'לא' ? tag('לא מקבלת הזמנות', 'o') : ''}<p>${n === 1 ? 'אונקי אחד' : n ? n + ' אונקים' : 'בלי אונקים מוגדרים, ולכן פתוחה לכל תאריך'}</p></div><div class="ct">${p.rep ? `<span>${e(p.rep)}</span>${p.phone ? `<a href="tel:${e(p.phone)}" target="_self"><bdi dir="ltr">${e(p.phone)}</bdi></a>` : ''}${p.email ? '' : tag('חסר מייל לעדכונים', 'w')}` : tag('חסרה נציגה', 'w')}</div><div class="acts">${
          p.rep && p.link ? `<a class="btn q" href="${e(p.link)}" rel="noopener noreferrer">לדף שלה</a>` : ''
        }${
          p.rep && p.link
            ? p.email
              ? `<button class="q" data-a="repmail" data-id="${e(p.id)}">שליחת קישור</button>`
              : `<button class="q" data-a="copy" data-v="${e(p.link)}">העתקת קישור</button>`
            : ''
        }${p.rep && 'ver' in p ? `<button class="q" data-a="relink" data-id="${e(p.id)}">החלפת קישור</button>` : ''}<button class="q" data-a="point" data-id="${e(p.id)}">עריכה</button></div></div>`;
      })
      .join('')}</div>`;
  },
  settings() {
    const has = (k) => S.settings.some((s) => s[0] === k),
      val = (k) => sd[k] ?? S.settings.find((s) => s[0] === k)[1],
      known = /^(users|mails|(trailer|summary)(_netfree)?|before|after|photoDays|remind|digest|price_.*)$/,
      yes = (v) => /^(כן|לא)$/.test(v),
      field = ([k, v, h]) =>
        yes(v)
          ? `<label class="chk"><input type="checkbox" id="s-${k}" name="${k}" ${val(k) === 'כן' ? 'checked' : ''}> ${e(h)}</label>`
          : /^(before|after|photoDays)$/.test(k)
            ? `<label class="st"><span>${e(h)}</span><input id="s-${k}" name="${k}" inputmode="numeric" value="${e(val(k))}"></label>`
            : `<label>${e(h)}<input id="s-${k}" name="${k}" value="${e(val(k))}"></label>`,
      group = (n, L, p) =>
        L.length ? `<div class="panel"><h2>${n}</h2>${p ? `<p>${p}</p>` : ''}${L.map(field).join('')}</div>` : '',
      at = (...K) => S.settings.filter((s) => K.includes(s[0])),
      YES = ['כן', 'מוצג'],
      NO = ['לא', 'מוסתר'],
      pick = (k, n, O) =>
        `<label>${n}<select id="s-${k}" name="${k}">${O.map(([v, l]) => `<option value="${v}" ${val(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`,
      pair = (k, n, p) =>
        `<fieldset class="show"><legend>${n}</legend><p>${p}</p>${pick(k, 'לכל הגולשות', [YES, NO])}${pick(k + '_netfree', 'לגולשות בנטפרי', [['כמו כולן', 'כמו כולן'], YES, NO])}</fieldset>`,
      can = progs().some(([k]) => has('price_' + k)),
      U = users();
    return `<h1>הגדרות</h1><div class="sets"><form id="sf">${group('זמנים', at('before', 'after', 'photoDays'))}${group('אוטומציה', at('remind', 'digest'))}<div class="panel"><h2>מחירים</h2><p>${
      can
        ? 'מחיר חדש יופיע גם בדף הציבורי. הזמנות קיימות נשארות במחיר שלהן.'
        : 'לצפייה בלבד. אלה המחירים שהמערכת מציעה בהזמנה חדשה.'
    }</p>${progs()
      .map(([k, n]) =>
        has('price_' + k)
          ? `<label class="st"><span>${e(n)}, ₪</span><input id="s-price_${k}" name="price_${k}" inputmode="numeric" value="${e(val('price_' + k))}"></label>`
          : `<div class="st"><span>${e(n)}</span><b>${e(S.programs[k].price)} ₪</b></div>`,
      )
      .join('')}</div>${
      has('trailer') && has('trailer_netfree')
        ? `<div class="panel"><h2>מה מוצג בדף הנחיתה</h2>${pair('trailer', 'טריילר', 'כשהוא מוסתר, יורדים מהדף כפתורי הצפייה, הבקשה לטריילר במייל והאזכורים בטקסט.')}${
            has('summary') && has('summary_netfree')
              ? pair('summary', 'תקציר מורחב למייל', 'כשהוא מוסתר, יורדים מהדף כפתורי הבקשה לתקציר והאזכורים בטקסט.')
              : ''
          }<p class="hint">הדף מזהה לבד מי גולשת דרך נטפרי. <span id="nf" role="status"></span></p><button type="button" class="q" data-a="netfree">האם המחשב הזה מזוהה כנטפרי?</button></div>`
        : ''
    }${group(
      'הגדרות נוספות',
      S.settings.filter((s) => !known.test(s[0])),
    )}<div id="sv" class="save" role="status" ${Object.keys(sd).length ? '' : 'hidden'}><span>יש שינויים שלא נשמרו</span><button>שמירה</button><button type="button" class="q" data-a="unset">ביטול השינויים</button></div></form><div>${
      has('users')
        ? `<div class="panel"><h2>מי נכנסת למערכת</h2><p>מי שברשימה רואה את כל ההזמנות. לא מוסיפים כאן נציגות: להן יש קישור אישי במסך האונקים.</p><ul class="us">${
            U.map(
              (u) =>
                `<li><bdi dir="ltr">${e(u)}</bdi><button class="q" data-a="deluser" data-v="${e(u)}" aria-label="הסרת ${e(u)}">הסרה</button></li>`,
            ).join('') || '<li>עוד אין מורשות ברשימה.</li>'
          }</ul><button class="q" data-a="adduser">הוספת מורשית</button></div>`
        : ''
    }${
      has('mails')
        ? `<div class="panel"><h2>נוסחי המיילים</h2><p>הנוסחים שמופיעים בכפתור "מייל". אפשר לשנות כל מייל גם לפני השליחה. המיילים שהמערכת שולחת לבד לא משתנים מכאן.</p><ul class="us">${Object.entries(
            TEXTS,
          )
            .flatMap(([g, T]) =>
              Object.entries(T)
                .filter(([k]) => k !== 'free')
                .map(([k, m]) => [g + '.' + k, m.name]),
            )
            .map(
              ([k, n]) =>
                `<li><span>${e(n)}${saved()[k] ? ' <small class="hint">נערך</small>' : ''}</span><button class="q" data-a="text" data-v="${k}" aria-label="עריכת ${e(n)}">עריכה</button></li>`,
            )
            .join('')}</ul></div>`
        : ''
    }<div class="panel"><h2>תשלומים</h2><p>${S.sumit ? 'SUMIT מחובר: תשלומי אשראי מאומתים לבד.' : 'SUMIT עוד לא מחובר: מאשרים תשלומים ידנית.'}</p></div></div></div>`;
  },
};
const digits = (s) =>
  String(s ?? '')
    .replace(/\D/g, '')
    .replace(/^(00)?972/, '0');
const found = (o) => {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  if (/^[\d\s+()-]+$/.test(s) && digits(s).length > 2) return [o.phone, o.phone2].some((p) => digits(p).includes(digits(s)));
  const [y, m, d] = o.day.split('-'),
    hay = [o.name, o.phone, o.phone2, o.email, o.city, o.spot, o.program, il(o.day), +d + '/' + +m + '/' + y]
      .join(' ')
      .toLowerCase();
  return s.split(/\s+/).every((w) => hay.includes(w));
};
const FILTERS = {
  open: ['פתוחות', (o) => !closed(o)],
  todo: ['דורש טיפול', (o) => hasTask(o)],
  waiting: ['לא שולם', (o) => o.pay === 'reported' || (o.pay === 'waiting' && o.day >= S.today)],
  paid: ['שולמו', (o) => o.pay === 'paid'],
  cancelled: ['בוטלו', (o) => o.pay === 'cancelled'],
  all: ['הכול', () => true],
};
/* הרשימה מוצגת בקבוצות של 40. פתוחות מהקרוב לרחוק, והשאר מהחדש לישן */
let limit = 40;
const rows = () => {
  const inF = FILTERS[f][1],
    dir = /open|todo|waiting/.test(f) ? 1 : -1,
    L = S.orders.filter(found).sort((a, b) => (a.day < b.day ? -dir : a.day > b.day ? dir : 0)),
    A = L.filter(inF),
    B = q.trim() ? L.filter((o) => !inF(o)) : [];
  $('ls').innerHTML =
    (A.length
      ? list(A.slice(0, limit))
      : B.length
        ? ''
        : empty('לא נמצאו הזמנות', q.trim() ? 'כדאי לבדוק את האיות, או לחפש לפי טלפון.' : 'אין הזמנות בסינון הזה.')) +
    (A.length > limit
      ? `<div class="acts pad"><button class="q" data-a="morerows">להציג עוד ${Math.min(40, A.length - limit)} מתוך ${A.length - limit}</button></div>`
      : '') +
    (B.length ? `<h2>נמצאו גם מחוץ לסינון</h2>${list(B.slice(0, 40))}` : '');
};
const side = matchMedia('(min-width: 1200px)');
side.addEventListener('change', () => S && card && !$('dlg').open && draw());
/* ---------- כתובות: #today, #orders, #orders/<מזהה>, #customer/<מזהה של הזמנה או פנייה>, #leads, #onki, #stats, #settings ---------- */
const TABS = { today: 'היום', orders: 'הזמנות', leads: 'פניות', onki: 'אונקים', stats: 'דשבורד', settings: 'הגדרות' };
const ICON = {
  today: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  orders: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',
  leads: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  onki: '<path d="M7 9h10v12H7zM9 3h6v6H9zM11 6h.01M13 6h.01"/>',
  stats: '<path d="M4 20h16M7 20v-7M12 20V6M17 20v-10"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  fresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v4h-4"/>',
  out: '<path d="M14 4H5v16h9M10 12h10M17 9l3 3-3 3"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const parse = () => {
  const [t, id = ''] = location.hash.slice(1).split('/');
  tab = Object.hasOwn(TABS, t) || (t === 'customer' && id) ? t : 'today';
  card = cust = '';
  try {
    if (tab === 'orders') card = decodeURIComponent(id);
    if (tab === 'customer') cust = decodeURIComponent(id);
  } catch (x) {}
};
/* forward: מעבר בלחיצה מתחיל מראש הדף. "אחורה" בדפדפן חוזר לאותו מקום */
let forward = false,
  here = '',
  depth = 0;
const scrolls = {};
const go = (h) => {
  forward = true;
  location.hash = h;
};
addEventListener('hashchange', () => {
  scrolls[here] = scrollY;
  here = location.hash;
  const f = forward,
    beside = side.matches && tab === 'orders',
    old = card;
  forward = false;
  parse();
  if (!S) return;
  depth = f ? depth + 1 : Math.max(0, depth - 1);
  if ($('dlg').open) {
    const dirty = form?.was && Object.keys(changed()).length;
    $('dlg').close();
    if (dirty) say('הפרטים נשמרו כטיוטה');
  }
  draw();
  if (!beside || tab !== 'orders') scrollTo(0, f ? 0 : scrolls[here] || 0);
  ((old && tab === 'orders' && !card && $('m').querySelector(`a[href="${CSS.escape(link(old))}"]`)) || $('m').querySelector('h1')).focus({
    preventScroll: true,
  });
});
history.scrollRestoration = 'manual';
const mark = (el) =>
  el.id
    ? '#' + CSS.escape(el.id)
    : el.dataset.a
      ? ['a', 'id', 'i', 'v', 'lead']
          .filter((k) => k in el.dataset)
          .map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`)
          .join('')
      : el.hash
        ? `.${el.classList[0] || 'none'}[href="${CSS.escape(el.getAttribute('href'))}"]`
        : '';
const whoText = () => (fails > 1 ? 'אין חיבור, ייתכן שהנתונים לא עדכניים' : S.who);
const draw = () => {
  if (card) unseen.delete(card);
  if (tab === 'settings' && !S.owner) {
    tab = 'today';
    history.replaceState(null, '', '#today');
    here = '#today';
  }
  const el = document.activeElement,
    was = $('app').contains(el) ? mark(el) || 'h1' : '';
  const item = (k) =>
    `<a href="#${k}" target="_self" data-tab="${k}" ${k === (!cust ? tab : customer(cust)?.orders.length === 0 ? 'leads' : 'orders') ? 'aria-current="page"' : ''}>${icon(k)}<span>${TABS[k]}</span>${k === 'today' && S.tasks.length ? `<span class="n" aria-label="${S.tasks.length} משימות">${S.tasks.length}</span>` : ''}</a>`;
  $('nav').innerHTML =
    ['today', 'stats', 'orders', 'leads', 'onki'].map(item).join('') +
    `<button type="button" id="mo" data-a="more" aria-expanded="false" aria-controls="sub" class="${tab === 'settings' ? 'in' : ''}">${icon('more')}<span>עוד</span></button><div id="sub">${S.owner ? item('settings') : ''}<div class="foot"><span id="who">${e(whoText())}</span><button type="button" data-a="fresh">${icon('fresh')}<span>רענון</span></button><button type="button" id="out" data-a="out">${icon('out')}<span>יציאה</span></button></div></div>`;
  $('m').innerHTML =
    (isDemo
      ? '<p class="strip">הדגמה: הנתונים בדויים, ושום דבר לא נשלח.</p>'
      : S.test
        ? '<p class="strip"><b>מצב ניסיון.</b> התשלום מדומה. המיילים נשלחים באמת, ומסומנים [ניסיון].</p>'
        : '') + V[tab]();
  if ($('ls')) rows();
  if ($('ll')) leadRows();
  const h = $('m').querySelector('h1');
  document.body.classList.toggle('wide-page', tab === 'orders' || tab === 'onki');
  h.tabIndex = -1;
  document.title = (card || cust ? h.textContent : TABS[tab]) + ' | ניהול הזמנות';
  /* הציור מחדש מוחק את הסימון של המקלדת, ולכן מחזירים אותו לאותו כפתור או לכותרת */
  if (was && document.activeElement === document.body) ($('app').querySelector(was) || h).focus({ preventScroll: true });
};
const F = (k, l, v, t, x) =>
    `<label>${l}<input id="f-${k}" name="${k}" type="${t || 'text'}" value="${e(v)}" ${/tel|email|url/.test(t) ? 'dir="ltr"' : ''} ${x || ''}></label>`,
  Sel = (k, l, L, v) =>
    `<label>${l}<select id="f-${k}" name="${k}">${L.map(([a, b]) => `<option value="${e(a)}"${a === v ? ' selected' : ''}>${e(b)}</option>`).join('')}</select></label>`,
  Area = (k, l, v) => `<label class="w">${l}<textarea id="f-${k}" name="${k}" rows="3">${e(v)}</textarea></label>`;
/* טיוטות: נשמרים רק שדות שהשתנו, בלשונית הזו בלבד, ונמחקים בשמירה וביציאה */
const vals = () => {
  const d = {};
  $('df')
    .querySelectorAll('input[id],select[id],textarea[id]')
    .forEach((i) => (d[i.id] = i.type === 'checkbox' ? i.checked : i.value));
  return d;
};
const changed = () => {
  const v = vals(),
    d = {};
  for (const k in v) if (v[k] !== form.was[k]) d[k] = v[k];
  return d;
};
const drafts = (x) => {
  try {
    if (x) sessionStorage.setItem('drafts', JSON.stringify(x));
    return JSON.parse(sessionStorage.getItem('drafts') || '{}');
  } catch (e) {
    return {};
  }
};
const keep = () => {
    const D = drafts(),
      d = changed();
    if (Object.keys(d).length) D[form.key] = d;
    else delete D[form.key];
    drafts(D);
  },
  drop = (k) => {
    const D = drafts();
    delete D[k];
    drafts(D);
  };
const restore = () => {
  form.was = vals();
  const D = drafts()[form.key];
  if (!D) return;
  for (const k in D) {
    const i = $(k);
    if (i) i.type === 'checkbox' ? (i.checked = D[k]) : (i.value = D[k]);
  }
  $('dn').hidden = false;
};
const leave = () => {
  if (form?.was && Object.keys(changed()).length) {
    $('cl').hidden = false;
    $('cl').querySelector('button').focus();
    $('cl').scrollIntoView({ block: 'nearest' });
  } else $('dlg').close();
};
const bad = (i, m) => {
  let s = $('e-' + i.id);
  if (!s) {
    s = document.createElement('span');
    s.className = 'fe';
    s.id = 'e-' + i.id;
    i.after(s);
  }
  s.textContent = m;
  s.hidden = !m;
  i.setAttribute('aria-invalid', !!m);
  i.setAttribute('aria-describedby', s.id);
};
const okPhone = (v) => /^0\d{8,9}$/.test(digits(v)),
  okMail = (v) => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(v.trim());
const check = (t, a) => {
  const E = [],
    g = (k) => t.querySelector(`[name="${k}"]`),
    no = (i, m) => i && E.push([i, m]),
    was = (i) => form?.was?.[i.id],
    same = (i) => i.value === was(i);
  t.querySelectorAll('.fe').forEach((s) => bad(s.previousElementSibling, ''));
  if (a === 'order') {
    if (!g('name').value.trim()) no(g('name'), 'חסר שם');
    if (!okPhone(g('phone').value)) no(g('phone'), 'צריך מספר טלפון ישראלי מלא');
    if (!g('day').value) no(g('day'), 'חסר תאריך האירוע');
    if (!g('spot').value) no(g('spot'), 'צריך לבחור נקודת איסוף');
    if (!g('key').value) no(g('key'), 'צריך לבחור תכנית');
    if (g('sum').value === '' || !(+g('sum').value >= 0)) no(g('sum'), 'חסר סכום');
    if (g('mail')?.checked && !g('email').value.trim()) no(g('email'), 'צריך מייל כדי לשלוח אישור, או לבטל את הסימון למטה');
  }
  if (a === 'lead' && !['name', 'phone', 'email'].some((k) => g(k).value.trim())) no(g('name'), 'צריך שם, טלפון או מייל');
  if (a === 'point' && g('name') && !g('name').value.trim()) no(g('name'), 'חסר שם נקודה');
  if (a === 'cancel' && !g('reason').value.trim()) no(g('reason'), 'חסרה סיבת ביטול');
  if (a === 'unit') {
    if (![...t.querySelectorAll('[data-p]')].some((i) => i.checked)) $('ferr').textContent = 'צריך לבחור לפחות תכנית אחת';
    const c = g('count');
    if (c && !(Number.isInteger(+c.value) && +c.value >= 1 && +c.value <= 20)) no(c, 'מספר בין 1 ל-20');
  }
  if (a === 'settings') {
    ['before', 'after', 'photoDays'].forEach((k) => {
      const i = g(k);
      if (i && !/^\d+$/.test(i.value.trim())) no(i, 'צריך מספר ימים');
    });
    t.querySelectorAll('[name^=price_]').forEach((i) => /^[1-9]\d{0,4}$/.test(i.value.trim()) || no(i, 'צריך מחיר בשקלים שלמים'));
  } else
    ['phone', 'phone2', 'email'].forEach((k) => {
      const i = g(k);
      if (i && i.value.trim() && !same(i) && !E.some((x) => x[0] === i) && !(k === 'email' ? okMail : okPhone)(i.value))
        no(i, k === 'email' ? 'כתובת המייל לא תקינה' : 'צריך מספר טלפון ישראלי מלא');
    });
  E.forEach((x) => bad(...x));
  if (E.length) {
    E.forEach(([i]) => i.closest('details')?.setAttribute('open', ''));
    E.map((x) => x[0])
      .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))[0]
      .focus();
    return false;
  }
  if (a === 'unit' && $('ferr').textContent) return false;
  const d = g('day');
  if (a === 'order' && d.value < S.today && !same(d) && form.past !== d.value) {
    form.past = d.value;
    bad(d, 'התאריך כבר עבר. אם זה נכון, לוחצים שוב על שמירה');
    d.focus();
    return false;
  }
  return true;
};
const ask = (title, body, a, extra, ok, done, key) => {
  form = { a, extra, done, key: (isDemo ? 'demo:' : '') + a + ':' + (key || extra?.id || '') };
  $('df').innerHTML =
    `<h1>${title}</h1><div id="dn" class="note" hidden>שחזרנו פרטים שלא נשמרו בפעם הקודמת. <button type="button" class="q" data-a="clean">מחיקת הטיוטה</button></div><div class="g">${body}</div><p class="err" id="ferr" role="alert"></p><div id="cl" class="note" role="alertdialog" aria-labelledby="ct" hidden><p id="ct"><b>יש פרטים שלא נשמרו.</b></p><div class="acts" style="margin:8px 0 0"><button type="button" data-a="stay">להמשיך לערוך</button><button type="button" class="q" data-a="later">לסגור ולשמור טיוטה</button><button type="button" class="x" data-a="toss">לסגור ולמחוק</button></div></div><div class="acts"><button>${ok || 'שמירה'}</button><button type="button" class="q" data-a="close">סגירה</button></div>`;
  restore();
  $('dlg').showModal();
};
const spots = () => S.points.map((p) => [p.name, p.name]),
  progs = () => Object.keys(S.programs).map((k) => [k, S.programs[k].name]);
/* התכנית שבפנייה כתובה כטקסט. אם לא ברור איזו, משאירים לבחירה */
const progOf = (s) => {
  const P = progs(),
    x = P.find((p) => p[1] === (s || '').trim());
  if (x) return x[0];
  const L = P.filter((p) => (s || '').includes(p[1]))
    .map((p) => p[0])
    .filter((k, i, a) => !a.includes(k + '2'));
  return L.length === 1 ? L[0] : '';
};
const bye = () => {
  try {
    localStorage.removeItem('t');
    sessionStorage.removeItem('drafts');
    sessionStorage.removeItem('demo');
  } catch (e) {}
  token = '';
  ticket++;
  unseen.clear();
  S = null;
  isDemo = false;
  tab = 'today';
  card = cust = q = here = '';
  limit = 40;
  depth = 0;
  history.replaceState(null, '', location.pathname);
  document.title = 'ניהול הזמנות';
  f = 'open';
  delete FILTERS.pick;
  delete STAGES.pick;
  sd = {};
  lf = lq = '';
  llimit = 40;
  page = 0;
  form = null;
  say('');
  show(false);
  $('m').innerHTML = $('df').innerHTML = $('nav').innerHTML = '';
  $('lf').reset();
  $('again').onclick();
};
/* כפתור המשימה. הטקסט מגיע מהשרת, ולכן פעולה מדויקת מוצעת רק כשגם הטקסט וגם מצב ההזמנה מתאימים. אחרת פותחים את ההזמנה */
const step = (t, o) => {
  if (t.act === 'approve') return { label: 'לאשר תשלום', a: 'approve' };
  if (t.act === 'back') return { label: 'האונקי חזר', a: 'onki', v: 'הוחזר' };
  if (t.act === 'unit') return { label: 'האונקי תוקן' };
  if (t.act === 'lead') return { label: 'לעדכן אחרי השיחה' };
  if (t.act === 'ask') return { label: 'למענה' };
  const n = o && next(o);
  if (
    n?.a &&
    [
      [/אונקי פנוי/, /נקודה או תאריך/],
      [/שילמה/, /תזכורת/],
      [/תמונות/, /תמונות|קובץ מוכן|הקבצים/],
    ].some(([x, y]) => x.test(t.text) && y.test(n.label))
  )
    return n;
  return { label: 'לפתוח את ההזמנה', a: 'card' };
};
/* ---------- מייל מהכרטיס: בוחרים נוסח, עורכים ושולחים. סקריפט ישן, בלי S.mail: פותחים ב-Gmail ---------- */
const put = (s, D) => s.replace(/\{([^}]+)\}/g, (_, k) => D[k] || '[' + k + ']');
const orderVars = (o) => {
  const p = S.points.find((p) => p.name === o.spot) || {},
    ph = num('photoDays'),
    af = num('after');
  return {
    שם: o.name,
    תכנית: S.programs[o.key]?.name || o.program,
    תאריך: il(o.day),
    סכום: o.sum,
    'קישור להעלאה': o.personal && o.pay === 'paid' ? o.link : '',
    'מועד לתמונות': ph === null ? '' : plus(o.day, -ph) > S.today ? 'עד ' + il(plus(o.day, -ph)) : 'בהקדם',
    נקודה: o.spot,
    'כתובת ושעות': p.info,
    נציגה: p.rep,
    'טלפון נציגה': p.phone,
    'מועד החזרה': af === null ? '' : il(plus(o.day, af)),
  };
};
/* ---------- הגדרות: sd הם שינויים שעוד לא נשמרו. נשארים גם אחרי מעבר למסך אחר ---------- */
let sd = {};
const setting = (k) => S.settings?.find((s) => s[0] === k)?.[1] ?? '',
  users = () =>
    setting('users')
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean),
  /* השרת מקבל תמיד את כל ההגדרות, עם מה שהשתנה */
  all = (x) => ({ ...Object.fromEntries(S.settings.map(([k, v]) => [k, v])), ...x });
/* נוסחים שנערכו נשמרים בהגדרה אחת, mails, כ-JSON: {"order.pay":{"subject":"","body":""}} */
const TEXTS = { order: MAILS, lead: LEAD_MAILS, rep: REP_MAILS },
  VARS = {
    order: [
      'שם',
      'תכנית',
      'תאריך',
      'סכום',
      'קישור להעלאה',
      'מועד לתמונות',
      'נקודה',
      'כתובת ושעות',
      'נציגה',
      'טלפון נציגה',
      'מועד החזרה',
    ],
    lead: ['שם', 'תכנית', 'קישור לדף'],
    rep: ['נציגה', 'נקודה', 'קישור'],
  };
const saved = () => {
  try {
    return JSON.parse(setting('mails') || '{}') || {};
  } catch (x) {
    return {};
  }
};
const texts = (g) => {
  const D = saved();
  return Object.fromEntries(Object.entries(TEXTS[g]).map(([k, m]) => [k, { ...m, ...D[g + '.' + k] }]));
};
const mailKey = (id, k) => (isDemo ? 'demo:' : '') + 'mail:' + id + ':' + k;
/* התזכורת האוטומטית המקבילה לכל נוסח, כפי שהסקריפט רושם אותה בהזמנה */
const AUTO = { pay: 'unpaid', photos: 'photos', pickup: 'before', back: 'after' };
const compose = ({ to, name, id, kind, T, first, D, hint, sent = '' }) => {
  const dup = () => ($('dup').hidden = !(AUTO[$('f-tpl').value] && sent.split(',').includes(AUTO[$('f-tpl').value])));
  ask(
    'מייל אל ' + e(name),
    `<p class="w">אל: <bdi dir="ltr">${e(to)}</bdi></p>` +
      Sel(
        'tpl',
        'נוסח',
        Object.entries(T).map(([k, m]) => [k, m.name]),
        first,
      ).replace('<label>', '<label class="w">') +
      F('subject', 'נושא', put(T[first].subject, D)).replace('<label>', '<label class="w">') +
      `<label class="w">תוכן<textarea id="f-body" name="body" rows="9">${e(put(T[first].body, D) + SIGN)}</textarea></label><p class="w note" id="dup" hidden>תזכורת בנושא הזה כבר נשלחה אליה. כדאי לבדוק ביומן לפני ששולחים שוב.</p><p class="w hint">${S.mail ? 'המייל יישלח מיד מהמערכת ויירשם ביומן. תשובה שלה תגיע לתיבה של מילכה.' : 'המייל ייפתח ב-Gmail, ושם לוחצים על שליחה.'} ${hint}</p>`,
    '',
    {},
    S.mail ? 'שליחת המייל' : 'פתיחה ב-Gmail',
  );
  $('df').lastElementChild.insertAdjacentHTML(
    'beforeend',
    '<button type="button" class="q" data-a="copymail">העתקת הנוסח</button>',
  );
  form.key = mailKey(id, first);
  restore();
  dup();
  /* לכל נוסח טיוטה משלו, כך שמעבר בין נוסחים לא מוחק מה שנכתב */
  $('f-tpl').onchange = () => {
    const k = $('f-tpl').value;
    form.key = mailKey(id, k);
    form.was = null;
    $('dn').hidden = true;
    $('f-subject').value = put(T[k].subject, D);
    $('f-body').value = put(T[k].body, D) + SIGN;
    restore();
    dup();
  };
  form.run = async () => {
    for (const i of [$('f-subject'), $('f-body')])
      bad(i, (i.value.match(/\[[^\]\n]+\]/g) || []).length ? 'נשאר למלא: ' + i.value.match(/\[[^\]\n]+\]/g).join(', ') : '');
    const i = $('df').querySelector('[aria-invalid=true]');
    if (i) return i.focus();
    if (S.mail) {
      const key = form.key,
        m = { kind, id, tpl: $('f-tpl').value, subject: $('f-subject').value.trim(), body: $('f-body').value.trim() };
      bad($('f-subject'), m.subject ? '' : 'חסר נושא');
      if (!m.subject) return $('f-subject').focus();
      if (await act('mail', m, 'המייל נשלח אל ' + name)) drop(key);
      return;
    }
    const a = document.createElement('a');
    a.href =
      'https:/' +
      '/mail.google.com/mail/?' +
      new URLSearchParams({ view: 'cm', fs: '1', to, su: $('f-subject').value, body: $('f-body').value });
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
    drop(form.key);
    $('dlg').close();
    say('המייל מוכן ב-Gmail. הוא יישלח רק אחרי לחיצה על שליחה שם.');
  };
};
const SITE = 'https:/' + '/hall-aleinu.netlify.app/';
const A = {
  span: (d) => {
    span = +d.v;
    draw();
  },
  meas: (d) => {
    meas = d.v;
    draw();
  },
  fresh: () => act(),
  undo: () => {
    const u = undo;
    say('');
    $('m').querySelector('h1')?.focus({ preventScroll: true });
    u?.();
  },
  out: () => bye(),
  stay: () => {
    $('cl').hidden = true;
    $('df').querySelector('input,select,textarea')?.focus();
  },
  later: () => {
    keep();
    $('dlg').close();
  },
  toss: () => {
    drop(form.key);
    $('dlg').close();
  },
  clean: () => {
    for (const k in form.was) {
      const i = $(k);
      i.type === 'checkbox' ? (i.checked = form.was[k]) : (i.value = form.was[k]);
    }
    drop(form.key);
    $('dn').hidden = true;
  },
  back: () => (depth && !side.matches ? history.back() : go('orders')),
  home: () => (depth ? history.back() : go(customer(cust)?.orders.length === 0 ? 'leads' : 'orders')),
  flt: (d) => {
    if (d.v !== 'pick') delete FILTERS.pick;
    f = d.v;
    limit = 40;
    draw();
  },
  pick: (d) => {
    q = lq = '';
    if (d.v === 'g:new') {
      lf = 'new';
      return go('leads');
    }
    const p = picked(d.v);
    if (d.v.startsWith('l:')) {
      STAGES.pick = [...p, 'אין פניות ברשימה הזו', ''];
      lf = 'pick';
      llimit = 40;
      return go('leads');
    }
    FILTERS.pick = p;
    f = 'pick';
    limit = 40;
    go('orders');
  },
  unset: () => {
    sd = {};
    draw();
  },
  /* אותה בדיקה שדף הנחיתה עושה */
  netfree: async () => {
    $('nf').textContent = 'בודקת...';
    const on = await fetch('https://user-info.internal.netfree.link/user/', { signal: AbortSignal.timeout(3000), credentials: 'omit' })
      .then((r) => r.json())
      .then((d) => Object.keys(d).length > 0 && !d['non-netfree'])
      .catch(() => false);
    if ($('nf')) $('nf').textContent = on ? 'המחשב הזה מזוהה כנטפרי.' : 'המחשב הזה לא מזוהה כנטפרי.';
  },
  adduser: () => {
    ask(
      'הוספת מורשית',
      F('newuser', 'כתובת מייל', '', 'email').replace('<label>', '<label class="w">') +
        '<p class="w hint">תוכל להיכנס עם קוד שנשלח למייל, ולראות את כל ההזמנות.</p>',
      'settings',
      {},
      'הוספה',
      '',
      'adduser',
    );
    form.run = async () => {
      const i = $('f-newuser'),
        u = i.value.trim().toLowerCase(),
        no = !okMail(u) ? 'כתובת המייל לא תקינה' : users().some((x) => x.toLowerCase() === u) ? 'הכתובת כבר ברשימה' : '';
      bad(i, no);
      if (no) return i.focus();
      const k = form.key;
      if (await act('settings', all({ users: [...users(), u].join(', ') }), u + ' נוספה')) drop(k);
    };
  },
  deluser: (d) => {
    ask(
      'להסיר את הגישה?',
      `<p class="w"><bdi dir="ltr">${e(d.v)}</bdi> לא תוכל להיכנס יותר.${d.v.toLowerCase() === String(S.who).toLowerCase() ? ' <b>זו הכתובת שאיתה נכנסת עכשיו.</b>' : ''}</p><p class="w hint">אם היא מחוברת עכשיו, הגישה שלה תיחסם מיד.</p>`,
      'settings',
      all({
        users: users()
          .filter((u) => u !== d.v)
          .join(', '),
      }),
      'כן, להסיר',
      'הגישה הוסרה',
      'deluser',
    );
  },
  text: (d) => {
    const [g, k] = d.v.split('.'),
      m = texts(g)[k],
      o = TEXTS[g][k];
    ask(
      'נוסח: ' + e(m.name),
      F('subject', 'נושא', m.subject).replace('<label>', '<label class="w">') +
        `<label class="w">תוכן, בלי החתימה<textarea id="f-body" name="body" rows="10">${e(m.body)}</textarea></label><div class="w"><span class="hint">פרטים שמתמלאים לבד. לחיצה מוסיפה לתוכן:</span><div class="acts qk">${VARS[g].map((v) => `<button type="button" class="q" data-a="ins" data-v="${v}">${v}</button>`).join('')}</div></div>`,
      'settings',
      {},
      '',
      '',
      'text.' + d.v,
    );
    $('df').lastElementChild.insertAdjacentHTML(
      'beforeend',
      '<button type="button" class="q" data-a="orig">הנוסח המקורי</button>',
    );
    form.orig = o;
    form.run = async () => {
      const s = $('f-subject'),
        b = $('f-body');
      bad(s, s.value.trim() ? '' : 'חסר נושא');
      bad(b, b.value.trim() ? '' : 'חסר תוכן');
      const i = $('df').querySelector('[aria-invalid=true]');
      if (i) return i.focus();
      const D = saved(),
        key = form.key;
      if (s.value === o.subject && b.value === o.body) delete D[d.v];
      else D[d.v] = { subject: s.value, body: b.value };
      if (await act('settings', all({ mails: JSON.stringify(D) }), 'הנוסח נשמר')) drop(key);
    };
  },
  ins: (d) => {
    const b = $('f-body');
    b.setRangeText('{' + d.v + '}', b.selectionStart, b.selectionEnd, 'end');
    b.focus();
    b.dispatchEvent(new Event('input', { bubbles: true }));
  },
  orig: () => {
    $('f-subject').value = form.orig.subject;
    $('f-body').value = form.orig.body;
    $('f-body').dispatchEvent(new Event('input', { bubbles: true }));
  },
  lflt: (d) => {
    if (d.v !== 'pick') delete STAGES.pick;
    lf = d.v;
    llimit = 40;
    draw();
  },
  moreleads: () => {
    const n = llimit;
    llimit += 40;
    leadRows();
    $('ll').querySelectorAll('.ld')[n]?.querySelector('a,button')?.focus({ preventScroll: true });
  },
  page: (d) => {
    page = Math.max(0, page + +d.v);
    draw();
  },
  fixed: (d) => {
    const u = { ...S.units.find((u) => u.id === d.id) };
    return act('fixed', { id: u.id }, 'אונקי ' + u.id + ' חזר לשימוש', () =>
      act('unit', { id: u.id, point: u.point, programs: u.programs, state: u.state, notes: u.notes }, 'הסימון בוטל'),
    );
  },
  /* מועד לחזור: בשבת עוברים ליום ראשון */
  when: (d) => {
    let x = d.v ? plus(S.today, +d.v) : '';
    if (x && new Date(x + 'T12:00').getDay() === 6) x = plus(x, 1);
    $('f-next').value = x;
    $('f-next').dispatchEvent(new Event('input', { bubbles: true }));
  },
  morerows: () => {
    const n = limit;
    limit += 40;
    rows();
    $('ls').querySelectorAll('.ord')[n]?.focus({ preventScroll: true });
  },
  more: () => {
    const o = $('sub').classList.toggle('open');
    $('mo').setAttribute('aria-expanded', o);
  },
  close: () => leave(),
  card: (d) => go(link(d.id)),
  task: (d) => {
    const t = S.tasks[d.i];
    if (t.act === 'approve') return A.approve(t);
    if (t.act === 'back') return A.onki({ id: t.id, v: 'הוחזר' });
    if (t.act === 'unit') return A.fixed(t);
    if (t.act === 'lead') return A.lead(t);
    if (t.act === 'ask') return A.answer(t);
    const s = step(
      t,
      S.orders.find((o) => o.id === t.id),
    );
    A[s.a]({ id: t.id, v: s.v });
  },
  mail: (d) => {
    const o = S.orders.find((o) => o.id === d.id);
    if (!o.email)
      return ask('אין מייל בהזמנה', `<p class="w">כדי לכתוב אל ${e(o.name)} צריך להוסיף כתובת ב"עריכה".</p>`, '', {}, 'הבנתי');
    const first =
      d.v ||
      { mail: next(o).v }[next(o).a] ||
      (o.pay === 'paid' && o.content === 'נשלח' && !o.onki && o.day >= S.today ? 'pickup' : 'free');
    compose({
      to: o.email,
      name: o.name,
      id: o.id,
      kind: 'order',
      sent: o.sent,
      T: texts('order'),
      first,
      D: orderVars(o),
      hint: S.mail ? '' : 'הוא לא נרשם ביומן של ההזמנה.',
    });
  },
  leadmail: (d) => {
    const l = S.leads.find((l) => l.id === d.id);
    /* בלי שם, הפתיחה היא "שלום," */
    const base = texts('lead'),
      T = l.name
        ? base
        : Object.fromEntries(Object.entries(base).map(([k, m]) => [k, { ...m, body: m.body.replace(' {שם},', ',') }]));
    compose({
      to: l.email,
      name: l.name || l.email,
      id: l.id,
      kind: 'lead',
      T,
      first: 'follow',
      D: { שם: l.name, תכנית: l.program || 'התכניות שלנו', 'קישור לדף': SITE },
      hint: 'אחרי השליחה כדאי לעדכן את הפנייה ולקבוע מתי לחזור.',
    });
  },
  repmail: (d) => {
    const p = S.points.find((p) => p.id === d.id);
    compose({
      to: p.email,
      name: p.rep,
      id: p.id,
      kind: 'rep',
      T: texts('rep'),
      first: 'link',
      D: { נציגה: p.rep, נקודה: p.name, קישור: p.link },
      hint: '',
    });
  },
  /* מבטל את הקישור הקודם. אחר כך פותח את המייל עם החדש, בלי טיוטה ישנה שמכילה את הקישור שבוטל.
     סקריפט ישן לא מחזיר ver, ואז הכפתור לא מוצג */
  relink: (d) => {
    const p = S.points.find((p) => p.id === d.id);
    ask(
      'להחליף את הקישור האישי?',
      `<p class="w">הקישור הנוכחי של ${e(p.name)} יפסיק לעבוד מיד, גם במיילים שכבר נשלחו. מתאים כשמחליפים נציגה, או כשהקישור הגיע למישהי אחרת.</p><p class="w">אחרי ההחלפה צריך לשלוח ל${e(p.rep)} את הקישור החדש${p.email ? ', והמייל ייפתח מוכן לשליחה' : '. אין לה מייל במערכת, ולכן מעתיקים אותו עם "העתקת קישור"'}.</p>`,
      'relink',
      { id: p.id },
      'כן, להחליף',
    );
    form.run = async () => {
      if (!(await act('relink', { id: p.id }, 'הקישור הוחלף, והקודם כבר לא עובד'))) return;
      Object.keys(texts('rep')).forEach((k) => drop(mailKey(p.id, k)));
      if (p.email) A.repmail({ id: p.id });
    };
  },
  copymail: () =>
    navigator.clipboard.writeText($('f-subject').value + '\n\n' + $('f-body').value).then(
      () => ($('ferr').textContent = 'הנושא והתוכן הועתקו'),
      () => ($('ferr').textContent = 'לא הצלחנו להעתיק. אפשר לסמן את הטקסט ולהעתיק'),
    ),
  approve: (d) => {
    const o = S.orders.find((o) => o.id === d.id);
    ask(
      'התשלום התקבל?',
      `<p class="w">${e(o.name)}, ${o.sum} ₪. ${o.personal ? 'הלקוחה תקבל מייל עם קישור להעלאת תמונות' : 'הלקוחה תקבל מייל עם הקבצים'}, והנציגה תעודכן.</p>`,
      'approve',
      { id: o.id },
      'כן, התקבל',
      'התשלום אושר',
    );
  },
  send: (d) => {
    const o = S.orders.find((o) => o.id === d.id);
    ask(
      o.content === 'נשלח' ? 'לשלוח שוב את הקבצים?' : 'לשלוח את הקבצים?',
      `<p class="w">${o.email ? `המייל יישלח אל ${e(o.name)}, <bdi dir="ltr">${e(o.email)}</bdi>.` : `אין כתובת מייל בהזמנה של ${e(o.name)}. כדאי להוסיף אותה קודם ב"עריכת ההזמנה".`}</p>`,
      'send',
      { id: o.id },
      'כן, לשלוח',
      'הקבצים נשלחו',
    );
  },
  content: (d) => act('content', { id: d.id, value: 'בעריכה' }, 'עודכן'),
  onki: (d) => {
    const o = S.orders.find((o) => o.id === d.id),
      was = o.onki;
    return act(
      'onki',
      { id: d.id, value: d.v },
      d.v ? 'האונקי של ' + o.name + ' סומן: ' + d.v : 'הסימון של ' + o.name + ' בוטל',
      () => act('onki', { id: d.id, value: was }, 'הסימון הוחזר לקדמותו'),
    );
  },
  rep: (d) => {
    const o = S.orders.find((o) => o.id === d.id),
      p = S.points.find((p) => p.name === o.spot) || {};
    ask(
      'לשלוח מייל לנציגה?',
      `<p class="w">המייל על ההזמנה של ${e(o.name)} יישלח אל ${e(p.rep || 'הנציגה')}, <bdi dir="ltr">${e(p.email)}</bdi>.</p>`,
      'rep',
      { id: o.id },
      'כן, לשלוח',
      'נשלח מייל לנציגה',
    );
  },
  cancel: (d) => {
    const o = S.orders.find((o) => o.id === d.id);
    ask(
      'ביטול ההזמנה של ' + e(o.name),
      (o.pay === 'paid'
        ? '<p class="w note">ההזמנה שולמה. את ההחזר עושים ב-SUMIT, המערכת לא מבצעת אותו. הנציגה תעודכן, והלקוחה לא תקבל מייל.</p>'
        : '') + Area('reason', 'סיבת הביטול', ''),
      'cancel',
      { id: o.id },
      'ביטול ההזמנה',
      'ההזמנה בוטלה',
    );
  },
  edit: (d) => A.new({ edit: d.id }),
  new: (d) => {
    const o = S.orders.find((o) => o.id === d.edit),
      l = S.leads.find((l) => l.id === d.lead) || {},
      c = d.id && customer(d.id),
      k = l.id ? progOf(l.program) : 'keter',
      v = o ||
        (c && {
          name: c.names[0],
          phone: c.phones[0],
          email: c.emails[0],
          street: c.live.at(-1)?.street,
          city: c.live.at(-1)?.city,
        }) || {
        name: l.name,
        phone: l.phone,
        email: l.email,
        day: l.day,
        key: k,
        sum: S.programs[k]?.price,
        spot: '',
        from: l.source,
        notes: l.notes,
      };
    ask(
      o ? 'עריכת הזמנה' : 'הזמנה חדשה',
      F('name', 'שם', v.name) +
        F('phone', 'טלפון', v.phone, 'tel') +
        F('phone2', 'טלפון נוסף', v.phone2, 'tel') +
        F('email', 'מייל', v.email, 'email') +
        F('day', 'תאריך האירוע', v.day, 'date') +
        Sel('spot', 'נקודת איסוף', [['', 'לבחור'], ...spots()], v.spot) +
        Sel('key', 'תכנית', v.key ? progs() : [['', 'לבחור'], ...progs()], v.key) +
        F('sum', 'סכום', v.sum, 'number', 'min="0"') +
        F('street', 'רחוב ומספר', v.street) +
        F('city', 'עיר', v.city) +
        F('from', 'איך הגיעה', v.from) +
        (o?.personal ? F('file', 'קישור לקובץ האישי המוכן', v.file, 'url') : '') +
        Area('notes', 'הערות', v.notes) +
        (o
          ? ''
          : '<label class="chk w"><input type="checkbox" id="f-mail" name="mail" checked> לשלוח ללקוחה אישור עם קישור לתשלום</label>'),
      'order',
      o ? { id: o.id } : {},
      '',
      o ? 'ההזמנה עודכנה' : 'ההזמנה נוספה',
      o?.id || l.id || d.id,
    );
    $('f-key').onchange = (x) => ($('f-sum').value = S.programs[x.target.value]?.price ?? '');
  },
  lead: (d) => {
    const l = S.leads.find((l) => l.id === d.id) || { source: 'טלפון', stage: 'חדשה' },
      who =
        F('name', 'שם', l.name) +
        F('phone', 'טלפון', l.phone, 'tel') +
        F('email', 'מייל', l.email, 'email') +
        F('source', 'מקור', l.source) +
        F('program', 'מתעניינת ב', l.program) +
        F('day', 'תאריך האירוע', l.day, 'date'),
      talk =
        Sel(
          'stage',
          'מצב',
          ['חדשה', 'דיברנו', 'מתלבטת', 'הזמינה', 'לא רלוונטי'].map((s) => [s, s]),
          l.stage,
        ) +
        F('next', 'לחזור אליה ב', l.next, 'date') +
        `<div class="w acts qk" role="group" aria-label="קביעת מועד מהירה">${[
          [1, 'מחר'],
          [3, 'בעוד 3 ימים'],
          [7, 'בעוד שבוע'],
          ['', 'בלי תאריך'],
        ]
          .map(([v, n]) => `<button type="button" class="q" data-a="when" data-v="${v}">${n}</button>`)
          .join('')}</div>` +
        Area('notes', 'מה סוכם', l.notes);
    ask(
      l.id ? 'עדכון פנייה: ' + e(l.name || l.phone || l.email) : 'פנייה חדשה',
      l.id ? talk + `<details class="w"><summary>פרטי הפנייה</summary><div class="g">${who}</div></details>` : who + talk,
      'lead',
      l.id ? { id: l.id } : {},
      '',
      l.id ? 'הפנייה עודכנה' : 'הפנייה נוספה',
    );
  },
  point: (d) => {
    const p = S.points.find((p) => p.id === d.id) || {};
    ask(
      p.id ? e(p.name) : 'נקודה חדשה',
      (p.id ? '' : F('name', 'שם הנקודה, כפי שיופיע בדף')) +
        F('rep', 'שם הנציגה', p.rep) +
        F('phone', 'טלפון', p.phone, 'tel') +
        F('email', 'מייל לעדכונים', p.email, 'email') +
        (p.id
          ? Sel(
              'active',
              'מקבלת הזמנות',
              [
                ['כן', 'כן'],
                ['לא', 'לא'],
              ],
              p.active,
            )
          : '') +
        Area('info', 'כתובת ושעות, כפי שיישלח ללקוחה', p.info) +
        (p.rep && 'ver' in p ? '<p class="w hint">הנציגה התחלפה? אחרי השמירה לוחצים על "החלפת קישור", כדי שהקודמת לא תוכל להיכנס לדף.</p>' : ''),
      'point',
      p.id ? { id: p.id } : {},
      '',
      'נשמר',
    );
  },
  unit: (d) => {
    const u = S.units.find((u) => u.id === d.id) || { programs: '', state: 'תקין' };
    ask(
      u.id ? 'אונקי ' + e(u.id) : 'הוספת אונקים',
      Sel('point', 'נקודה', spots(), u.point) +
        (u.id
          ? Sel(
              'state',
              'מצב',
              [
                ['תקין', 'תקין'],
                ['תקלה', 'תקלה או לא זמין'],
              ],
              u.state,
            )
          : F('count', 'כמה אונקים כאלה', 1, 'number', 'min="1" max="20"')) +
        `<fieldset class="w" style="border:0;padding:0;margin:0"><legend><b>אילו תכניות יש על האונקי?</b></legend>${progs()
          .filter(([k]) => !k.endsWith('2'))
          .map(
            ([k, n]) =>
              `<label class="chk"><input type="checkbox" id="f-p-${k}" data-p="${k}" ${u.programs.split(',').includes(k) ? 'checked' : ''}> ${e(n)}</label>`,
          )
          .join('')}</fieldset>` +
        Area('notes', 'הערות', u.notes),
      'unit',
      u.id ? { id: u.id } : {},
      '',
      'נשמר',
    );
  },
  /* פנייה של נציגה: מענה, אם צריך, וסימון שטופל. הסקריפט שולח לה מייל */
  answer: (d) => {
    const k = S.asks.find((k) => k.id === d.id),
      p = S.points.find((p) => p.id === k.from);
    ask(
      'פנייה מ' + e(k.fromName),
      `<p class="w">${askTag(k)}${when(k.at)}${k.to === 'מילכה' ? '' : '. נשלחה אל ' + e(k.toName)}</p><p class="w" style="white-space:pre-line">${e(k.text)}</p>${k.phone ? `<p class="w"><a href="tel:${e(k.phone)}" target="_self">חיוג: <bdi dir="ltr">${e(k.phone)}</bdi></a></p>` : ''}` +
        Area('reply', 'מענה (לא חובה)', '') +
        `<p class="w">${p?.email ? 'היא תקבל מייל שהפנייה טופלה, עם המענה.' : 'אין לה מייל במערכת. היא תראה את המענה בדף האישי שלה.'}</p>`,
      'askDone',
      { id: k.id },
      'סימון שטופל',
      'הפנייה סומנה כטופלה',
    );
  },
  copy: (d) =>
    navigator.clipboard.writeText(d.v).then(
      () => say('הקישור הועתק'),
      () => ask('הקישור לנציגה', `<label class="w">להעתקה<input dir="ltr" readonly value="${e(d.v)}"></label>`, '', {}),
    ),
};
document.addEventListener('click', (x) => {
  const a = x.target.closest('a[href^="#"]');
  if (a) {
    if (!x.ctrlKey && !x.metaKey && a.hash !== location.hash) forward = true;
    return;
  }
  if (!x.target.closest('#side') && $('sub')?.classList.contains('open')) A.more();
  const b = x.target.closest('[data-a]');
  if (!b || busy || (b.tagName === 'TR' && x.target.closest('a'))) return;
  A[b.dataset.a]({ ...b.dataset });
});
document.addEventListener('keydown', (x) => {
  if (x.key === 'Escape' && $('sub')?.classList.contains('open')) {
    A.more();
    $('mo').focus();
  }
});
const tip = (x) => {
  const b = x.target.closest?.('[data-tip]'),
    T = $('tip');
  T.hidden = !b;
  if (!b) return;
  const n = document.createElement('b');
  n.textContent = b.dataset.tip;
  T.replaceChildren(n, b.dataset.l);
  const R = b.getBoundingClientRect(),
    X = x.clientX || R.left + R.width / 2,
    Y = x.clientY || R.top;
  T.style.left = Math.max(8, Math.min(innerWidth - T.offsetWidth - 8, X - T.offsetWidth / 2)) + 'px';
  T.style.top = Math.max(8, Y - T.offsetHeight - 14) + 'px';
};
['pointermove', 'focusin'].forEach((k) => document.addEventListener(k, tip));
addEventListener('scroll', () => ($('tip').hidden = true));
document.addEventListener('input', (x) => {
  if (x.target.closest('#sf') && x.target.name) {
    const i = x.target,
      v = i.type === 'checkbox' ? (i.checked ? 'כן' : 'לא') : i.value;
    if (v === String(setting(i.name))) delete sd[i.name];
    else sd[i.name] = v;
    $('sv').hidden = !Object.keys(sd).length;
    if ($('e-' + i.id)) bad(i, '');
  }
  if (x.target.id === 'lfind') {
    lq = x.target.value;
    llimit = 40;
    leadRows();
  }
  if (x.target.id === 'find') {
    q = x.target.value;
    limit = 40;
    rows();
  }
});
document.addEventListener('input', (x) => {
  if (x.target.closest('#df') && form?.was && x.target.id !== 'f-tpl') {
    keep();
    if (x.target.id && $('e-' + x.target.id)) bad(x.target, '');
  }
});
$('dlg').addEventListener('keydown', (x) => {
  if (x.key === 'Escape') {
    x.preventDefault();
    leave();
  }
});
$('dlg').addEventListener('cancel', (x) => {
  x.preventDefault();
  leave();
});
addEventListener('storage', (x) => {
  if (x.key === 't' && !x.newValue && token && !isDemo) bye();
});
document.addEventListener('submit', async (x) => {
  x.preventDefault();
  const t = x.target,
    d = {};
  t.querySelectorAll('[name]').forEach(
    (i) =>
      (d[i.name] =
        i.type === 'checkbox'
          ? i.checked
          : /^phone2?$/.test(i.name) && okPhone(i.value)
            ? digits(i.value)
            : i.type === 'email'
              ? i.value.trim()
              : i.value),
  );
  if (t.id === 'sf') {
    if (!check(t, 'settings')) return;
    const x = Object.fromEntries(Object.entries(sd).map(([k, v]) => [k, v.trim()])),
      P = Object.keys(x).filter((k) => k.startsWith('price_') && x[k] !== String(setting(k)));
    if (!P.length) {
      if (await act('settings', all(x), 'ההגדרות נשמרו')) A.unset();
      return;
    }
    ask(
      'לשנות את המחיר?',
      `<ul class="w">${P.map((k) => `<li>${e(S.programs[k.slice(6)]?.name)}: ${e(setting(k))} ₪, ומעכשיו <b>${e(x[k])} ₪</b></li>`).join('')}</ul><p class="w">המחיר יתעדכן גם בדף הציבורי, להזמנות חדשות בלבד.</p>${S.sumit ? '' : '<p class="w note">SUMIT עוד לא מחובר, ולכן צריך לעדכן את המחיר גם בדפי התשלום שם. בלי זה הלקוחה תראה מחיר אחד ותשלם אחר.</p>'}`,
      'settings',
      {},
      'כן, לשנות',
      '',
      'prices',
    );
    form.run = async () => {
      if (await act('settings', all(x), 'ההגדרות נשמרו')) A.unset();
    };
    return;
  }
  if (t.id === 'df') {
    if (form.run) return form.run();
    if (!form.a) return $('dlg').close();
    $('ferr').textContent = '';
    $('cl').hidden = true;
    if (!check(t, form.a)) return;
    const fk = form.key;
    const P = [...t.querySelectorAll('[data-p]')];
    if (P.length)
      d.programs = P.filter((i) => i.checked)
        .map((i) => i.dataset.p)
        .join(',');
    const { a, extra } = form,
      ids = new Set(S.leads.map((l) => l.id));
    if (await act(a, { ...d, ...extra }, form.done)) {
      drop(fk);
      /* פנייה חדשה: עוברים לרשימה שבה היא נמצאת */
      const l = a === 'lead' && !extra.id && S.leads.find((l) => !ids.has(l.id));
      if (l && tab === 'leads') {
        lf = Object.keys(STAGES).find((k) => STAGES[k][1](l));
        lq = '';
        draw();
      }
    }
    return;
  }
  if (t.id === 'lf') {
    $('le').textContent = '';
    $('lb').disabled = true;
    try {
      if ($('lc').hidden) {
        await run('login', $('lm').value);
        $('lc').hidden = false;
        $('again').hidden = false;
        $('lm').readOnly = true;
        $('lb').textContent = 'כניסה';
        $('code').focus();
      } else {
        const k = await run('verify', $('lm').value, $('code').value);
        if (k) {
          token = k;
          try {
            localStorage.setItem('t', k);
          } catch (e) {}
          $('code').value = '';
          await act();
        } else $('le').textContent = 'הקוד לא נכון, או שפג תוקפו.';
      }
    } catch (e) {
      $('le').textContent = /הותקנה/.test(e.message) ? e.message : 'לא הצלחנו להתחבר. כדאי לנסות שוב.';
    }
    $('lb').disabled = false;
  }
});
$('again').onclick = () => {
  $('lc').hidden = $('again').hidden = true;
  $('lm').readOnly = false;
  $('lb').textContent = 'שליחת קוד';
  $('le').textContent = '';
};
$('dm').onclick = () => {
  isDemo = true;
  try {
    sessionStorage.setItem('demo', '1');
  } catch (x) {}
  act();
};
parse();
here = location.hash;
try {
  isDemo = !token && sessionStorage.getItem('demo') === '1';
} catch (x) {}
if (token || isDemo) act();
else show(false);
/* ---------- עדכון ברקע: כל 15 שניות כשהמסך מוצג, ומיד כשחוזרים אליו.
   לא מתעדכן באמצע פעולה, כשטופס או תפריט פתוחים, או כשעוד אפשר ללחוץ "ביטול" ---------- */
let live,
  flying = false;
const free = () => S && !isDemo && !busy && !undo && !$('dlg').open && !$('app').hidden && !$('sub')?.classList.contains('open');
const some = (L, one, many) =>
  L.length > 1 ? L.length + ' ' + many : L.length ? one + (L[0].name || L[0].email || L[0].phone) : '';
const refresh = (r, x) => {
  const pays = new Map(S.orders.map((o) => [o.id, o.pay])),
    ids = new Set(S.leads.map((l) => l.id)),
    orders = r.orders.filter((o) => !pays.has(o.id)),
    paid = r.orders.filter((o) => o.pay === 'paid' && pays.has(o.id) && pays.get(o.id) !== 'paid'),
    leads = r.leads.filter((l) => !ids.has(l.id) && !l.order),
    known = new Set((S.asks || []).map((k) => k.id)),
    asks = (r.asks || []).filter((k) => k.to === 'מילכה' && k.state === 'פתוחה' && !known.has(k.id)).map((k) => ({ name: k.fromName }));
  orders.forEach((o) => unseen.add(o.id));
  S = r;
  raw = x;
  /* בהגדרות יש טופס פתוח, ולכן המסך עצמו לא מצויר מחדש */
  if (tab !== 'settings') {
    const y = scrollY,
      find = /^l?find$/.test(document.activeElement?.id) ? document.activeElement.selectionStart : -1,
      open = !!$('m').querySelector('details[open]'),
      inner = $('m').querySelector('.one')?.scrollTop || 0;
    draw();
    if (inner) $('m').querySelector('.one')?.scrollTo(0, inner);
    if (find >= 0) document.activeElement.setSelectionRange?.(find, find);
    if (open) $('m').querySelector('details')?.setAttribute('open', '');
    scrollTo(0, y);
  }
  const news = [
    some(orders, 'הזמנה חדשה: ', 'הזמנות חדשות'),
    some(paid, 'התקבל תשלום: ', 'תשלומים התקבלו'),
    some(leads, 'פנייה חדשה: ', 'פניות חדשות'),
    some(asks, 'פנייה מנציגה: ', 'פניות חדשות מנציגות'),
  ].filter(Boolean);
  if (news.length) say(news.join(' · '));
};
const poll = async () => {
  clearTimeout(live);
  if (free() && !flying && !document.hidden) {
    flying = true;
    const mine = ticket;
    try {
      const x = await Promise.race([run('crm', token, '', {}), new Promise((_, no) => setTimeout(no, 40000))]),
        r = JSON.parse(x);
      /* אם בינתיים נעשתה פעולה, התשובה הזו כבר ישנה */
      if (mine === ticket && free()) {
        fails = 0;
        if (r.login) show(false);
        else if (x !== raw) refresh(r, x);
      }
    } catch (err) {
      if (mine === ticket) fails++;
    }
    flying = false;
    if (S && $('who')) $('who').textContent = whoText();
  }
  clearTimeout(live);
  live = setTimeout(poll, 15000);
};
document.addEventListener('visibilitychange', () => document.hidden || poll());
addEventListener('focus', poll);
live = setTimeout(poll, 15000);
