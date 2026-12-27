/* העלאת תמונות לתכנית אישית. הקישור: /photos/#<חתימה>.<מזהה ההזמנה>. עובד רק מול השרת החדש. #demo פותח הדגמה */
const SEND = '{{sendUrl}}',
  $ = (i) => document.getElementById(i);
let D = null,
  key = null,
  busy = false;
const local = new Map(); // תצוגה מיידית של מה שהועלה עכשיו, בלי להוריד שוב
const demo = {
  data: { name: 'רות', program: 'תכנית לדוגמה', day: '2030-02-10', by: '31/01/2030', open: true, done: false, text: '', keep: 60, max: 60, photos: [] },
  run(a, d) {
    if (a === 'add') this.data.photos = [...this.data.photos, d.id];
    if (a === 'remove') this.data.photos = this.data.photos.filter((x) => x !== d.id);
    if (a === 'done') this.data.done = true;
    return { ...this.data };
  },
};
const note = (s, bad) => {
  $('note').textContent = s;
  $('note').hidden = !s;
  $('note').classList.toggle('bad', !!bad);
};
const call = async (a, d) => {
  if (key.demo) return demo.run(a, d || {});
  const r = await (await fetch(SEND, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ type: 'api', fn: 'photos', args: [key, a || '', d || {}] }) })).json();
  if (r.status !== 'ok') throw Error('status');
  return JSON.parse(r.result);
};
/* הקובץ נשלח כמו שהוא, אחרי שורה אחת עם הפרטים. המזהה קבוע לכל תמונה, ולכן ניסיון חוזר לא מכפיל אותה */
const upload = async (id, big, thumb) => {
  if (key.demo) return demo.run('add', { id });
  const body = new Blob([JSON.stringify({ ...key, id, thumb }) + '\n', big], { type: 'text/plain' });
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(SEND + '/photo', { method: 'POST', body });
      if (!r.ok) throw Error('status');
      return await r.json();
    } catch (x) {
      if (i === 2) throw x;
      await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
    }
  }
};
/* הקטנה בדפדפן: חוסכת גלישה, ומוחקת מהתמונה את מקום הצילום ושאר הפרטים הנסתרים */
const shrink = async (f) => {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image();
    i.src = u;
    await i.decode();
    const draw = (max, q) => {
      const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)),
        c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(i.naturalWidth * k));
      c.height = Math.max(1, Math.round(i.naturalHeight * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(i, 0, 0, c.width, c.height);
      return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error('blob'))), 'image/jpeg', q));
    };
    const [big, small] = [await draw(2400, 0.88), await draw(320, 0.7)],
      bytes = new Uint8Array(await small.arrayBuffer());
    return { big, small, thumb: btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')) };
  } finally {
    URL.revokeObjectURL(u);
  }
};
const lock = (on) => {
  busy = on;
  $('file').disabled = on || !D || D.photos.length >= D.max;
  $('done').disabled = on || !D?.photos.length;
  $('grid').querySelectorAll('button').forEach((b) => (b.disabled = on));
};
const draw = () => {
  const n = D.photos.length,
    day = new Date(D.day + 'T12:00').toLocaleDateString('he-IL', { weekday: 'long' }) + ', ' + D.day.split('-').reverse().join('/');
  $('h').textContent = 'התמונות לתכנית האישית';
  $('s').textContent = D.program + ', ' + day;
  $('m').hidden = !D.open;
  if (!D.open) return note('התכנית כבר מוכנה, ואי אפשר לשנות את התמונות. לשאלות: {{phone}}');
  $('lead').textContent = (D.done ? 'קיבלנו, תודה! אפשר עדיין להוסיף תמונות או להחליף.' : `שלום ${D.name}, נשמח לקבל את התמונות עד ${D.by}.`) + ` אפשר לבחור כמה יחד, עד ${D.max}. הסדר כאן הוא הסדר שבו נקבל אותן.`;
  $('pick').textContent = n ? 'הוספת תמונות' : 'בחירת תמונות';
  $('done').textContent = D.done ? 'עדכנתי, אפשר להמשיך' : 'סיימתי, אפשר להתחיל לערוך';
  $('keep').textContent = `התמונות משמשות רק להכנת התכנית, ונמחקות אצלנו ${D.keep} ימים אחרי האירוע.`;
  $('grid').replaceChildren(
    ...D.photos.map((id, i) => {
      const li = document.createElement('li'),
        img = new Image(),
        s = document.createElement('span'),
        b = document.createElement('button');
      img.loading = 'lazy';
      img.alt = 'תמונה ' + (i + 1);
      img.src = local.get(id) || SEND + '/photos/' + D.gallery + id + '.t.jpg';
      s.textContent = i + 1;
      b.type = 'button';
      b.dataset.id = id;
      b.setAttribute('aria-label', 'הסרת תמונה ' + (i + 1));
      b.innerHTML = '<i aria-hidden="true">×</i>';
      li.append(img, s, b);
      return li;
    }),
  );
  lock(false);
};
/* שגיאה מהשרת מוצגת, והדף ממשיך לעבוד. קישור שבוטל סוגר את הדף */
const take = (r) => {
  if (!r.photos) {
    D = null;
    $('m').hidden = true;
    $('h').textContent = 'אי אפשר לפתוח את הדף';
    $('s').textContent = '';
    note(r.error, true);
    return false;
  }
  D = r;
  draw();
  if (r.error) note(r.error, true);
  return !r.error;
};
const go = async (a, d, done) => {
  if (busy || !key) return;
  lock(true);
  try {
    if (take(await call(a, d)) && done) note(done);
  } catch (x) {
    if (D) note('אין תקשורת כרגע. אפשר לנסות שוב בעוד רגע.', true);
    else {
      $('h').textContent = 'לא הצלחנו לטעון את הדף';
      note('כדאי לבדוק את החיבור לאינטרנט ולרענן.', true);
    }
  }
  lock(false);
};
$('file').onchange = async () => {
  const L = [...$('file').files],
    fail = [];
  $('file').value = '';
  if (!L.length || busy) return;
  const room = D.max - D.photos.length,
    list = L.slice(0, room);
  lock(true);
  $('bar').hidden = false;
  for (const [i, f] of list.entries()) {
    note(`מעלים תמונה ${i + 1} מתוך ${list.length}. לא לסגור את הדף.`);
    $('bar').value = i / list.length;
    try {
      const x = await shrink(f),
        id = crypto.randomUUID();
      local.set(id, URL.createObjectURL(x.small));
      const ok = take(await upload(id, x.big, x.thumb));
      if (!D) return ($('bar').hidden = true);
      if (!ok) fail.push(f.name);
      lock(true);
    } catch (x) {
      fail.push(f.name);
    }
  }
  $('bar').hidden = true;
  lock(false);
  const over = L.length > room ? ` נבחרו יותר מדי תמונות, ולכן ${L.length - room} האחרונות לא הועלו.` : '';
  if (fail.length) note('לא עלו: ' + fail.join(', ') + '. אפשר לנסות שוב, או לשמור אותן כ-JPG.' + over, true);
  else note('כל התמונות עלו. בסיום לוחצים על הכפתור למטה.' + over, !!over);
};
$('grid').onclick = (x) => {
  const b = x.target.closest('button');
  if (b && confirm('להסיר את התמונה?')) go('remove', { id: b.dataset.id }, 'התמונה הוסרה.');
};
$('done').onclick = () => go('done', { text: $('text').value }, 'קיבלנו, תודה! התכנית תישלח אלייך במייל כשתהיה מוכנה.');
/* הטקסט נשמר במכשיר בזמן הכתיבה, ובשרת רק בלחיצה על הסיום */
const store = (v) => {
  try {
    const k = 'text:' + key.o;
    if (v === undefined) return localStorage.getItem(k);
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  } catch (e) {}
};
$('text').oninput = () => key.demo || store($('text').value);
addEventListener('beforeunload', (x) => busy && D && x.preventDefault());
const start = async () => {
  const [s, o] = location.hash.slice(1).split('.');
  key = s === 'demo' ? { demo: true } : s && o ? { s, o } : null;
  D = null;
  $('m').hidden = true;
  if (!key) {
    $('h').textContent = 'הקישור לא שלם';
    return note('כדאי לפתוח שוב את הקישור מהמייל, או להתקשר: {{phone}}', true);
  }
  note('');
  await go();
  if (D) $('text').value = (!key.demo && store()) || D.text;
};
addEventListener('hashchange', start);
start();
