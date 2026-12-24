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
const line = (o) =>
  `<a class="ord" href="${link(o.id)}" target="_self" ${o.id === card ? 'aria-current="true"' : ''}><span><b>${short(o.day)}</b><small>${week(o.day)}, ${heb(o.day)}</small></span><span><b>${e(o.name)}</b>${unseen.has(o.id) ? ' <em>חדש</em>' : ''}<small>${e(o.program)}, ${e(o.spot)}</small></span>${bars(o)}</a>`;
const list = (L) => L.map(line).join('');
const empty = (title, text, x) =>
  `<div class="empty"><h2>${title}</h2><p>${text}</p>${x ? `<div class="acts">${x}</div>` : ''}</div>`;
const gap = (d) => Math.round((new Date(d + 'T12:00') - new Date(S.today + 'T12:00')) / 864e5),
  auto = (w) => /^(אוטומטי|SUMIT|נציגה:|הלקוחה|תשלום מדומה)/.test(w),
  pic = (k, c) => `<span class="im ${c} ${k.replace('2', '')}" aria-hidden="true"></span>`;
let span = 6,
  meas = 's';
const V = {
  today() {
    const soon = S.orders
        .filter((o) => o.pay === 'paid' && o.day >= S.today && gap(o.day) <= 14)
        .sort((a, b) => (a.day < b.day ? -1 : 1)),
      T = S.tasks.length,
      D = S.log.filter((l) => !auto(l[1]) && l[2] && new Date(l[0]).toDateString() === new Date().toDateString()).length,
      out = S.orders.filter((o) => o.pay === 'paid' && o.onki === 'אצל הלקוחה').length,
      wait = S.orders.filter((o) => o.pay === 'waiting' && o.day >= S.today).length,
      wk = S.log.filter((l) => auto(l[1]) && Date.now() - l[0] < 7 * 864e5).length;
    const row = ([t, i]) => {
      const o = S.orders.find((o) => o.id === t.id),
        s = step(t, o);
      return `<div class="task">${o ? pic(o.key, 'k') : `<div class="ic">${t.act === 'unit' ? 'אונקי' : 'פנייה'}</div>`}<div>${o ? `<a href="${link(o.id)}" target="_self">${e(t.name)}</a>` : `<b>${e(t.name)}</b>`}<p>${e(t.text)}</p></div><button class="${t.hot ? '' : 'q'}" data-a="task" data-i="${i}">${e(s.label)}</button></div>`;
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
      ['פעולות שנעשו לבד השבוע', wk],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
      .join('')}</dl></div></div>`;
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
    const bars = (L, f) => {
      const m = Math.max(1, ...L.map((x) => x[1]));
      return L.map(
        ([n, v, h, tip]) =>
          `<div class="br"><div class="nm">${h || ''}<span>${e(n)}</span></div><div class="bx" tabindex="0" data-tip="${e(tip || f(v))}" data-l="${e(n)}"><i style="width:${(v / m) * 78}%"></i><b>${f(v)}</b></div></div>`,
      ).join('');
    };
    const pr = ['keter', 'shia', 'zehut']
      .map((k) => {
        const L = P.filter((o) => o.key.replace('2', '') === k),
          x = L.filter((o) => o.personal).length;
        return [S.programs[k].name, L.length, pic(k, 'k'), L.length + ' הזמנות' + (x ? ', מהן ' + x + ' עם תוספת אישית' : '')];
      })
      .sort((a, b) => b[1] - a[1]);
    const F = {};
    P.forEach((o) => {
      const k = o.from || 'לא צוין';
      F[k] = (F[k] || 0) + 1;
    });
    const src = Object.entries(F)
      .sort((a, b) => (a[0] === 'לא צוין') - (b[0] === 'לא צוין') || b[1] - a[1])
      .slice(0, 6);
    const Ld = S.leads.filter((l) => l.at >= from),
      won = Ld.filter((l) => l.order).length,
      open = S.orders.filter((o) => (o.pay === 'waiting' || o.pay === 'reported') && o.day >= S.today),
      au = S.log.filter((l) => l[0] >= from && auto(l[1])).length,
      al = S.log.filter((l) => l[0] >= from && l[2]).length;
    const pt = S.points
      .map((p) => {
        const U = S.units.filter((u) => u.point === p.name);
        return [
          p.name,
          U.length,
          U.filter((u) =>
            S.orders.some(
              (o) =>
                o.unit === u.id && o.pay === 'paid' && o.onki !== 'הוחזר' && (o.onki || (gap(o.day) >= 0 && gap(o.day) <= 14)),
            ),
          ).length,
        ];
      })
      .filter((x) => x[1]);
    return `<h1>נתונים</h1><div class="seg" role="group" aria-label="תקופה">${[3, 6, 12].map((n) => `<button data-a="span" data-v="${n}" aria-pressed="${n === span}">${n} חודשים</button>`).join('')}</div>
<div class="kps">${S.owner ? `<div class="kp"><b>${$$(P.reduce((a, o) => a + o.sum, 0))}</b><small>הכנסות בתקופה</small></div>` : ''}<div class="kp"><b>${P.length}</b><small>הזמנות ששולמו</small></div><div class="kp"><b>${S.owner ? $$(open.reduce((a, o) => a + o.sum, 0)) : open.length}</b><small>ממתין לתשלום</small></div><div class="kp"><b>${Ld.length ? Math.round((won / Ld.length) * 100) + '%' : 'אין עדיין'}</b><small>פניות שהזמינו${Ld.length ? ` (${won} מתוך ${Ld.length})` : ''}</small></div>${al ? `<div class="kp"><b>${Math.round((au / al) * 100)}%</b><small>מהפעולות נעשו לבד</small></div>` : ''}</div>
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
<div class="cols" style="--n:${span}">${M.map((x) => `<button data-l="${x.full}" data-tip="${S.owner ? $$(x.s) + ', ' : ''}${x.n} הזמנות" aria-label="${x.full}: ${fmt(val(x))}">${val(x) && (x === best || x === cur || span < 12) ? `<span class="${x === best || x === cur ? '' : 'sm'}">${fmt(val(x))}</span>` : ''}<i style="height:${(val(x) / top) * 84}%"></i></button>`).join('')}</div><div class="mon" style="--n:${span}">${M.map((x) => `<span>${x.name}</span>`).join('')}</div>
<details><summary>הנתונים בטבלה</summary><table><thead><tr><th>חודש</th><th>הזמנות</th>${S.owner ? '<th>הכנסות</th>' : ''}</tr></thead><tbody>${M.map((x) => `<tr><td>${x.full}</td><td>${x.n}</td>${S.owner ? `<td>${$$(x.s)}</td>` : ''}</tr>`).join('')}</tbody></table></details></div>
<div class="duo"><div class="panel"><h2>איזו תכנית הכי אהובה?</h2><p>הזמנות ששולמו בתקופה</p>${bars(pr, String)}</div><div class="panel"><h2>איך מגיעות אלינו?</h2><p>לפי מה שהלקוחות סימנו בהזמנה</p>${src.length ? bars(src, String) : '<p>עוד אין נתונים.</p>'}</div>
<div class="panel"><h2>כמה אונקים תפוסים?</h2><p>אצל לקוחות, או משובצים לשבועיים הקרובים</p>${pt.map(([n, a, b]) => `<div class="br"><span>${e(n)}</span><div class="bx" tabindex="0" data-l="${e(n)}" data-tip="${b} תפוסים, ${a - b} פנויים"><div class="mt"><i style="width:${(b / a) * 100}%"></i></div><b>${b} מתוך ${a}</b></div></div>`).join('') || '<p>עוד לא הוגדרו אונקים.</p>'}</div></div>`;
  },
  orders() {
    const chips = Object.entries(FILTERS)
      .map(
        ([k, [n, test]]) =>
          `<button data-a="flt" data-v="${k}" aria-pressed="${k === f}">${n} <small>${S.orders.filter(test).length}</small></button>`,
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
  leads() {
    const L = [...S.leads].reverse();
    return (
      `<h1>פניות</h1><p>בקשות טריילר ותקציר מהדף נכנסות לכאן לבד, ומתחברות להזמנה לפי מייל או טלפון. שיחת טלפון מוסיפים כאן.</p><div class="acts"><button data-a="lead">פנייה חדשה</button></div>` +
      (L.map(
        (l) =>
          `<div class="row"><div><b>${e(l.name || l.email || l.phone)}</b> ${tag(l.stage, l.stage === 'הזמינה' ? '' : l.stage === 'לא רלוונטי' ? 'o' : 'w')}${l.next && l.stage !== 'הזמינה' ? tag('לחזור ב-' + il(l.next), l.next <= S.today ? 'h' : 'w') : ''}<p>${e([l.source, l.program, l.phone, l.name && l.email, l.day && 'אירוע ב-' + il(l.day), l.notes].filter(Boolean).join(' · '))}${l.source.includes('מהדף') && !l.consent ? ' · לא אישרה פנייה' : ''}</p></div><div class="acts" style="margin:0"><button class="q" data-a="lead" data-id="${l.id}">עריכה</button>${l.order ? `<button class="q" data-a="card" data-id="${l.order}">להזמנה</button>` : `<button class="q" data-a="new" data-lead="${l.id}">להזמנה חדשה</button>`}</div></div>`,
      ).join('') || empty('עוד אין פניות', 'בקשות מהדף ייכנסו לכאן לבד. שיחת טלפון מוסיפים בכפתור למעלה.'))
    );
  },
  onki() {
    return (
      `<h1>אונקים ונקודות</h1><p>כשמוגדרים אונקים בנקודה, המערכת משבצת אותם לבד, והדף לא מקבל הזמנה כשאין אונקי פנוי. נקודה בלי אונקים מוגדרים פתוחה תמיד.</p><div class="acts"><button data-a="unit">הוספת אונקים</button><button class="q" data-a="point">נקודה חדשה</button></div>` +
      S.points
        .map((p) => {
          const U = S.units.filter((u) => u.point === p.name);
          return (
            `<h2>${e(p.name)} ${p.active === 'לא' ? tag('לא פעילה', 'o') : ''}</h2><p>${p.rep ? 'נציגה: ' + e(p.rep) + (p.phone ? ', <bdi dir="ltr">' + e(p.phone) + '</bdi>' : '') : 'עוד לא הוגדרה נציגה.'}${p.rep && !p.email ? ' חסר מייל, ולכן היא לא תקבל עדכונים אוטומטיים.' : ''}</p><div class="acts"><button class="q" data-a="point" data-id="${p.id}">עריכת הנקודה</button><button class="q" data-a="copy" data-v="${e(p.link)}">העתקת הקישור לנציגה</button>${p.phone ? `<a class="btn q" href="${e(wa(p.phone, 'שלום ' + p.rep + ', זה הקישור האישי שלך לסימון מסירה והחזרה: ' + p.link))}">שליחה בוואטסאפ</a>` : ''}</div>` +
            (U.length
              ? U.map((u) => {
                  const B = S.orders
                    .filter((o) => o.unit === u.id && o.pay === 'paid' && o.onki !== 'הוחזר')
                    .sort((a, b) => (a.day < b.day ? -1 : 1));
                  return `<div class="row"><div><b>${e(u.id)}</b> ${u.state === 'תקין' ? '' : tag(u.state, 'h')}<p>${u.programs
                    .split(',')
                    .map((k) => e(S.programs[k]?.name || k))
                    .join(
                      ', ',
                    )}${u.notes ? '. ' + e(u.notes) : ''}</p><p>${B.length ? B.map((o) => il(o.day) + ' ' + e(o.name) + (o.onki ? ' (אצלה)' : '')).join(', ') : 'אין הזמנות קרובות'}</p></div><button class="q" data-a="unit" data-id="${e(u.id)}">עריכה</button></div>`;
                }).join('')
              : '<p class="hint">לא הוגדרו אונקים.</p>')
          );
        })
        .join('')
    );
  },
  settings() {
    return `<h1>הגדרות</h1><p class="note">${S.test ? '<b>מצב ניסיון:</b> התשלום מדומה, והמיילים מסומנים [ניסיון].' : S.sumit ? 'SUMIT מחובר: תשלומי אשראי מאומתים לבד.' : 'SUMIT עוד לא מחובר: מאשרים תשלומים ידנית.'}</p><form id="sf" class="g">${S.settings.map(([k, v, h]) => `<label class="w">${e(h)}${/^(כן|לא)$/.test(v) ? `<select id="s-${k}" name="${k}"><option${v === 'כן' ? ' selected' : ''}>כן</option><option${v === 'לא' ? ' selected' : ''}>לא</option></select>` : `<input id="s-${k}" name="${k}" value="${e(v)}">`}</label>`).join('')}<div class="w"><button>שמירה</button></div></form>`;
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
/* ---------- כתובות: #today, #orders, #orders/<מזהה>, #leads, #onki, #stats, #settings ---------- */
const TABS = { today: 'היום', orders: 'הזמנות', leads: 'פניות', onki: 'אונקים', stats: 'נתונים', settings: 'הגדרות' };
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
  tab = Object.hasOwn(TABS, t) ? t : 'today';
  try {
    card = tab === 'orders' ? decodeURIComponent(id) : '';
  } catch (x) {
    card = '';
  }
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
  ((old && !card && $('m').querySelector(`a[href="${CSS.escape(link(old))}"]`)) || $('m').querySelector('h1')).focus({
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
    `<a href="#${k}" target="_self" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}<span>${TABS[k]}</span>${k === 'today' && S.tasks.length ? `<span class="n" aria-label="${S.tasks.length} משימות">${S.tasks.length}</span>` : ''}</a>`;
  $('nav').innerHTML =
    ['today', 'orders', 'leads', 'onki'].map(item).join('') +
    `<button type="button" id="mo" data-a="more" aria-expanded="false" aria-controls="sub" class="${tab === 'stats' || tab === 'settings' ? 'in' : ''}">${icon('more')}<span>עוד</span></button><div id="sub">${item('stats')}${S.owner ? item('settings') : ''}<div class="foot"><span id="who">${e(whoText())}</span><button type="button" data-a="fresh">${icon('fresh')}<span>רענון</span></button><button type="button" id="out" data-a="out">${icon('out')}<span>יציאה</span></button></div></div>`;
  $('m').innerHTML = V[tab]();
  if ($('ls')) rows();
  const h = $('m').querySelector('h1');
  document.body.classList.toggle('wide-page', tab === 'orders');
  h.tabIndex = -1;
  document.title = (card ? h.textContent : TABS[tab]) + ' | ניהול הזמנות';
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
    const u = g('users');
    if (u && u.value.split(',').some((x) => x.trim() && !okMail(x))) no(u, 'אחת הכתובות לא תקינה. מפרידים בפסיק');
    ['before', 'after', 'photoDays'].forEach((k) => {
      const i = g(k);
      if (i && !/^\d+$/.test(i.value.trim())) no(i, 'צריך מספר ימים');
    });
  } else
    ['phone', 'phone2', 'email'].forEach((k) => {
      const i = g(k);
      if (i && i.value.trim() && !same(i) && !E.some((x) => x[0] === i) && !(k === 'email' ? okMail : okPhone)(i.value))
        no(i, k === 'email' ? 'כתובת המייל לא תקינה' : 'צריך מספר טלפון ישראלי מלא');
    });
  E.forEach((x) => bad(...x));
  if (E.length) {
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
  card = q = here = '';
  limit = 40;
  depth = 0;
  history.replaceState(null, '', location.pathname);
  document.title = 'ניהול הזמנות';
  f = 'open';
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
/* ---------- מייל מהכרטיס: בוחרים נוסח, עורכים, ופותחים ב-Gmail. המערכת לא שולחת אותו בעצמה ---------- */
const fill = (s, o) => {
  const p = S.points.find((p) => p.name === o.spot) || {},
    num = (k) => {
      const v = (S.settings || []).find((s) => s[0] === k)?.[1];
      return /^\d+$/.test(v) ? +v : null;
    },
    move = (n) => {
      const d = new Date(o.day + 'T12:00');
      d.setDate(d.getDate() + n);
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    },
    ph = num('photoDays'),
    af = num('after');
  const D = {
    שם: o.name,
    תכנית: S.programs[o.key]?.name || o.program,
    תאריך: il(o.day),
    סכום: o.sum,
    'קישור להעלאה': o.personal && o.pay === 'paid' ? o.link : '',
    'מועד לתמונות': ph === null ? '' : move(-ph) > S.today ? 'עד ' + il(move(-ph)) : 'בהקדם',
    נקודה: o.spot,
    'כתובת ושעות': p.info,
    נציגה: p.rep,
    'טלפון נציגה': p.phone,
    'מועד החזרה': af === null ? '' : il(move(af)),
  };
  return s.replace(/\{([^}]+)\}/g, (_, k) => D[k] || '[' + k + ']');
};
const mailKey = (id, k) => (isDemo ? 'demo:' : '') + 'mail:' + id + ':' + k;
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
  flt: (d) => {
    f = d.v;
    limit = 40;
    draw();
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
    if (t.act === 'unit') {
      const u = { ...S.units.find((u) => u.id === t.id) };
      return act('fixed', { id: t.id }, 'אונקי ' + t.id + ' חזר לשימוש', () =>
        act('unit', { id: u.id, point: u.point, programs: u.programs, state: u.state, notes: u.notes }, 'הסימון בוטל'),
      );
    }
    if (t.act === 'lead') return A.lead(t);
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
    ask(
      'מייל אל ' + e(o.name),
      `<p class="w">אל: <bdi dir="ltr">${e(o.email)}</bdi></p>` +
        Sel(
          'tpl',
          'נוסח',
          Object.entries(MAILS).map(([k, m]) => [k, m.name]),
          first,
        ).replace('<label>', '<label class="w">') +
        F('subject', 'נושא', fill(MAILS[first].subject, o)).replace('<label>', '<label class="w">') +
        `<label class="w">תוכן<textarea id="f-body" name="body" rows="9">${e(fill(MAILS[first].body, o) + SIGN)}</textarea></label><p class="w hint">המייל ייפתח ב-Gmail, ושם לוחצים על שליחה. הוא לא נרשם ביומן של ההזמנה.</p>`,
      '',
      {},
      'פתיחה ב-Gmail',
    );
    $('df').lastElementChild.insertAdjacentHTML('beforeend', '<button type="button" class="q" data-a="copymail">העתקת הנוסח</button>');
    form.key = mailKey(o.id, first);
    restore();
    /* לכל נוסח טיוטה משלו, כך שמעבר בין נוסחים לא מוחק מה שנכתב */
    $('f-tpl').onchange = () => {
      const k = $('f-tpl').value;
      form.key = mailKey(o.id, k);
      form.was = null;
      $('dn').hidden = true;
      $('f-subject').value = fill(MAILS[k].subject, o);
      $('f-body').value = fill(MAILS[k].body, o) + SIGN;
      restore();
    };
    form.run = () => {
      for (const i of [$('f-subject'), $('f-body')])
        bad(i, (i.value.match(/\[[^\]\n]+\]/g) || []).length ? 'נשאר למלא: ' + i.value.match(/\[[^\]\n]+\]/g).join(', ') : '');
      const i = $('df').querySelector('[aria-invalid=true]');
      if (i) return i.focus();
      const a = document.createElement('a');
      a.href =
        'https:/' +
        '/mail.google.com/mail/?' +
        new URLSearchParams({ view: 'cm', fs: '1', to: o.email, su: $('f-subject').value, body: $('f-body').value });
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      drop(form.key);
      $('dlg').close();
      say('המייל מוכן ב-Gmail. הוא יישלח רק אחרי לחיצה על שליחה שם.');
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
      k = l.id ? progOf(l.program) : 'keter',
      v = o || {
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
      o?.id || l.id,
    );
    $('f-key').onchange = (x) => ($('f-sum').value = S.programs[x.target.value]?.price ?? '');
  },
  lead: (d) => {
    const l = S.leads.find((l) => l.id === d.id) || { source: 'טלפון', stage: 'חדשה' };
    ask(
      l.id ? 'עריכת פנייה' : 'פנייה חדשה',
      F('name', 'שם', l.name) +
        F('phone', 'טלפון', l.phone, 'tel') +
        F('email', 'מייל', l.email, 'email') +
        F('source', 'מקור', l.source) +
        F('program', 'מתעניינת ב', l.program) +
        F('day', 'תאריך האירוע', l.day, 'date') +
        Sel(
          'stage',
          'שלב',
          ['חדשה', 'דיברנו', 'מתלבטת', 'הזמינה', 'לא רלוונטי'].map((s) => [s, s]),
          l.stage,
        ) +
        F('next', 'לחזור ב', l.next, 'date') +
        Area('notes', 'הערות', l.notes),
      'lead',
      l.id ? { id: l.id } : {},
      '',
      'נשמר',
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
        Area('info', 'כתובת ושעות, כפי שיישלח ללקוחה', p.info),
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
  if (t.id === 'sf') return check(t, 'settings') && act('settings', d, 'ההגדרות נשמרו');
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
    if (await act(form.a, { ...d, ...form.extra }, form.done)) drop(fk);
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
const some = (L, one, many) => (L.length > 1 ? L.length + ' ' + many : L.length ? one + (L[0].name || L[0].email || L[0].phone) : '');
const refresh = (r, x) => {
  const pays = new Map(S.orders.map((o) => [o.id, o.pay])),
    ids = new Set(S.leads.map((l) => l.id)),
    orders = r.orders.filter((o) => !pays.has(o.id)),
    paid = r.orders.filter((o) => o.pay === 'paid' && pays.has(o.id) && pays.get(o.id) !== 'paid'),
    leads = r.leads.filter((l) => !ids.has(l.id) && !l.order);
  orders.forEach((o) => unseen.add(o.id));
  S = r;
  raw = x;
  /* בהגדרות יש טופס פתוח, ולכן המסך עצמו לא מצויר מחדש */
  if (tab !== 'settings') {
    const y = scrollY,
      find = document.activeElement?.id === 'find' ? document.activeElement.selectionStart : -1,
      open = !!$('m').querySelector('details[open]'),
      inner = $('m').querySelector('.one')?.scrollTop || 0;
    draw();
    if (inner) $('m').querySelector('.one')?.scrollTo(0, inner);
    if (find >= 0) $('find')?.setSelectionRange(find, find);
    if (open) $('m').querySelector('details')?.setAttribute('open', '');
    scrollTo(0, y);
  }
  const news = [
    some(orders, 'הזמנה חדשה: ', 'הזמנות חדשות'),
    some(paid, 'התקבל תשלום: ', 'תשלומים התקבלו'),
    some(leads, 'פנייה חדשה: ', 'פניות חדשות'),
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
