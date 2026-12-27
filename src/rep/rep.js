/* הדף האישי של נציגה. הקישור: /rep/#<חתימה>.<מזהה הנקודה>. מה שאחרי # לא נשלח לשרת האתר.
   הסקריפט בודק את החתימה בכל פעולה, ומחזיר רק הזמנות ששולמו בנקודה הזו. #demo פותח הדגמה */
const SEND = '{{sendUrl}}';
const $ = (i) => document.getElementById(i),
  e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
let D = null,
  key = null,
  busy = false,
  undo = null,
  form = null,
  draft = {},
  timer,
  live,
  shown = '';
/* ---------- הדגמה, עם נתונים בדויים ---------- */
const demo = (() => {
  const PN = (i) => ((L) => L[i % L.length])({{js.names}}),
    SN = (i) => ((L) => L[i % L.length])({{js.spots}});
  const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString('sv-SE');
  };
  const O = (id, name, n, program, unit, onki) => ({ id, name, phone: '050555010' + id, day: day(n), program, unit, onki });
  let L = [
    O('1', 'חנה ביטון', -4, PN(0), 'א1', 'אצל הלקוחה'),
    O('2', 'מרים פרץ', 1, PN(1), 'א2', ''),
    O('3', 'שרה כהן', 6, PN(0), '', ''),
    O('4', 'לאה גולן', 3, PN(2), 'א3', 'אצל הלקוחה'),
    O('5', 'אסתר מזרחי', 30, PN(1), 'א2', ''),
  ];
  const T = [
      { id: 'p5', name: 'פנינה, ' + SN(5), mail: true },
      { id: 'p4', name: 'יהודית, ' + SN(4), mail: false },
    ],
    K = (id, h, mine, who, level, text, state, reply) => ({ id, at: Date.now() - h * 36e5, mine, who, level, text, state, reply: reply || '' });
  let asks = [
    K('k1', 2, false, 'פנינה, ' + SN(5), 'דחופה', 'יש אצלך אונקי פנוי של "' + PN(1) + '" ליום שלישי?', 'פתוחה'),
    K('k2', 20, true, '{{owner}}', 'רגילה', 'אפשר לקבל עוד אונקי אחד לחודש הבא?', 'פתוחה'),
    K('k3', 70, true, '{{owner}}', 'דחופה מאוד', 'לקוחה מחכה אצלי והאונקי לא נפתח.', 'טופלה', 'דיברתי איתה, והקבצים נשלחו אליה שוב.'),
  ];
  return (a, d) => {
    const o = L.find((o) => o.id === d.id),
      k = asks.find((k) => k.id === d.id);
    if (a === 'ask') asks.unshift(K(d.id, 0, true, T.find((t) => t.id === d.to)?.name || '{{owner}}', d.level, d.text, 'פתוחה'));
    if (a === 'askDone') Object.assign(k, { state: k.mine ? 'בוטלה' : 'טופלה', reply: d.reply || '' });
    if (a === 'out') o.onki = 'אצל הלקוחה';
    if (a === 'undo') o.onki = '';
    if (a === 'back') o.gone = true;
    if (a === 'reopen') Object.assign(o, { gone: false, onki: d.out ? 'אצל הלקוחה' : '' });
    return { point: SN(1), rep: 'דינה', today: day(0), asks: asks.map((k) => ({ ...k })), to: T, list: L.filter((o) => !o.gone).map((o) => ({ ...o })) };
  };
})();
const call = async (a, d) => {
  if (key.demo) return demo(a, d);
  const r = await (
    await fetch(SEND, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ type: 'api', fn: 'rep', args: [key, a, d] }),
    })
  ).json();
  if (r.status !== 'ok') throw Error('status');
  return JSON.parse(r.result);
};
const say = (s, u) => {
  undo = u || null;
  clearTimeout(timer);
  $('toast').textContent = s;
  if (u) $('toast').insertAdjacentHTML('beforeend', '<button type="button" data-a="undo">ביטול</button>');
  $('toast').hidden = !s;
  if (s) timer = setTimeout(() => say(''), u ? 12000 : 6000);
};
const stop = (title, text, again) => {
  $('h').textContent = title;
  $('s').textContent = text;
  $('fresh').hidden = true;
  $('m').innerHTML = again ? '<div class="acts"><button type="button" data-a="fresh">ניסיון נוסף</button></div>' : '';
};
/* a ריק: רק טעינה. quiet: עדכון ברקע, בלי הודעות */
const go = async (a, d, done, back, quiet) => {
  if (busy || !key) return false;
  busy = true;
  const mine = key;
  document.body.setAttribute('aria-busy', 'true');
  if (a) say('שומרים...');
  try {
    const r = await call(a || '', d || {});
    if (mine !== key) return false;
    /* הקישור הוחלף: גם דף שכבר פתוח מפסיק להציג פרטים של לקוחות */
    if (/הקישור לא תקין/.test(r.error)) {
      D = null;
      if ($('dlg').open) $('dlg').close();
      say('');
      stop('הקישור כבר לא פעיל', r.error);
      return false;
    }
    if (r.error) {
      if (D) say(quiet ? '' : r.error);
      else stop('אי אפשר לפתוח את הדף', r.error, true);
      return false;
    }
    const had = D && new Set(D.asks.map((k) => k.id)),
      fresh = had ? r.asks.filter((k) => !k.mine && !had.has(k.id)) : [];
    D = r;
    draw();
    if (!quiet) say(done || '', back);
    else if (fresh.length) say('פנייה חדשה מ' + fresh[0].who);
    return true;
  } catch (x) {
    if (mine !== key || quiet) return false;
    if (D) say('אין תקשורת כרגע. אפשר לנסות שוב בעוד רגע.');
    else stop('לא הצלחנו לטעון את הדף', 'כדאי לבדוק את החיבור לאינטרנט ולנסות שוב.', true);
    return false;
  } finally {
    busy = false;
    document.body.removeAttribute('aria-busy');
  }
};
/* ---------- תצוגה ---------- */
const far = (d) => Math.round((Date.parse(d) - Date.parse(D.today)) / 864e5);
const heb = (d) =>
  new Date(d + 'T12:00').toLocaleDateString('he-IL-u-ca-hebrew', { day: 'numeric', month: 'long' }).replace(/\d+/, (n) => {
    const y = +n,
      s = { 15: 'טו', 16: 'טז' }[y] || ('-יכל'[Math.floor(y / 10)] + '-אבגדהוזחט'[y % 10]).replace(/-/g, '');
    return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳';
  });
const when = (d) =>
  ({ 0: 'היום, ', 1: 'מחר, ' }[far(d)] || '') +
  new Date(d + 'T12:00').toLocaleDateString('he-IL', { weekday: 'long' }) +
  ', ' +
  d.split('-').reverse().join('/') +
  ' (' +
  heb(d) +
  ')';
const item = (o) => {
  const B = (a, t, c) => `<button type="button" class="${c || ''}" data-a="${a}" data-id="${e(o.id)}">${t}</button>`;
  return `<article class="o"><h3>${e(o.name)}</h3><p><b>${when(o.day)}</b></p><p>${e(o.program)}</p><p>${o.unit ? `אונקי <b>${e(o.unit)}</b>` : 'עוד לא נקבע אונקי. {{owner}} מטפלת בזה.'}</p><div class="acts">${
    o.onki || far(o.day) < 0
      ? B('back', 'האונקי חזר, הכול תקין') + B('fault', 'חזר עם תקלה', 'q h') + (o.onki ? B('undoOut', 'עוד לא נמסר', 'q h') : '')
      : B('out', 'האונקי נמסר ללקוחה')
  }<a class="btn q" href="tel:${e(o.phone)}">חיוג:&nbsp;<bdi dir="ltr">${e(o.phone)}</bdi></a></div></article>`;
};
/* ---------- פניות ---------- */
const LEVELS = [
  ['רגילה', 'אפשר לענות בימים הקרובים', 'o'],
  ['דחופה', 'צריך מענה היום', 'w'],
  ['דחופה מאוד', 'צריך מענה עכשיו', 'h'],
];
const ago = (t) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 6e4));
  return m < 2
    ? 'עכשיו'
    : m < 60
      ? 'לפני ' + m + ' דקות'
      : new Date(t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const askItem = (k) =>
  `<article class="o"><h3>${k.mine ? 'אל' : 'מאת'} ${e(k.who)}</h3><p><span class="tag ${LEVELS.find((l) => l[0] === k.level)?.[2] || 'o'}">${e(k.level)}</span> · ${ago(k.at)}${k.state === 'פתוחה' ? (k.mine ? ' · מחכה למענה' : '') : ' · ' + e(k.state)}</p><p class="txt">${e(k.text)}</p>${k.reply ? `<p class="ans"><b>המענה:</b> ${e(k.reply)}</p>` : ''}${
    k.state !== 'פתוחה'
      ? ''
      : `<div class="acts">${k.mine ? `<button type="button" class="q" data-a="drop" data-k="${e(k.id)}">כבר לא צריך</button>` : `<button type="button" data-a="answer" data-k="${e(k.id)}">מענה וסימון שטופל</button>`}</div>`
  }</article>`;
const draw = () => {
  const now = JSON.stringify(D);
  if (now === shown) return;
  shown = now;
  const was = [...$('m').querySelectorAll('details[open]')].map((x) => x.id),
    open = (id) => (was.includes(id) ? 'open' : ''),
    urgency = (k) => LEVELS.findIndex((l) => l[0] === k.level),
    toMe = D.asks.filter((k) => !k.mine && k.state === 'פתוחה').sort((a, b) => urgency(b) - urgency(a)),
    sent = D.asks.filter((k) => k.mine && k.state === 'פתוחה'),
    closed = D.asks.filter((k) => k.state !== 'פתוחה'),
    late = D.list.filter((o) => far(o.day) < 0),
    give = D.list.filter((o) => !o.onki && far(o.day) >= 0),
    near = give.filter((o) => far(o.day) <= 14),
    later = give.filter((o) => far(o.day) > 14),
    out = D.list.filter((o) => o.onki && far(o.day) >= 0),
    G = (t, L, c) => (L.length ? `<h2 class="${c || ''}">${t} <span>${L.length}</span></h2>${L.map(item).join('')}` : '');
  $('fresh').hidden = false;
  $('h').textContent = 'האונקים של ' + D.point;
  $('s').textContent = (D.rep ? 'שלום ' + D.rep + '. ' : '') + 'כאן מסמנים כל מסירה וכל החזרה.';
  $('m').innerHTML =
    (key.demo ? '<p class="strip" style="margin:16px 0 0">הדגמה: הנתונים בדויים, ושום דבר לא נשמר.</p>' : '') +
    '<div class="acts new"><button type="button" class="q" data-a="write">פתיחת פנייה</button></div>' +
    (toMe.length ? `<h2>פניות אלייך <span>${toMe.length}</span></h2>${toMe.map(askItem).join('')}` : '') +
    (G('האירוע עבר, מחכים שיחזור', late, 'late') +
      G('למסירה בשבועיים הקרובים', near) +
      G('אצל הלקוחות', out) +
      (later.length
        ? `<details id="later" ${open('later')}><summary>הזמנות בהמשך (${later.length})</summary>${later.map(item).join('')}</details>`
        : '') ||
      '<div class="empty"><h2>אין כרגע אונקים למסירה או להחזרה</h2><p>הזמנות ששולמו בנקודה שלך יופיעו כאן לבד.</p></div>') +
    (sent.length ? `<h2>פניות ששלחת <span>${sent.length}</span></h2>${sent.map(askItem).join('')}` : '') +
    (closed.length
      ? `<details id="closed" ${open('closed')}><summary>פניות שנסגרו בחודש האחרון (${closed.length})</summary>${closed.map(askItem).join('')}</details>`
      : '');
};
/* ---------- טפסים ---------- */
const TEXT = (l, max, v) => `<label for="t">${l}</label><textarea id="t" rows="4" maxlength="${max}">${e(v || '')}</textarea>`;
const box = (title, body, ok, run) => {
  form = run;
  $('df').innerHTML = `<h1 id="dt">${title}</h1>${body}<p class="err" id="de" role="alert"></p><div class="acts"><button>${ok}</button><button type="button" class="q" data-a="close">סגירה</button></div>`;
  $('dlg').showModal();
};
const send = async (...x) => {
  if (await go(...x)) {
    $('dlg').close();
    return true;
  }
  $('de').textContent = $('toast').hidden ? 'לא נשמר. אפשר לנסות שוב.' : $('toast').textContent;
};
const need = (m) => {
  const t = $('t').value.trim();
  if (!t) {
    $('de').textContent = m;
    $('t').focus();
  }
  return t;
};
/* ---------- פעולות ---------- */
const A = {
  fresh: () => go('', {}, D ? 'הרשימה עודכנה' : ''),
  out: (o) => go('out', { id: o.id }, 'נרשם: נמסר ל' + o.name, () => go('undo', { id: o.id }, 'הסימון בוטל')),
  undoOut: (o) => go('undo', { id: o.id }, 'נרשם: עוד לא נמסר ל' + o.name, () => go('out', { id: o.id }, 'הסימון בוטל')),
  back: (o) =>
    go('back', { id: o.id }, 'נרשם: חזר מ' + o.name, () => go('reopen', { id: o.id, out: !!o.onki }, 'הסימון בוטל')),
  fault: (o) =>
    box(
      'מה התקלה באונקי?',
      `<p>${e(o.name)}${o.unit ? ', אונקי ' + e(o.unit) : ''}</p>` + TEXT('תיאור קצר', 300),
      'שליחה וסימון שחזר',
      () => {
        const t = need('צריך לכתוב מה התקלה');
        return t && send('back', { id: o.id, problem: t }, 'התקלה נרשמה ו{{owner}} תטפל בה, תודה');
      },
    ),
  /* המזהה נשמר בטיוטה, ולכן ניסיון חוזר אחרי תקלת תקשורת לא פותח פנייה כפולה */
  write: () => {
    draft.id ||= crypto.randomUUID();
    box(
      'פתיחת פנייה',
      `<label for="to">אל מי?</label><select id="to"><option value="{{owner}}">{{owner}}</option>${D.to.map((p) => `<option value="${e(p.id)}"${p.id === draft.to ? ' selected' : ''}>${e(p.name)}</option>`).join('')}</select><p class="hint" id="th" hidden>אין לה מייל במערכת, והיא תראה את הפנייה רק כשתיכנס לדף שלה.</p><fieldset><legend>כמה זה דחוף?</legend>${LEVELS.map(([l, x]) => `<label class="lv"><input type="radio" name="lv" value="${l}"${l === (draft.level || 'רגילה') ? ' checked' : ''}><span>${l}<small>${x}</small></span></label>`).join('')}</fieldset>` +
        TEXT('מה קרה, או מה צריך?', 1000, draft.text),
      'שליחה',
      async () => {
        const t = need('צריך לכתוב את הפנייה');
        if (!t) return;
        keep();
        const to = $('to').selectedOptions[0].textContent;
        if (await send('ask', { id: draft.id, to: draft.to, level: draft.level, text: t }, 'הפנייה נשלחה אל ' + to)) draft = {};
      },
    );
    keep();
  },
  answer: (k) =>
    box(
      'מענה לפנייה',
      `<p>מאת ${e(k.who)}:</p><p style="white-space:pre-line">${e(k.text)}</p>` + TEXT('המענה שלך (לא חובה)', 1000),
      'שליחה וסימון שטופל',
      () => send('askDone', { id: k.id, reply: $('t').value.trim() }, 'הפנייה סומנה כטופלה'),
    ),
  drop: (k) =>
    box('לסגור את הפנייה?', `<p>הפנייה אל ${e(k.who)} תיסגר, ולא תופיע אצלה יותר כפתוחה.</p>`, 'כן, לסגור', () =>
      send('askDone', { id: k.id }, 'הפנייה נסגרה'),
    ),
  close: () => $('dlg').close(),
  undo: () => {
    const u = undo;
    say('');
    u?.();
  },
};
/* מה שנכתב בפנייה נשמר גם אם הטופס נסגר בטעות, עד שהיא נשלחת */
const keep = () => {
  if (!$('to')) return;
  Object.assign(draft, { to: $('to').value, level: document.querySelector('[name=lv]:checked').value, text: $('t').value });
  const p = D.to.find((p) => p.id === draft.to);
  $('th').hidden = !p || p.mail;
};
$('df').addEventListener('input', keep);
document.addEventListener('click', async (x) => {
  const b = x.target.closest('[data-a]');
  if (!b || busy) return;
  const a = b.dataset.a,
    o = b.dataset.k ? D.asks.find((k) => k.id === b.dataset.k) : b.dataset.id && D.list.find((o) => o.id === b.dataset.id);
  await A[a](o);
  /* הכרטיס זז לקבוצה אחרת, ולכן מחזירים את הסימון של המקלדת לכותרת */
  if (!$('dlg').open && document.activeElement === document.body) $('h').focus({ preventScroll: true });
});
$('df').addEventListener('submit', (x) => {
  x.preventDefault();
  if (!busy) form();
});
const start = () => {
  const h = location.hash.slice(1),
    i = h.indexOf('.');
  D = null;
  draft = {};
  shown = '';
  $('m').innerHTML = '';
  say('');
  if ($('dlg').open) $('dlg').close();
  busy = false;
  try {
    key = h === 'demo' ? { demo: true } : i > 0 ? { s: h.slice(0, i), o: decodeURIComponent(h.slice(i + 1)) } : null;
  } catch (x) {
    key = null;
  }
  if (!key) return stop('הקישור לא שלם', 'כדאי לפתוח שוב את הקישור מהמייל, או לבקש מ{{owner}} קישור חדש.');
  $('h').textContent = 'טוענים...';
  $('s').textContent = '';
  go();
};
/* עדכון ברקע: כל דקה, ומיד כשחוזרים לדף. לא באמצע פעולה ולא כשעוד אפשר ללחוץ "ביטול" */
const poll = () => {
  clearTimeout(live);
  if (D && !key.demo && !document.hidden && !undo && !$('dlg').open) go('', {}, '', null, true);
  live = setTimeout(poll, 60000);
};
addEventListener('hashchange', start);
document.addEventListener('visibilitychange', () => document.hidden || poll());
start();
live = setTimeout(poll, 60000);
