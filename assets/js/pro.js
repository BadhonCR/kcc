// হাজিরা, ম্যানেজ, ফান্ড ও রিপোর্ট পাতা
const EXPENSE_TYPES = ['রুম ভাড়া', 'বিদ্যুৎ বিল', 'পানি বিল', 'ইন্টারনেট বিল', 'স্টেশনারি', 'মেরামত ও আসবাব', 'অন্যান্য'];
const SALARY = 'শিক্ষক বেতন';
FIELDS.Expenses[1][2] = [SALARY, ...EXPENSE_TYPES, 'ভাড়া', 'বিল'];

const day = v => String(v || '').slice(0, 10);
const taka = n => '৳' + Number(n).toLocaleString('bn-BD');
const thisMonth = () => MONTHS[Number(today().slice(5, 7)) - 1];
const stats = items => `<div class="stats">${items.map(([t, v]) => `<div><strong>${v}</strong><span>${t}</span></div>`).join('')}</div>`;
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const pick = (name, label, items, chosen = '', attrs = '') => `<label class="field">${label}<select name="${name}" ${attrs}>${items.map(([v, t]) => option(v, t, chosen)).join('')}</select></label>`;
const field = (name, label, value = '', attrs = '') => `<label class="field">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const student = id => D.Students.find(s => same(s.Student_ID, id));
const same = (a, b) => String(a).trim().toUpperCase() === String(b).trim().toUpperCase();
const active = x => x.Status !== 'Inactive';
const classOptions = () => [['', 'সব শ্রেণি'], ...CLASSES.map((c, i) => [i + 1, c + ' শ্রেণি'])];
const batchOptions = cls => [['', 'সব ব্যাচ'], ...[...new Set(D.Batches.filter(b => !cls || Number(b.Class) === Number(cls)).map(b => String(b.Batch_Name)))].map(b => [b, b])];
const inGroup = (s, cls, batch) => (!cls || Number(s.Class) === Number(cls)) && (!batch || String(s.Batch_Name) === batch);
// শ্রেণি বদলালে ব্যাচের তালিকাও বদলায়
const syncBatch = (f, e) => { if (e.target.name === 'cls') f.elements.batch.innerHTML = batchOptions(e.target.value).map(([v, t]) => option(v, t)).join(''); };

function segments(items, current, onPick) {
  const nav = el('div', 'segments', items.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === current}">${t}</button>`).join(''));
  nav.onclick = e => { if (e.target.dataset.k) onPick(e.target.dataset.k); };
  return nav;
}

function csv(name, heads, rows) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const a = el('a', '');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [heads, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `${name}-${today()}.csv`;
  document.body.append(a); a.click(); a.remove();
}
function printReport(title, heads, rows) {
  document.querySelector('#printArea')?.remove();
  const box = el('div', '', `<h2>${esc(CONFIG.CENTER_NAME)}</h2><h3>${esc(title)}</h3>${table(heads, rows.map(r => r.map(esc)))}`);
  box.id = 'printArea'; document.body.append(box); print();
}

/* হাজিরা */
const att = { tab: 'take', cls: '', batch: '', date: '' };
const classOf = a => student(a.Student_ID)?.Class || D.Batches.find(b => String(b.Batch_Name) === String(a.Batch_Name))?.Class;

function takeAttendance(box) {
  const f = el('form', 'stack', `<div class="card form">${field('date', 'তারিখ', att.date || today(), 'type="date" required')}${pick('cls', 'শ্রেণি', classOptions(), att.cls)}${pick('batch', 'ব্যাচ', batchOptions(att.cls), att.batch)}</div><div></div>`);
  const out = f.children[1];
  let list = [];
  const count = () => { const n = out.querySelectorAll('input:checked').length; out.querySelector('.tally').textContent = `উপস্থিত ${bn(n)} · অনুপস্থিত ${bn(list.length - n)}`; };
  const show = () => {
    const { date, cls, batch } = f.elements;
    Object.assign(att, { date: date.value, cls: cls.value, batch: batch.value });
    if (!att.cls && !att.batch) return out.innerHTML = '<p class="empty">শ্রেণি বা ব্যাচ বাছাই করুন</p>';
    list = D.Students.filter(s => active(s) && inGroup(s, att.cls, att.batch));
    if (!list.length) return out.innerHTML = '<p class="empty">কোনো শিক্ষার্থী নেই</p>';
    const old = new Map(D.Attendance.filter(a => day(a.Date) === att.date).map(a => [String(a.Student_ID), a.Status]));
    out.innerHTML = `${list.some(s => old.has(String(s.Student_ID))) ? '<p class="badge warning">এই দিনের হাজিরা নেওয়া আছে, সংশোধন করতে পারবেন</p>' : ''}
      <div class="actions"><button type="button" class="btn btn-sm btn-outline" data-all="1">সবাই উপস্থিত</button><button type="button" class="btn btn-sm btn-outline" data-all="">সবাই অনুপস্থিত</button></div>
      <div class="roll">${list.map((s, i) => `<label><span><b>${esc(s.Name)}</b><small>${esc(s.Student_ID)} · ${esc(s.Batch_Name)}</small></span><input type="checkbox" name="m${i}" ${old.get(String(s.Student_ID)) === 'Absent' ? '' : 'checked'}><i></i></label>`).join('')}</div>
      <div class="savebar"><strong class="tally"></strong><button class="btn">হাজিরা সংরক্ষণ</button></div>`;
    count();
  };
  f.onchange = e => { syncBatch(f, e); e.target.name?.startsWith('m') ? count() : show(); };
  out.onclick = e => { const all = e.target.dataset.all; if (all === undefined) return; out.querySelectorAll('input').forEach(x => x.checked = !!all); count(); };
  f.onsubmit = e => {
    e.preventDefault();
    const items = list.map((s, i) => ({ Date: att.date, Batch_Name: s.Batch_Name, Student_ID: s.Student_ID, Name: s.Name, Status: f.elements['m' + i].checked ? 'Present' : 'Absent' }));
    const b = out.querySelector('.savebar button'); b.disabled = true;
    call('bulk', { sheet: 'Attendance', items }).then(load).then(() => toast('হাজিরা সংরক্ষণ হয়েছে'), err => { toast(err.message, true); b.disabled = false; });
  };
  show();

  const sessions = {};
  D.Attendance.forEach(a => (sessions[day(a.Date) + '|' + a.Batch_Name] ||= []).push(a));
  const recent = Object.keys(sessions).sort().reverse().slice(0, 6).map(k => {
    const rows = sessions[k], [date, batch] = k.split('|'), absent = rows.filter(a => a.Status !== 'Present');
    return [esc(dateText(date)), esc(batch), bn(rows.length - absent.length) + ' / ' + bn(rows.length), absent.map(a => esc(a.Name)).join(', ') || 'কেউ না'];
  });
  box.append(f, el('section', '', '<h2>সর্বশেষ নেওয়া হাজিরা</h2>' + table(['তারিখ', 'ব্যাচ', 'উপস্থিত', 'অনুপস্থিত'], recent)));
}

function attendanceReport(box) {
  const f = el('form', 'card form', `${pick('cls', 'শ্রেণি', classOptions())}${pick('batch', 'ব্যাচ', batchOptions(''))}${field('from', 'থেকে', today().slice(0, 8) + '01', 'type="date"')}${field('to', 'পর্যন্ত', today(), 'type="date"')}`);
  const out = el('div', 'stack');
  const show = () => {
    const v = Object.fromEntries(new FormData(f)), by = new Map(), dates = new Set();
    D.Attendance.filter(a => (!v.from || day(a.Date) >= v.from) && (!v.to || day(a.Date) <= v.to) && (!v.cls || Number(classOf(a)) === Number(v.cls)) && (!v.batch || String(a.Batch_Name) === v.batch)).forEach(a => {
      const r = by.get(String(a.Student_ID)) || by.set(String(a.Student_ID), [a.Student_ID, a.Name, a.Batch_Name, 0, 0]).get(String(a.Student_ID));
      r[a.Status === 'Present' ? 3 : 4]++; dates.add(day(a.Date));
    });
    const rows = [...by.values()].map(r => [...r, Math.round(r[3] / (r[3] + r[4]) * 100) + '%']);
    const p = rows.reduce((t, r) => t + r[3], 0), total = rows.reduce((t, r) => t + r[3] + r[4], 0);
    const heads = ['আইডি', 'নাম', 'ব্যাচ', 'উপস্থিত', 'অনুপস্থিত', 'হার'];
    out.innerHTML = stats([['ক্লাসের দিন', bn(dates.size)], ['শিক্ষার্থী', bn(rows.length)], ['গড় উপস্থিতি', total ? bn(Math.round(p / total * 100)) + '%' : '—']])
      + '<div class="actions"><button class="btn" data-do="csv">CSV ডাউনলোড</button><button class="btn btn-outline" data-do="print">প্রিন্ট / PDF</button></div>' + table(heads, rows.map(r => r.map(esc)));
    out.onclick = e => {
      if (e.target.dataset.do === 'csv') csv('attendance', heads, rows);
      if (e.target.dataset.do === 'print') printReport(`হাজিরা রিপোর্ট (${v.from} থেকে ${v.to})`, heads, rows);
    };
  };
  f.onchange = e => { syncBatch(f, e); show(); };
  f.onsubmit = e => e.preventDefault();
  box.append(f, out); show();
}

/* ফান্ড */
let moneyTab = 'fee', period = 'month';
const seen = [today(), today().slice(0, 7), today().slice(0, 4)];

function recentList(box, form, sheet, list, heads, row) {
  const wrap = el('section', '', `<h2>সাম্প্রতিক এন্ট্রি</h2>` + table([...heads, ''], list.slice(-15).reverse().map(x => [...row(x).map(esc), `<button type="button" class="btn btn-sm btn-outline" data-row="${x._row}">সংশোধন</button>`])));
  wrap.onclick = e => {
    const rec = list.find(x => x._row == e.target.dataset.row); if (!rec) return;
    const edit = editor(sheet, rec); form.replaceWith(edit); form = edit; edit.scrollIntoView();
  };
  box.append(form, wrap);
}
function saveForm(f, sheet, build) {
  f.onsubmit = e => { e.preventDefault(); const data = build(Object.fromEntries(new FormData(f))); if (data) send(f, 'save', { sheet, data }); };
}

const MONEY = {
  fee(box) {
    const people = (cls, batch) => [['', 'শিক্ষার্থী বাছাই করুন'], ...D.Students.filter(s => active(s) && inGroup(s, cls, batch)).map(s => [s.Student_ID, `${s.Name} (${s.Student_ID})`])];
    const f = el('form', 'card form', `<h2 class="full">টিউশন ফি গ্রহণ</h2>${pick('cls', 'শ্রেণি', classOptions())}${pick('batch', 'ব্যাচ', batchOptions(''))}${pick('who', 'শিক্ষার্থী', people())}
      ${field('Student_ID', 'অথবা শিক্ষার্থী আইডি লিখুন', '', 'placeholder="KC27-0001" autocapitalize="characters" required')}${field('Name', 'শিক্ষার্থীর নাম', '', 'readonly required')}
      ${pick('Fee_Type', 'ধরন', FIELDS.Fees[5][2].map(x => [x, x]))}${pick('Month', 'মাস', MONTHS.map(x => [x, x]), thisMonth())}${field('Amount', 'টাকা', '', 'type="number" min="1" inputmode="numeric" required')}
      ${field('Payment_Date', 'তারিখ', today(), 'type="date" required')}${field('Note', 'মন্তব্য')}<p class="full muted" role="status"></p><button class="btn full">ফি গ্রহণ করুন</button>`);
    const v = f.elements;
    const paid = () => D.Fees.filter(x => same(x.Student_ID, v.Student_ID.value) && x.Month === v.Month.value && x.Fee_Type === v.Fee_Type.value);
    const fill = () => {
      const s = student(v.Student_ID.value);
      v.Name.value = s ? s.Name : '';
      if (s && v.Fee_Type.value === 'মাসিক বেতন') v.Amount.value = s.Monthly_Fee || '';
      f.querySelector('[role=status]').textContent = s && paid().length ? `${v.Month.value} মাসে আগে ${taka(sum(paid()))} নেওয়া হয়েছে` : '';
    };
    f.oninput = e => { if (e.target.name === 'Student_ID') { v.who.value = student(e.target.value)?.Student_ID || ''; fill(); } };
    f.onchange = e => {
      const n = e.target.name;
      syncBatch(f, e);
      if (n === 'cls' || n === 'batch') { v.who.innerHTML = people(v.cls.value, v.batch.value).map(([a, t]) => option(a, t)).join(''); v.Student_ID.value = ''; fill(); }
      if (n === 'who') { v.Student_ID.value = v.who.value; fill(); }
      if (n === 'Month' || n === 'Fee_Type') fill();
    };
    saveForm(f, 'Fees', d => {
      const s = student(d.Student_ID);
      if (!s) return toast('এই আইডির শিক্ষার্থী নেই', true);
      delete d.cls; delete d.batch; delete d.who;
      return { ...d, Student_ID: s.Student_ID, Receipt_No: 'R-' + Date.now().toString().slice(-9) };
    });
    recentList(box, f, 'Fees', D.Fees, ['তারিখ', 'নাম', 'মাস', 'টাকা', 'রশিদ'], x => [day(x.Payment_Date), x.Name, x.Month, x.Amount, x.Receipt_No]);
  },
  salary(box) {
    const teachers = D.Teachers.filter(active);
    const find = id => teachers.find(t => same(t.Teacher_ID, id));
    const f = el('form', 'card form', `<h2 class="full">টিচার পেমেন্ট</h2>${pick('who', 'শিক্ষক', [['', 'শিক্ষক বাছাই করুন'], ...teachers.map(t => [t.Teacher_ID, t.Name])])}
      ${field('Teacher_ID', 'অথবা শিক্ষক আইডি লিখুন', '', 'placeholder="TCH-01" required')}${pick('Month', 'কোন মাসের', MONTHS.map(x => [x, x]), thisMonth())}${field('Amount', 'টাকা', '', 'type="number" min="1" inputmode="numeric" required')}
      ${field('Date', 'তারিখ', today(), 'type="date" required')}${field('Description', 'বিবরণ')}<p class="full muted" role="status"></p><button class="btn full">পেমেন্ট সংরক্ষণ</button>`);
    const v = f.elements;
    const note = () => {
      const t = find(v.Teacher_ID.value), done = D.Expenses.filter(x => x.Category === SALARY && same(x.Teacher_ID, v.Teacher_ID.value) && x.Month === v.Month.value);
      f.querySelector('[role=status]').textContent = t ? `${t.Name}: ${v.Month.value} মাসে দেওয়া হয়েছে ${taka(sum(done))}` : '';
    };
    f.oninput = e => { if (e.target.name === 'Teacher_ID') { v.who.value = find(e.target.value)?.Teacher_ID || ''; note(); } };
    f.onchange = e => { if (e.target.name === 'who') v.Teacher_ID.value = v.who.value; note(); };
    saveForm(f, 'Expenses', d => {
      const t = find(d.Teacher_ID);
      if (!t) return toast('এই আইডির শিক্ষক নেই', true);
      delete d.who;
      return { ...d, Teacher_ID: t.Teacher_ID, Category: SALARY, Description: d.Description || t.Name };
    });
    recentList(box, f, 'Expenses', D.Expenses.filter(x => x.Category === SALARY), ['তারিখ', 'শিক্ষক', 'মাস', 'টাকা'], x => [day(x.Date), D.Teachers.find(t => same(t.Teacher_ID, x.Teacher_ID))?.Name || x.Teacher_ID, x.Month, x.Amount]);
  },
  other(box) {
    const f = el('form', 'card form', `<h2 class="full">অন্যান্য ব্যয়</h2>${pick('Category', 'খাত', EXPENSE_TYPES.map(x => [x, x]))}${pick('Month', 'কোন মাসের', MONTHS.map(x => [x, x]), thisMonth())}
      ${field('Amount', 'টাকা', '', 'type="number" min="1" inputmode="numeric" required')}${field('Date', 'তারিখ', today(), 'type="date" required')}${field('Description', 'বিবরণ')}<button class="btn full">ব্যয় সংরক্ষণ</button>`);
    saveForm(f, 'Expenses', d => d);
    recentList(box, f, 'Expenses', D.Expenses.filter(x => x.Category !== SALARY), ['তারিখ', 'খাত', 'বিবরণ', 'টাকা'], x => [day(x.Date), x.Category, x.Description, x.Amount]);
  },
  ledger(box) {
    const n = { day: 10, month: 7, year: 4 }[period], map = {};
    const add = (list, key, i) => list.forEach(x => { const k = day(x[key]).slice(0, n); if (k) (map[k] ||= [0, 0])[i] += Number(x.Amount || 0); });
    add(D.Fees, 'Payment_Date', 0); add(D.Expenses, 'Date', 1);
    const types = {};
    D.Expenses.forEach(x => types[x.Category] = (types[x.Category] || 0) + Number(x.Amount || 0));
    box.append(segments([['day', 'দৈনিক'], ['month', 'মাসিক'], ['year', 'বার্ষিক']], period, k => { period = k; render(); }),
      el('div', 'stack', table(['সময়', 'আয়', 'ব্যয়', 'স্থিতি'], Object.keys(map).sort().reverse().slice(0, 60).map(k => [bn(k), taka(map[k][0]), taka(map[k][1]), taka(map[k][0] - map[k][1])]))
        + '<h2>খাতভিত্তিক মোট ব্যয়</h2>' + table(['খাত', 'টাকা'], Object.entries(types).map(([k, v]) => [esc(k), taka(v)]))));
  }
};

/* রিপোর্ট */
const REPORTS = [
  ['admission', 'ভর্তি', 'Admission_Date', () => D.Students, [['Student_ID', 'আইডি'], ['Name', 'নাম'], ['Class', 'শ্রেণি'], ['Batch_Name', 'ব্যাচ'], ['School_Name', 'স্কুল'], ['Guardian_Phone', 'মোবাইল'], ['Admission_Date', 'ভর্তির তারিখ']]],
  ['fees', 'টিউশন ফি', 'Payment_Date', () => D.Fees, [['Payment_Date', 'তারিখ'], ['Receipt_No', 'রশিদ'], ['Student_ID', 'আইডি'], ['Name', 'নাম'], ['Month', 'মাস'], ['Fee_Type', 'ধরন'], ['Amount', 'টাকা']]],
  ['salary', 'টিচার পেমেন্ট', 'Date', () => D.Expenses.filter(x => x.Category === SALARY), [['Date', 'তারিখ'], ['Teacher_ID', 'আইডি'], ['Description', 'বিবরণ'], ['Month', 'মাস'], ['Amount', 'টাকা']]],
  ['expenses', 'অন্যান্য ব্যয়', 'Date', () => D.Expenses.filter(x => x.Category !== SALARY), [['Date', 'তারিখ'], ['Category', 'খাত'], ['Description', 'বিবরণ'], ['Month', 'মাস'], ['Amount', 'টাকা']]]
];

Object.assign(PAGES, {
  attendance() {
    view.innerHTML = '<h1>শিক্ষার্থী হাজিরা</h1>';
    const box = el('div', 'stack');
    view.append(segments([['take', 'হাজিরা নিন'], ['report', 'রিপোর্ট']], att.tab, k => { att.tab = k; render(); }), box);
    (att.tab === 'take' ? takeAttendance : attendanceReport)(box);
  },
  manage() {
    const items = [['attendance', 'হাজিরা', 'হাজিরা নিন ও রিপোর্ট দেখুন'], ['students', 'শিক্ষার্থী', `${bn(D.Students.filter(active).length)} জন বর্তমান`], ['exam', 'পরীক্ষা', 'নম্বর এন্ট্রি ও ফলাফল'],
      ['admissions', 'ভর্তি আবেদন', `${bn(D.Admissions.filter(a => a.Status === 'Pending').length)}টি অপেক্ষমাণ`], ['batches', 'ব্যাচ যোগ', `${bn(D.Batches.length)}টি ব্যাচ`], ...(boss() ? [] : [['notices', 'নোটিশ', 'নোটিশ প্রকাশ করুন']])];
    view.innerHTML = `<h1>ম্যানেজ</h1><div class="menu">${items.map(([k, t, d]) => `<a href="${k === 'students' ? 'students.html' : '#' + k}"><b>${t}</b><span>${d}</span></a>`).join('')}</div>`;
  },
  more() {
    hub('আরও', [['reports', 'রিপোর্ট ডাউনলোড'], ['notices', 'নোটিশ তৈরি'], ['teachers', 'শিক্ষক যোগ'], ['settings', 'অনুমতি ও পাসওয়ার্ড'], ...(D.user.role === 'admin' ? [['audit', 'লগ']] : [])]);
    view.insertAdjacentHTML('beforeend', '<button class="btn btn-danger" id="out">লগআউট</button>');
    $('#out').onclick = () => logout();
  },
  money() {
    const net = k => { const inc = sum(D.Fees.filter(x => day(x.Payment_Date).startsWith(k))), exp = sum(D.Expenses.filter(x => day(x.Date).startsWith(k))); return `<b>আয় ${taka(inc)}</b><b>ব্যয় ${taka(exp)}</b><strong>${taka(inc - exp)}</strong>`; };
    const years = [...new Set([today(), ...D.Fees.map(x => day(x.Payment_Date)), ...D.Expenses.map(x => day(x.Date))].map(d => d.slice(0, 4)).filter(Boolean))].sort().reverse();
    const inputs = [['দৈনিক', `<input type="date" data-k="0" value="${seen[0]}" aria-label="তারিখ">`], ['মাসিক', `<input type="month" data-k="1" value="${seen[1]}" aria-label="মাস">`], ['বার্ষিক', `<select data-k="2" aria-label="বছর">${years.map(y => option(y, bn(y), seen[2])).join('')}</select>`]];
    view.innerHTML = `<h1>ফান্ড</h1><div class="periods">${inputs.map(([t, i], n) => `<section><h3>${t}</h3>${i}<div>${net(seen[n])}</div></section>`).join('')}</div><p class="muted">সর্বমোট স্থিতি: <b>${taka(sum(D.Fees) - sum(D.Expenses))}</b></p>`;
    view.querySelector('.periods').onchange = e => { const k = e.target.dataset.k; if (k && e.target.value) { seen[k] = e.target.value; e.target.nextElementSibling.innerHTML = net(seen[k]); } };
    const box = el('div', 'stack');
    view.append(segments([['fee', 'টিউশন ফি'], ['salary', 'টিচার পেমেন্ট'], ['other', 'অন্যান্য ব্যয়'], ['ledger', 'হিসাব']], moneyTab, k => { moneyTab = k; render(); }), box);
    MONEY[moneyTab](box);
  },
  reports() {
    view.innerHTML = '<h1>রিপোর্ট ডাউনলোড</h1>';
    const f = el('form', 'card form', field('from', 'থেকে', today().slice(0, 4) + '-01-01', 'type="date"') + field('to', 'পর্যন্ত', today(), 'type="date"'));
    const out = el('div', 'grid');
    let data = {};
    const show = () => {
      const { from, to } = Object.fromEntries(new FormData(f));
      out.innerHTML = REPORTS.map(([id, title, key, get, cols_]) => {
        const list = get().filter(x => (!from || day(x[key]) >= from) && (!to || day(x[key]) <= to));
        // ট্যাব দিলে Excel মোবাইল নম্বরের শুরুর ০ বাদ দেয় না
        const rows = list.map(x => cols_.map(([k]) => k === 'Guardian_Phone' ? '\t' + phoneText(x[k]) : k === key ? day(x[k]) : x[k]));
        const total = cols_.some(c => c[0] === 'Amount') ? taka(sum(list)) : bn(list.length) + ' জন';
        data[id] = [`${title} রিপোর্ট (${from} থেকে ${to})`, cols_.map(c => c[1]), rows];
        return `<section class="card"><h3>${title}</h3><p class="total">${total}</p><p class="muted">${bn(list.length)}টি রেকর্ড</p><div class="actions"><button class="btn btn-sm" data-csv="${id}">CSV ডাউনলোড</button><button class="btn btn-sm btn-outline" data-print="${id}">প্রিন্ট / PDF</button></div></section>`;
      }).join('');
    };
    out.onclick = e => {
      const { csv: c, print: p } = e.target.dataset;
      if (c) csv(c, data[c][1], data[c][2]);
      if (p) printReport(...data[p]);
    };
    f.onchange = show; f.onsubmit = e => e.preventDefault();
    view.append(f, out); show();
  }
});
