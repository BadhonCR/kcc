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
const marks = (x, r) => `<h3>${esc(x.name)} (${esc(x.id)})</h3><p>${esc(r.Exam_Name)} · ${esc(r.Category)} · শ্রেণি ${bn(r.Class)}</p>${table(['বিষয়', 'পূর্ণমান', 'প্রাপ্ত', 'গ্রেড'], x.subs.map(s => [esc(s.Subject), num(s.Total_Marks), num(s.Marks_Obtained), grade(s.Marks_Obtained / s.Total_Marks * 100)]))}<p><b>মোট ${num(x.got)} / ${num(x.total)} · গ্রেড ${x.grade}${x.pos ? ' · মেধাক্রম ' + bn(x.pos) : ''}</b></p>`;
function printSheets(html) {
  document.querySelector('#printArea')?.remove();
  const box = Object.assign(document.createElement('div'), { id: 'printArea', innerHTML: html.map(h => `<section class="marksheet"><h2>${esc(CONFIG.CENTER_NAME)}</h2>${h}</section>`).join('') });
  document.body.append(box); print();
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
      if (e.target.matches('[data-print]')) printSheets(all.map(x => marks(x, r)));
      if (e.target.matches('[data-pub]') && await ask(shown(rows) ? 'প্রকাশ বন্ধ করবেন?' : 'সব বিষয়ের নম্বর যাচাই করেছেন? প্রকাশ করবেন?')) send(d, 'publish', { examId: r.Exam_ID, on: !shown(rows) });
    };
    box.append(d);
  });
  if (!D.Results.length) box.innerHTML = '<p class="empty">এখনো কোনো ফলাফল নেই</p>';
}

PAGES.exam = () => {
  view.innerHTML = '<h1>পরীক্ষা ও ফলাফল</h1>';
  const box = el('div', 'stack');
  view.append(segments([['entry', 'নম্বর এন্ট্রি'], ['list', 'প্রিভিউ ও প্রকাশ']], tab, k => { tab = k; render(); }), box);
  (tab === 'entry' ? entryForm : resultList)(box);
};
PAGES.results = () => {
  view.innerHTML = '<h1>ফলাফল</h1>';
  group(D.Results).forEach(rows => {
    const r = rows[0];
    if (!isModel(r.Category)) return rows.forEach(x => view.append(el('div', 'card', `<b>${esc(x.Exam_Name)}</b> · ${esc(x.Subject)}<p>${num(x.Marks_Obtained)} / ${num(x.Total_Marks)}</p>`)));
    const x = sheet(rows)[0]; x.pos = 0;
    const d = el('div', 'card', marks(x, r) + '<button class="btn btn-sm">মার্কশিট প্রিন্ট / PDF</button>');
    d.querySelector('button').onclick = () => printSheets([marks(x, r)]);
    view.append(d);
  });
  if (!D.Results.length) view.insertAdjacentHTML('beforeend', '<p class="empty">এখনো কোনো ফলাফল প্রকাশিত হয়নি</p>');
};
})();
