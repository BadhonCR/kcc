// পরীক্ষা: নম্বর এন্ট্রি, প্রিভিউ, প্রকাশ ও মার্কশিট
(() => {
const CATS = ['অধ্যায় ভিত্তিক', 'সাপ্তাহিক', 'মাসিক', 'মডেল টেস্ট', 'ফাইনাল মডেল টেস্ট'];
const SUBS = ['বাংলা', 'ইংরেজি', 'গণিত', 'বাওবি', 'বিজ্ঞান', 'ধর্ম', 'আইসিটি'];
const isModel = c => CATS.indexOf(c) > 2;
const num = v => bn(Math.round(v * 100) / 100);
const grade = p => p >= 80 ? 'A+' : p >= 70 ? 'A' : p >= 60 ? 'A-' : p >= 50 ? 'B' : p >= 40 ? 'C' : p >= 33 ? 'D' : 'F';
const group = list => Object.values(list.reduce((m, r) => ((m[r.Exam_ID] ||= []).push(r), m), {})).reverse();
const shown = rows => rows[0].Published !== 'No';
let tab = 'entry';

// প্রতি শিক্ষার্থীর মোট ও মেধাক্রম (কোনো বিষয়ে F হলে ফল F)
function sheet(rows) {
  const by = {};
  rows.forEach(r => (by[r.Student_ID] ||= []).push(r));
  const list = Object.entries(by).map(([id, subs]) => {
    const got = subs.reduce((t, r) => t + Number(r.Marks_Obtained), 0), total = subs.reduce((t, r) => t + Number(r.Total_Marks), 0);
    const fail = subs.some(r => r.Marks_Obtained / r.Total_Marks < .33);
    return { id, subs, got, total, grade: fail ? 'F' : grade(got / total * 100), name: D.Students?.find(s => s.Student_ID == id)?.Name || D.me?.Name || id };
  }).sort((a, b) => (a.grade === 'F') - (b.grade === 'F') || b.got - a.got);
  list.forEach((x, i) => x.pos = i && x.got === list[i - 1].got && x.grade === list[i - 1].grade ? list[i - 1].pos : i + 1);
  return list;
}
const inSubOrder = (a, b) => SUBS.indexOf(a.Subject) - SUBS.indexOf(b.Subject);
const info = id => D.Students?.find(s => s.Student_ID == id) || D.me || {};
// একজন শিক্ষার্থীর A4 মার্কশিট; all দিলে বিষয়ভিত্তিক সর্বোচ্চ নম্বর দেখায়
function marks(x, r, all) {
  const s = info(x.id), p = x.got / x.total * 100, pass = x.grade !== 'F';
  const best = sub => Math.max(...all.flatMap(y => y.subs.filter(z => z.Subject === sub).map(z => Number(z.Marks_Obtained))));
  const facts = [['নাম', x.name], ['আইডি', x.id], ['পিতা', s.Father_Name], ['মাতা', s.Mother_Name], ['শ্রেণি', bn(r.Class)], ['ব্যাচ', s.Batch_Name], ['বিদ্যালয়', s.School_Name], ['পরীক্ষার তারিখ', bn(String(r.Exam_Date || '').slice(0, 10).split('-').reverse().join('/'))]];
  const rows = [...x.subs].sort(inSubOrder).map(m => `<tr><td>${esc(m.Subject)}</td><td>${num(m.Total_Marks)}</td><td>${num(m.Marks_Obtained)}</td>${all ? `<td>${num(best(m.Subject))}</td>` : ''}<td>${grade(m.Marks_Obtained / m.Total_Marks * 100)}</td></tr>`).join('');
  return `<article class="ms">${r.Published === 'No' ? '<div class="ms-draft">খসড়া</div>' : ''}
    <header><img src="assets/images/kcc_logo.jpeg" alt=""><div><h2>${esc(CONFIG.CENTER_NAME)}</h2><p>সেনপাড়া, রংপুর। স্থাপিত ২০১২</p></div></header>
    <h3>${esc(r.Category)}-এর মার্কশিট</h3><p class="ms-exam">${esc(r.Exam_Name)}</p>
    <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>
    <table><thead><tr><th>বিষয়</th><th>পূর্ণমান</th><th>প্রাপ্ত</th>${all ? '<th>সর্বোচ্চ</th>' : ''}<th>গ্রেড</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="ms-sum"><div>মোট নম্বর<b>${num(x.got)} / ${num(x.total)}</b></div><div>শতকরা<b>${num(p)}%</b></div><div>গ্রেড<b>${x.grade}</b></div>${x.pos ? `<div>মেধাক্রম<b>${bn(x.pos)}</b></div>` : ''}<div>ফলাফল<b class="${pass ? '' : 'ms-fail'}">${pass ? 'উত্তীর্ণ' : 'অকৃতকার্য'}</b></div></div>
    <p class="ms-scale">গ্রেড: A+ ৮০–১০০, A ৭০–৭৯, A- ৬০–৬৯, B ৫০–৫৯, C ৪০–৪৯, D ৩৩–৩৯, F ৩৩-এর কম</p>
    <footer><span>অভিভাবক</span><span>শ্রেণি শিক্ষক</span><span>পরিচালক</span></footer></article>`;
}
async function printSheets(html, name) {
  document.querySelector('#printArea')?.remove();
  const box = Object.assign(document.createElement('div'), { id: 'printArea', innerHTML: html.join('') });
  document.body.append(box);
  await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const old = document.title;
  if (name) document.title = name; // PDF ফাইলের নাম
  window.addEventListener('afterprint', () => document.title = old, { once: true });
  print();
}

const sel = { cat: CATS[3], cls: '', exam: '', batch: '', id: '' };
function markSheets(box) {
  const f = el('form', 'card form'), out = el('div', 'stack');
  const draw = () => {
    const exams = group(D.Results).filter(g => g[0].Category === sel.cat && (!sel.cls || Number(g[0].Class) === Number(sel.cls)));
    const rows = exams.find(g => g[0].Exam_ID == sel.exam) || exams[0];
    sel.exam = rows ? rows[0].Exam_ID : '';
    const all = rows ? sheet(rows) : [];
    const batches = [...new Set(all.map(x => info(x.id).Batch_Name).filter(Boolean))];
    if (!batches.includes(sel.batch)) sel.batch = '';
    const inBatch = all.filter(x => !sel.batch || info(x.id).Batch_Name === sel.batch);
    if (!inBatch.some(x => x.id === sel.id)) sel.id = '';
    const list = inBatch.filter(x => !sel.id || x.id === sel.id);
    f.innerHTML = pick('cat', 'পরীক্ষার ধরন', CATS.slice(3).map(c => [c, c]), sel.cat) + pick('cls', 'শ্রেণি', classOptions(), sel.cls)
      + pick('exam', 'পরীক্ষা', exams.length ? exams.map(g => [g[0].Exam_ID, `${g[0].Exam_Name} (শ্রেণি ${bn(g[0].Class)})`]) : [['', 'কোনো পরীক্ষা নেই']], sel.exam)
      + pick('batch', 'ব্যাচ', [['', 'সব ব্যাচ'], ...batches.map(n => [n, n])], sel.batch)
      + pick('id', 'শিক্ষার্থী', [['', 'সবাই'], ...inBatch.map(x => [x.id, `${x.name} (${x.id})`])], sel.id);
    if (!list.length) return out.innerHTML = '<p class="empty">এই বাছাইয়ে কোনো ফলাফল নেই। আগে “নম্বর এন্ট্রি” থেকে মডেল টেস্টের নম্বর দিন।</p>';
    const subs = new Set(rows.map(r => r.Subject));
    const short = list.filter(x => x.subs.length < subs.size).map(x => x.name);
    const html = list.map(x => marks(x, rows[0], all));
    out.innerHTML = (short.length ? `<p class="ms-warn" role="alert">কিছু বিষয়ের নম্বর নেই: ${short.map(esc).join(', ')}। PDF করার আগে যাচাই করুন।</p>` : '')
      + `<div class="ms-bar"><span>${bn(list.length)}টি মার্কশিট</span><button type="button" class="btn">PDF / প্রিন্ট</button></div><div class="ms-preview">${html.join('')}</div>`;
    out.querySelector('button').onclick = () => printSheets(html, `${rows[0].Exam_Name}-${sel.id || sel.batch || 'class-' + rows[0].Class}`);
  };
  f.onchange = e => { sel[e.target.name] = e.target.value; draw(); };
  f.onsubmit = e => e.preventDefault();
  box.append(f, out); draw();
}

function entryForm(box) {
  const f = el('form', 'stack', `<div class="card form">${pick('cat', 'ক্যাটাগরি', CATS.map(c => [c, c]))}${field('exam', 'পরীক্ষার নাম', '', 'required placeholder="যেমন: মডেল টেস্ট ১"')}${pick('cls', 'শ্রেণি', classOptions(), '', 'required')}${pick('subject', 'বিষয়', SUBS.map(c => [c, c]))}${field('total', 'পূর্ণমান', 100, 'type="number" min="1" required')}${field('date', 'তারিখ', today(), 'type="date" required')}</div><div class="roll"></div><button class="btn">নম্বর সংরক্ষণ (খসড়া)</button>`);
  const v = f.elements, out = f.children[1];
  let list = [];
  const id = () => [isModel(v.cat.value) ? 'M' + CATS.indexOf(v.cat.value) : v.date.value, v.cls.value, v.exam.value.trim()].join('-').slice(0, 40);
  const old = s => D.Results.find(r => r.Exam_ID == id() && r.Student_ID == s.Student_ID && r.Subject === v.subject.value);
  const show = () => {
    list = v.cls.value ? D.Students.filter(s => active(s) && inGroup(s, v.cls.value, '')) : [];
    out.innerHTML = list.map((s, i) => `<label><span><b>${esc(s.Name)}</b><small>${esc(s.Student_ID)}</small></span><input class="mark" type="number" inputmode="decimal" step="0.5" min="0" max="${esc(v.total.value)}" name="m${i}" value="${esc(old(s)?.Marks_Obtained ?? '')}" aria-label="নম্বর"></label>`).join('') || '<p class="empty">শ্রেণি বাছাই করুন</p>';
  };
  f.onchange = e => {
    if (e.target.name.startsWith('m')) return;
    if (e.target.name === 'total') out.querySelectorAll('input').forEach(x => x.max = v.total.value); else show();
  };
  f.onsubmit = e => {
    e.preventDefault();
    const items = list.map((s, i) => v['m' + i].value !== '' && { Exam_ID: id(), Exam_Date: v.date.value, Exam_Name: v.exam.value.trim(), Category: v.cat.value, Class: s.Class, Student_ID: s.Student_ID, Subject: v.subject.value, Marks_Obtained: Number(v['m' + i].value), Total_Marks: Number(v.total.value), Published: D.Results.find(r => r.Exam_ID == id() && r.Subject === v.subject.value)?.Published || 'No' }).filter(Boolean);
    if (!items.length) return toast('কমপক্ষে একজনের নম্বর দিন', true);
    send(f, 'bulk', { sheet: 'Results', items });
  };
  box.append(f); show();
}

function resultList(box) {
  group(D.Results).forEach(rows => {
    const r = rows[0], all = sheet(rows), model = isModel(r.Category), subs = [...new Set(rows.map(x => x.Subject))];
    const d = el('details', 'card exam-card', `<summary><b>${esc(r.Exam_Name)}</b><span class="badge ${shown(rows) ? 'success' : 'warning'}">${shown(rows) ? 'প্রকাশিত' : 'খসড়া'}</span><small>${esc(r.Category || '')} · শ্রেণি ${bn(r.Class)} · ${subs.map(esc).join(', ')}</small></summary>
      ${table(['ক্রম', 'নাম', ...(model ? subs.map(esc) : []), 'মোট', 'গ্রেড'], all.map(x => [bn(x.pos), esc(x.name), ...(model ? subs.map(s => num(x.subs.find(y => y.Subject === s)?.Marks_Obtained ?? 0)) : []), num(x.got) + '/' + num(x.total), x.grade]))}
      <div class="actions"><button class="btn btn-sm" data-pub>${shown(rows) ? 'প্রকাশ বন্ধ করুন' : 'ফলাফল প্রকাশ করুন'}</button>${model ? '<button class="btn btn-sm btn-outline" data-print>সব মার্কশিট প্রিন্ট</button>' : ''}</div>`);
    d.onclick = async e => {
      if (e.target.matches('[data-print]')) printSheets(all.map(x => marks(x, r, all)), r.Exam_Name);
      if (e.target.matches('[data-pub]') && await ask(shown(rows) ? 'প্রকাশ বন্ধ করবেন?' : 'সব বিষয়ের নম্বর যাচাই করেছেন? প্রকাশ করবেন?')) send(d, 'publish', { examId: r.Exam_ID, on: !shown(rows) });
    };
    box.append(d);
  });
  if (!D.Results.length) box.innerHTML = '<p class="empty">এখনো কোনো ফলাফল নেই</p>';
}

PAGES.exam = () => {
  view.innerHTML = '<h1>পরীক্ষা ও ফলাফল</h1>';
  const box = el('div', 'stack');
  view.append(segments([['entry', 'নম্বর এন্ট্রি'], ['list', 'প্রিভিউ ও প্রকাশ'], ['sheet', 'মার্কশিট']], tab, k => { tab = k; render(); }), box);
  ({ entry: entryForm, list: resultList, sheet: markSheets })[tab](box);
};
PAGES.results = () => {
  view.innerHTML = '<h1>ফলাফল</h1>';
  group(D.Results).forEach(rows => {
    const r = rows[0];
    if (!isModel(r.Category)) return rows.forEach(x => view.append(el('div', 'card', `<b>${esc(x.Exam_Name)}</b> · ${esc(x.Subject)}<p>${num(x.Marks_Obtained)} / ${num(x.Total_Marks)}</p>`)));
    const x = sheet(rows)[0]; x.pos = 0;
    const d = el('div', 'card', marks(x, r) + '<button class="btn btn-sm">মার্কশিট প্রিন্ট / PDF</button>');
    d.querySelector('button').onclick = () => printSheets([marks(x, r)], r.Exam_Name);
    view.append(d);
  });
  if (!D.Results.length) view.insertAdjacentHTML('beforeend', '<p class="empty">এখনো কোনো ফলাফল প্রকাশিত হয়নি</p>');
};
})();
