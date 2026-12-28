/* הדגמה: הכול קורה בדפדפן, עם נתונים בדויים */
const demo = (() => {
  const day = (n) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    },
    il = (d) => d.split('-').reverse().join('/'),
    ago = (h) => Date.now() - h * 36e5;
  const programs = {
    keter: { name: 'אל הכתר', price: 420 },
    shia: { name: 'שעת השיא', price: 420 },
    shia2: { name: 'שעת השיא + נאום ותמונות אישיות', price: 620, personal: true },
    zehut: { name: 'זכו(כי)ת מגדלת', price: 420 },
    zehut2: { name: 'זכו(כי)ת מגדלת + תמונות אישיות', price: 720, personal: true },
  };
  let n = 0;
  const O = (name, key, d, spot, pay, content, onki, unit, at, x) => ({
    id: 'demo-' + ++n,
    name,
    key,
    day: day(d + [0, 0, 0, 0, 0, 2, 1][new Date(day(d) + 'T12:00').getDay()]),
    spot,
    pay,
    content,
    onki,
    unit,
    at: ago(at),
    sum: programs[key].price,
    program: programs[key].name,
    personal: !!programs[key].personal,
    phone: '05055501' + String(n).padStart(2, '0'),
    phone2: '',
    email: 'demo' + n + '@example.com',
    street: 'הדוגמה ' + n,
    city: spot.split(' (')[0],
    from: '',
    notes: '',
    file: '',
    folder: '',
    reason: '',
    link: 'https:/' + '/example.com/',
    ...x,
  });
  const orders = [
    O('רחל לוי', 'keter', 5, 'בני ברק', 'reported', '', '', '', 20),
    O('שרה כהן', 'shia2', 9, 'ביתר', 'paid', 'ממתין לתמונות', '', 'א5', 150),
    O('מרים פרץ', 'zehut', 3, 'אלעד', 'paid', 'נשלח', '', 'א4', 200),
    O('חנה ביטון', 'keter', -8, 'בני ברק', 'paid', 'נשלח', 'אצל הלקוחה', 'א1', 400),
    O('אסתר מזרחי', 'shia', 20, 'בית שמש', 'waiting', '', '', '', 90),
    O('לאה גולן', 'zehut2', 12, 'בני ברק', 'paid', 'בעריכה', '', 'א2', 260),
    O('תמר שגב', 'shia', -9, 'אלעד', 'paid', 'נשלח', 'הוחזר', 'א4', 500),
  ];
  const who = ['נעמה', 'רבקה', 'דבורה', 'יעל', 'מיכל', 'שולמית', 'אפרת', 'הדסה'],
    src = ['מפה לאוזן', 'מפה לאוזן', 'מקומון', 'עיתון', 'מפה לאוזן', 'מיילים', ''],
    spots = ['בני ברק', 'ירושלים (הר נוף)', 'בית שמש', 'אלעד', 'ביתר'],
    kinds = ['keter', 'shia', 'keter', 'zehut', 'shia2', 'keter', 'shia', 'zehut2'];
  [2, 4, 3, 5, 4, 6, 5, 7, 6, 8, 7, 3].forEach((c, m) => {
    for (let i = 0; i < c; i++) {
      const back = (11 - m) * 30 + 3 + i * 3,
        o = O(
          who[(m * 3 + i) % 8] + ' (לדוגמה)',
          kinds[(m + i * 3) % 8],
          -back + 12 > -6 ? -back - 8 : -back + 12,
          spots[(m + i) % 5],
          'paid',
          'נשלח',
          'הוחזר',
          '',
          back * 24 + 20,
          { from: src[(m * 2 + i) % 7] },
        );
      orders.push(o);
    }
  });
  /* לקוחה חוזרת, לכרטיס הלקוחה */
  const { name, phone, email, street, city } = orders[2];
  Object.assign(orders[26], { name, phone, email, street, city });
  orders.forEach((o, i) => {
    if (o.pay === 'paid') o.paidAt = o.at + 36e5;
    if (i < 7) o.from = src[i];
  });
  const points = ['ירושלים (הר נוף)', 'בני ברק', 'בית שמש', 'קריית ספר', 'ביתר', 'אלעד', 'נתיבות', 'אחיסמך'].map((name, i) => ({
    id: 'p' + i,
    name,
    rep: ['', 'דינה', '', '', 'יהודית', 'פנינה', '', ''][i],
    phone: i === 1 || i === 4 || i === 5 ? '050555020' + i : '',
    email: i === 1 || i === 5 ? 'rep' + i + '@example.com' : '',
    info: i === 1 ? 'רחוב הדוגמה 5, בערב' : '',
    active: 'כן',
    ver: '',
    link: 'https:/' + '/example.com/',
  }));
  const units = [
    ['א1', 'בני ברק', 'keter'],
    ['א2', 'בני ברק', 'shia,zehut'],
    ['א3', 'בני ברק', 'keter,shia,zehut'],
    ['א4', 'אלעד', 'shia,zehut'],
    ['א5', 'ביתר', 'keter,shia,zehut'],
  ].map(([id, point, programs]) => ({ id, point, programs, state: 'תקין', notes: '' }));
  const L = (id, name, phone, email, source, program, stage, x) => ({
    id,
    name,
    phone,
    email,
    source,
    program,
    stage,
    at: ago(50),
    day: '',
    next: '',
    consent: '',
    notes: '',
    order: '',
    ...x,
  });
  const leads = [
    L('l1', '', '', 'demo20@example.com', 'תקציר מהדף', 'אל הכתר', 'חדשה'),
    L('l2', 'רחל לוי', '0505550101', 'demo1@example.com', 'טריילר מהדף', 'אל הכתר', 'הזמינה', { order: 'demo-1' }),
    L('l4', 'מלכה דיין', '', 'demo21@example.com', 'טריילר מהדף', 'שעת השיא', 'חדשה', { consent: 'כן', at: ago(30) }),
    L('l3', 'יעל אדלר', '0505550230', '', 'טלפון', 'שעת השיא', 'מתלבטת', { next: day(0), notes: 'רוצה להתייעץ עם המשפחה' }),
  ];
  orders.slice(7).forEach((o, i) => {
    if (i % 2)
      leads.unshift(
        L('h' + i, o.name, o.phone, o.email, 'טריילר מהדף', o.program, 'הזמינה', { order: o.id, at: o.at - 48 * 36e5 }),
      );
    if (i % 3 === 0)
      leads.unshift(L('g' + i, '', '', 'demo-g' + i + '@example.com', 'תקציר מהדף', 'שעת השיא', 'חדשה', { at: o.at }));
  });
  const K = (id, h, from, to, level, text, state, reply) => ({ id, at: ago(h), from, to, level, text, state, reply, doneAt: reply ? ago(h - 2) : 0, doneBy: '' });
  const asks = [
    K('k1', 1, 'p1', 'מילכה', 'דחופה מאוד', 'לקוחה מחכה אצלי והאונקי לא נפתח.', 'פתוחה', ''),
    K('k2', 20, 'p4', 'מילכה', 'רגילה', 'אפשר לקבל עוד אונקי אחד לחודש הבא?', 'פתוחה', ''),
    K('k3', 5, 'p5', 'p1', 'דחופה', 'יש אצלך אונקי פנוי של "שעת השיא" ליום שלישי?', 'פתוחה', ''),
    K('k4', 70, 'p1', 'מילכה', 'רגילה', 'מתי מגיעים האונקים החדשים?', 'טופלה', 'ביום ראשון בבוקר.'),
  ];
  const nm = (id) => {
    const p = points.find((p) => p.id === id);
    return p ? [p.rep, p.name].filter(Boolean).join(', ') : id;
  };
  const log = [
    [ago(149), 'SUMIT', 'demo-2', 'התשלום אושר'],
    [ago(199), 'SUMIT', 'demo-3', 'התשלום אושר'],
    [ago(199), 'SUMIT', 'demo-3', 'הקבצים נשלחו'],
    [ago(180), 'נציגה: דינה', 'demo-4', 'אונקי: אצל הלקוחה'],
    [ago(60), 'הלקוחה', 'demo-6', 'העלתה 14 תמונות'],
  ];
  orders.slice(7).forEach((o, i) => {
    if (i % 4 === 0) log.push([o.paidAt - 9e5, 'מזכירה', o.id, 'שינוי: טלפון']);
    if (o.personal) log.push([o.paidAt + 18e5, 'מזכירה', o.id, 'שינוי: קובץ אישי']);
    log.push(
      [o.paidAt, 'SUMIT', o.id, 'התשלום אושר'],
      [o.paidAt, 'SUMIT', o.id, 'הקבצים נשלחו'],
      [o.paidAt + 36e5, 'נציגה: לדוגמה', o.id, 'אונקי: הוחזר'],
    );
  });
  log.sort((a, b) => a[0] - b[0]);
  const settings = [
    ['users', '', 'מיילים של מי שמורשות להיכנס, מופרדים בפסיק'],
    ['before', '2', 'כמה ימים לפני האירוע האונקי תפוס'],
    ['after', '1', 'כמה ימים אחרי האירוע האונקי תפוס'],
    ['photoDays', '10', 'כמה ימים לפני האירוע צריך את התמונות'],
    ['remind', 'כן', 'תזכורות אוטומטיות ללקוחות'],
    ['digest', 'כן', 'מייל בוקר, רק כשיש חריגים'],
    ...Object.keys(programs).map((k) => ['price_' + k, String(programs[k].price), 'מחיר: ' + programs[k].name]),
    ['trailer', 'כן', 'טריילר בדף הנחיתה'],
    ['trailer_netfree', 'כמו כולן', 'טריילר לגולשות בנטפרי'],
    ['summary', 'כן', 'תקציר מורחב בדף הנחיתה'],
    ['summary_netfree', 'כמו כולן', 'תקציר מורחב לגולשות בנטפרי'],
    ['mails', '', 'נוסחי המיילים'],
  ];
  const get = (id) => orders.find((o) => o.id === id),
    note = (id, t) => log.push([Date.now(), 'הדגמה', id, t]),
    gap = (d) => Math.round((new Date(d + 'T12:00') - new Date(day(0) + 'T12:00')) / 864e5);
  const assign = (o) => {
    const base = o.key.replace('2', ''),
      busy = orders
        .filter((x) => x !== o && x.unit && x.pay === 'paid' && x.onki !== 'הוחזר' && Math.abs(gap(x.day) - gap(o.day)) <= 3)
        .map((x) => x.unit);
    o.unit =
      units.find((u) => u.point === o.spot && u.state === 'תקין' && u.programs.split(',').includes(base) && !busy.includes(u.id))
        ?.id || '';
  };
  const save = (list, d, make) => {
    const x = list.find((x) => x.id === d.id);
    x ? Object.assign(x, d) : list.push({ ...make(), ...d });
  };
  const act = {
    approve: (d) => {
      const o = get(d.id);
      o.pay = 'paid';
      assign(o);
      o.content = o.personal ? 'ממתין לתמונות' : 'נשלח';
      note(o.id, 'התשלום אושר');
      if (!o.personal) note(o.id, 'הקבצים נשלחו');
    },
    send: (d) => {
      const o = get(d.id);
      o.content = 'נשלח';
      note(o.id, 'הקבצים נשלחו');
    },
    content: (d) => {
      get(d.id).content = d.value;
      note(d.id, 'תוכן: ' + d.value);
    },
    onki: (d) => {
      get(d.id).onki = d.value;
      note(d.id, d.value ? 'אונקי: ' + d.value : 'סימון האונקי בוטל');
    },
    rep: (d) => note(d.id, 'נשלח מייל לנציגה'),
    mail: (d) => note(d.kind === 'order' ? d.id : '', 'נשלח מייל: ' + d.subject),
    cancel: (d) => {
      if (!d.reason.trim()) throw Error('חסרה סיבת ביטול');
      Object.assign(get(d.id), { pay: 'cancelled', reason: d.reason, unit: '' });
      note(d.id, 'ההזמנה בוטלה: ' + d.reason);
    },
    order: (d) => {
      if (!d.name || !d.day || !d.spot || !/^0\d{8,9}$/.test(d.phone.replace(/[\s-]/g, '')))
        throw Error('חסרים שם, טלפון תקין, תאריך או נקודה');
      const o = get(d.id) || O('', d.key, 0, d.spot, 'waiting', '', '', '', 0),
        was = o.day + o.spot + o.key;
      if (!d.id) orders.push(o);
      const id = o.id;
      Object.assign(o, d, { id, sum: +d.sum, program: programs[d.key].name, personal: !!programs[d.key].personal });
      if (o.pay === 'paid' && !o.onki && was !== o.day + o.spot + o.key) assign(o);
      note(id, d.id ? 'ההזמנה עודכנה' : 'ההזמנה נוספה ידנית');
      leads
        .filter((l) => (l.phone && l.phone === o.phone) || (l.email && l.email === o.email))
        .forEach((l) => {
          l.stage = 'הזמינה';
          l.order = id;
        });
    },
    lead: (d) => {
      if (!d.name && !d.phone && !d.email) throw Error('צריך שם, טלפון או מייל');
      save(leads, d, () => L('l' + Date.now(), '', '', '', '', '', '', { at: Date.now() }));
    },
    point: (d) => {
      if (!d.id && !d.name) throw Error('חסר שם נקודה');
      save(points, d, () => ({ id: 'p' + Date.now(), active: 'כן', ver: '', link: 'https:/' + '/example.com/' }));
    },
    relink: (d) => {
      const p = points.find((p) => p.id === d.id);
      p.ver = String(Date.now());
      p.link = 'https:/' + '/example.com/?' + p.ver;
      note('', 'הוחלף הקישור האישי של ' + p.rep);
    },
    unit: (d) => {
      if (!d.programs) throw Error('צריך לבחור לפחות תכנית אחת');
      if (d.id) return save(units, d);
      for (let i = 0; i < Math.min(20, +d.count || 1); i++)
        units.push({ id: 'א' + (units.length + 1), point: d.point, programs: d.programs, notes: d.notes, state: 'תקין' });
    },
    askDone: (d) => Object.assign(asks.find((k) => k.id === d.id), { state: 'טופלה', reply: d.reply, doneAt: Date.now() }),
    fixed: (d) =>
      Object.assign(
        units.find((u) => u.id === d.id),
        { state: 'תקין', notes: '' },
      ),
    settings: (d) =>
      settings.forEach((s) => {
        if (s[0] in d) s[1] = d[s[0]];
        if (s[0].startsWith('price_')) programs[s[0].slice(6)].price = +s[1];
      }),
  };
  const tasks = () => {
    const J = [],
      add = (o, hot, text, act, label) => J.push({ id: o.id, name: o.name || o.phone, hot, text, act, label });
    orders.forEach((o) => {
      const g = gap(o.day),
        d = il(o.day);
      if (o.pay === 'reported') add(o, true, 'דיווחה על העברה, לאמת בבנק, ' + o.sum + ' ₪', 'approve', 'התשלום התקבל');
      if (o.pay === 'waiting' && Date.now() - o.at > 72 * 36e5)
        add(o, false, 'לא שילמה גם אחרי תזכורת. אירוע ב-' + d, 'open', 'לכרטיס');
      if (o.pay !== 'paid') return;
      if (o.content === 'ממתין לתמונות' && g <= 10) add(o, true, 'עוד לא העלתה תמונות. אירוע ב-' + d, 'open', 'לכרטיס');
      if (o.content === 'בעריכה') add(o, g <= 5, 'התמונות הגיעו, לערוך ולשלוח. אירוע ב-' + d, 'open', 'לכרטיס');
      if (!o.unit && g >= 0 && units.some((u) => u.point === o.spot))
        add(o, true, 'אין אונקי פנוי ב' + o.spot + ' ל-' + d, 'open', 'לכרטיס');
      if (o.onki !== 'הוחזר' && g < -3) add(o, true, 'האונקי לא חזר ל' + o.spot + '. האירוע היה ב-' + d, 'back', 'האונקי חזר');
    });
    asks
      .filter((k) => k.to === 'מילכה' && k.state === 'פתוחה')
      .forEach((k) => add({ id: k.id, name: nm(k.from) }, ['רגילה', 'דחופה', 'דחופה מאוד'].indexOf(k.level), 'פנייה ' + k.level + ': ' + k.text, 'ask', 'מענה'));
    units
      .filter((u) => u.state !== 'תקין')
      .forEach((u) => add({ id: u.id, name: 'אונקי ' + u.id }, false, 'תקלה ב' + u.point, 'unit', 'תוקן'));
    leads
      .filter((l) => !['הזמינה', 'לא רלוונטי'].includes(l.stage) && l.next && l.next <= day(0))
      .forEach((l) => add(l, false, 'לחזור אליה, ' + l.phone + '. ' + l.notes, 'lead', 'לכרטיס'));
    return J.sort((a, b) => b.hot - a.hot);
  };
  return (t, a, d) => {
    let error = '';
    if (a)
      try {
        act[a](d || {});
      } catch (x) {
        error = x.message;
      }
    return JSON.stringify({
      error,
      who: 'הדגמה, נתונים בדויים',
      owner: true,
      today: day(0),
      test: true,
      mail: true,
      sumit: false,
      tasks: tasks(),
      orders,
      leads,
      asks: asks.map((k) => ({ ...k, fromName: nm(k.from), toName: nm(k.to), phone: points.find((p) => p.id === k.from)?.phone || '' })),
      units,
      points,
      log,
      programs,
      settings,
    });
  };
})();
