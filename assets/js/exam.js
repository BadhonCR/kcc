// পরীক্ষা: নম্বর এন্ট্রি, প্রিভিউ, প্রকাশ ও মার্কশিট
(() => {
const CATS = ['অধ্যায় ভিত্তিক', 'সাপ্তাহিক', 'মাসিক', 'মডেল টেস্ট', 'ফাইনাল মডেল টেস্ট'];
const SUBS = ['বাংলা', 'ইংরেজি', 'গণিত', 'বাওবি', 'বিজ্ঞান', 'ধর্ম', 'আইসিটি'];
const catName = c => ({ 'মডেল টেস্ট': 'অর্ধবার্ষিক পরীক্ষা', 'ফাইনাল মডেল টেস্ট': 'বার্ষিক পরীক্ষা' })[c] || c || '';
const isModel = c => CATS.indexOf(c) > 2;
const num = v => bn(Math.round(v * 100) / 100);
const grade = p => p >= 80 ? 'A+' : p >= 70 ? 'A' : p >= 60 ? 'A-' : p >= 50 ? 'B' : p >= 40 ? 'C' : p >= 33 ? 'D' : 'F';
const isAB = v => v === 'AB';
const mk = v => isAB(v) ? 'অনুপস্থিত' : num(v);
const group = list => Object.values(list.reduce((m, r) => ((m[r.Exam_ID] ||= []).push(r), m), {})).reverse();
const shown = rows => rows[0].Published !== 'No';
let tab = 'entry';

// প্রতি শিক্ষার্থীর মোট ও মেধাক্রম (কোনো বিষয়ে F হলে ফল F)
function sheet(rows) {
  const by = {};
  rows.forEach(r => (by[r.Student_ID] ||= []).push(r));
  const list = Object.entries(by).map(([id, subs]) => {
    const ab = subs.some(r => isAB(r.Marks_Obtained));
    const got = subs.reduce((t, r) => t + (Number(r.Marks_Obtained) || 0), 0), total = subs.reduce((t, r) => t + Number(r.Total_Marks), 0);
    const fail = subs.some(r => r.Marks_Obtained / r.Total_Marks < .33);
    return { id, subs, got, total, ab, grade: ab ? 'অনুপস্থিত' : fail ? 'F' : grade(got / total * 100), name: D.Students?.find(s => s.Student_ID == id)?.Name || D.me?.Name || id };
  }).sort((a, b) => a.ab - b.ab || (a.grade === 'F') - (b.grade === 'F') || b.got - a.got);
  list.forEach((x, i) => x.pos = i && x.got === list[i - 1].got && x.grade === list[i - 1].grade ? list[i - 1].pos : i + 1);
  list.forEach(x => { if (x.ab) x.pos = 0; });
  return list;
}
const inSubOrder = (a, b) => SUBS.indexOf(a.Subject) - SUBS.indexOf(b.Subject);
const info = id => D.Students?.find(s => s.Student_ID == id) || D.me || {};
// একজন শিক্ষার্থীর A4 মার্কশিট; all দিলে বিষয়ভিত্তিক সর্বোচ্চ নম্বর দেখায়
function marks(x, r, all) {
  const s = info(x.id), p = x.got / x.total * 100, pass = x.grade !== 'F';
  const best = sub => Math.max(0, ...all.flatMap(y => y.subs.filter(z => z.Subject === sub).map(z => Number(z.Marks_Obtained) || 0)));
  const facts = [['নাম', x.name], ['আইডি', x.id], ['পিতা', s.Father_Name], ['মাতা', s.Mother_Name], ['শ্রেণি', bn(r.Class)], ['ব্যাচ', s.Batch_Name], ['বিদ্যালয়', s.School_Name], ['পরীক্ষার তারিখ', bn(String(r.Exam_Date || '').slice(0, 10).split('-').reverse().join('/'))]];
  const rows = [...x.subs].sort(inSubOrder).map(m => `<tr><td>${esc(m.Subject)}</td><td>${num(m.Total_Marks)}</td><td>${mk(m.Marks_Obtained)}</td>${all ? `<td>${num(best(m.Subject))}</td>` : ''}<td>${isAB(m.Marks_Obtained) ? '—' : grade(m.Marks_Obtained / m.Total_Marks * 100)}</td></tr>`).join('');
  return `<article class="ms">${r.Published === 'No' ? '<div class="ms-draft">খসড়া</div>' : ''}
    <header><img src="assets/images/kcc_logo.jpeg" alt=""><div><h2>${esc(CONFIG.CENTER_NAME)}</h2><p>সেনপাড়া, রংপুর। স্থাপিত ২০১২</p></div></header>
    <h3>${esc(catName(r.Category))}র মার্কশিট</h3><p class="ms-exam">${esc(r.Exam_Name)}</p>
    <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>
    <table><thead><tr><th>বিষয়</th><th>পূর্ণমান</th><th>প্রাপ্ত</th>${all ? '<th>সর্বোচ্চ</th>' : ''}<th>গ্রেড</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="ms-sum"><div>মোট নম্বর<b>${num(x.got)} / ${num(x.total)}</b></div><div>শতকরা<b>${x.ab ? '—' : num(p) + '%'}</b></div><div>গ্রেড<b>${x.ab ? '—' : x.grade}</b></div>${x.pos ? `<div>মেধাক্রম<b>${bn(x.pos)}</b></div>` : ''}<div>ফলাফল<b class="${pass && !x.ab ? '' : 'ms-fail'}">${x.ab ? 'অনুপস্থিত' : pass ? 'উত্তীর্ণ' : 'অকৃতকার্য'}</b></div></div>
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

function tabulation(list, rows) {
  const r = rows[0], subs = SUBS.filter(n => rows.some(y => y.Subject === n));
  const count = f => bn(list.filter(f).length);
  const body = list.map(x => `<tr><td>${x.pos ? bn(x.pos) : '—'}</td><td>${esc(x.id)}</td><td>${esc(x.name)}</td>${subs.map(n => { const m = x.subs.find(y => y.Subject === n); return `<td>${m ? mk(m.Marks_Obtained) : '—'}</td>`; }).join('')}<td>${num(x.got)}/${num(x.total)}</td><td>${x.ab ? '—' : x.grade}</td><td>${x.ab ? 'অনুপস্থিত' : x.grade === 'F' ? 'অকৃতকার্য' : 'উত্তীর্ণ'}</td></tr>`).join('');
  return `<article class="ms ms-tab"><h2>${esc(CONFIG.CENTER_NAME)}</h2><h3>ট্যাবুলেশন শিট: ${esc(r.Exam_Name)} (${esc(catName(r.Category))}), শ্রেণি ${bn(r.Class)}${sel.batch ? ', ব্যাচ ' + esc(sel.batch) : ''}</h3>
    <div class="ms-scroll"><table><thead><tr><th>মেধা</th><th>আইডি</th><th>নাম</th>${subs.map(n => `<th>${n}</th>`).join('')}<th>মোট</th><th>গ্রেড</th><th>ফলাফল</th></tr></thead><tbody>${body}</tbody></table></div>
    <p>মোট ${count(() => true)} জন। উত্তীর্ণ ${count(x => !x.ab && x.grade !== 'F')}, অকৃতকার্য ${count(x => x.grade === 'F')}, অনুপস্থিত ${count(x => x.ab)}</p>
    <footer><span>প্রস্তুতকারী</span><span>যাচাইকারী</span><span>পরিচালক</span></footer></article>`;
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
    f.innerHTML = pick('cat', 'পরীক্ষার ধরন', CATS.slice(3).map(c => [c, catName(c)]), sel.cat) + pick('cls', 'শ্রেণি', classOptions(), sel.cls)
      + pick('exam', 'পরীক্ষা', exams.length ? exams.map(g => [g[0].Exam_ID, `${g[0].Exam_Name} (শ্রেণি ${bn(g[0].Class)})`]) : [['', 'কোনো পরীক্ষা নেই']], sel.exam)
      + pick('batch', 'ব্যাচ', [['', 'সব ব্যাচ'], ...batches.map(n => [n, n])], sel.batch)
      + pick('id', 'শিক্ষার্থী', [['', 'সবাই'], ...inBatch.map(x => [x.id, `${x.name} (${x.id})`])], sel.id);
    if (!list.length) return out.innerHTML = '<p class="empty">এই বাছাইয়ে কোনো ফলাফল নেই। আগে “নম্বর এন্ট্রি” থেকে অর্ধবার্ষিক বা বার্ষিক পরীক্ষার নম্বর দিন।</p>';
    const subs = new Set(rows.map(r => r.Subject));
    const short = list.filter(x => x.subs.length < subs.size).map(x => x.name);
    const html = list.map(x => marks(x, rows[0], all));
    out.innerHTML = (short.length ? `<p class="ms-warn" role="alert">কিছু বিষয়ের নম্বর নেই: ${short.map(esc).join(', ')}। PDF করার আগে যাচাই করুন।</p>` : '')
      + `<div class="ms-bar"><span>${bn(list.length)}টি মার্কশিট</span><button type="button" class="btn" data-ms>মার্কশিট PDF</button><button type="button" class="btn btn-outline" data-tab>ট্যাবুলেশন PDF</button></div><div class="ms-preview">${html.join('')}</div>`;
    out.querySelector('[data-tab]').onclick = () => printSheets([tabulation(inBatch, rows)], `${rows[0].Exam_Name}-tabulation`);
    out.querySelector('[data-ms]').onclick = () => printSheets(html, `${rows[0].Exam_Name}-${sel.id || sel.batch || 'class-' + rows[0].Class}`);
  };
  f.onchange = e => { sel[e.target.name] = e.target.value; draw(); };
  f.onsubmit = e => e.preventDefault();
  box.append(f, out); draw();
}

const last = {}; // সংরক্ষণের পরও শেষ বাছাই থাকে
function entryForm(box) {
  const exams = group(D.Results);
  const f = el('form', 'stack', `<div class="card form">
    ${exams.length ? pick('old', 'আগের পরীক্ষা (সংশোধন বা নতুন বিষয়)', [['', 'নতুন পরীক্ষা'], ...exams.map((g, i) => [i, `${g[0].Exam_Name} (শ্রেণি ${bn(g[0].Class)})`])]) : ''}
    ${pick('cat', 'পরীক্ষার ধরন', CATS.map(c => [c, catName(c)]), last.cat)}${field('exam', 'পরীক্ষার নাম', last.exam || '', 'required')}
    ${pick('cls', 'শ্রেণি', [['', 'শ্রেণি বাছুন'], ...classOptions().slice(1)], last.cls, 'required')}${pick('batch', 'ব্যাচ', batchOptions(last.cls), last.batch)}
    ${pick('subject', 'বিষয়', SUBS.map(c => [c, c]), last.subject)}${field('total', 'পূর্ণমান', last.total || '', 'type="number" min="1" inputmode="numeric" required')}${field('date', 'তারিখ', last.date || today(), 'type="date" required')}</div>
    <input class="entry-search" type="search" placeholder="নাম বা আইডি খুঁজুন" aria-label="শিক্ষার্থী খুঁজুন">
    <div class="entry"></div>
    <div class="savebar"><b data-count></b><button class="btn">সংরক্ষণ (খসড়া)</button></div>`);
  const v = f.elements, out = f.querySelector('.entry'), find = f.querySelector('.entry-search');
  let list = [], key = '';
  const id = () => [isModel(v.cat.value) ? 'M' + CATS.indexOf(v.cat.value) : v.date.value, v.cls.value, v.exam.value.trim()].join('-').slice(0, 40);
  const old = s => D.Results.find(r => r.Exam_ID == id() && r.Student_ID == s.Student_ID && r.Subject === v.subject.value);
  const inputs = () => [...out.querySelectorAll('input[type=number]')];
  const value = i => v['a' + i].checked ? 'AB' : v['m' + i].value;
  const update = () => {
    inputs().forEach(x => {
      const m = Number(x.value), t = Number(v.total.value), tag = x.nextElementSibling;
      x.max = t;
      if (x.disabled) { tag.textContent = ''; return; }
      tag.textContent = x.value === '' || !t ? '' : m < 0 || m > t ? 'ভুল' : grade(m / t * 100);
      tag.classList.toggle('bad', tag.textContent === 'ভুল' || tag.textContent === 'F');
    });
    f.querySelector('[data-count]').textContent = `নম্বর দেওয়া হয়েছে ${bn(inputs().filter(x => x.value !== '' || x.disabled).length)}/${bn(list.length)}`;
  };
  const show = () => {
    list = v.cls.value ? D.Students.filter(s => active(s) && inGroup(s, v.cls.value, v.batch.value)) : [];
    key = `kc_marks_${id()}-${v.subject.value}`;
    let draft = {};
    try { draft = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
    out.innerHTML = list.map((s, i) => {
      const m = draft[s.Student_ID] ?? old(s)?.Marks_Obtained ?? '', ab = isAB(m);
      return `<div class="row"><span><b>${esc(s.Name)}</b><small>${esc(s.Student_ID)}</small></span><input type="number" inputmode="decimal" enterkeyhint="next" step="any" min="0" name="m${i}" value="${ab ? '' : esc(m)}" ${ab ? 'disabled' : ''} aria-label="${esc(s.Name)} এর নম্বর"><em></em><label><input type="checkbox" name="a${i}" ${ab ? 'checked' : ''}>অনুপস্থিত</label></div>`;
    }).join('') || `<p class="empty">${v.cls.value ? 'এই শ্রেণি বা ব্যাচে শিক্ষার্থী নেই' : 'নম্বর দিতে আগে শ্রেণি বাছুন'}</p>`;
    find.value = '';
    update();
  };
  f.oninput = e => {
    if (e.target === find) {
      const q = find.value.trim().toLowerCase();
      return out.querySelectorAll('.row').forEach(l => l.hidden = !l.textContent.toLowerCase().includes(q));
    }
    if (!/^[ma]\d+$/.test(e.target.name)) return;
    if (e.target.type === 'checkbox') {
      const box = v['m' + e.target.name.slice(1)];
      box.disabled = e.target.checked; if (box.disabled) box.value = '';
    }
    try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(list.map((s, i) => [s.Student_ID, value(i)])))); } catch {}
    update();
  };
  f.onchange = e => {
    const n = e.target.name;
    if (!n || /^[ma]\d+$/.test(n)) return;
    if (n === 'old' && e.target.value !== '') {
      const rows = exams[e.target.value], r = rows[0];
      v.cat.value = r.Category; v.exam.value = r.Exam_Name; v.cls.value = r.Class; v.date.value = day(r.Exam_Date); v.total.value = r.Total_Marks;
    }
    if (n === 'cls' || n === 'old') v.batch.innerHTML = batchOptions(v.cls.value).map(([val, t]) => option(val, t, '')).join('');
    if (n === 'total') return update();
    // আগে একই বিষয়ের নম্বর থাকলে সেই পূর্ণমান বসে, না থাকলে ফাঁকা
    v.total.value = D.Results.find(r => r.Exam_ID == id() && r.Subject === v.subject.value)?.Total_Marks ?? '';
    show();
  };
  // কিবোর্ডের Enter/Next চাপলে পরের শিক্ষার্থীর ঘরে যায়
  f.onkeydown = e => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    const all = inputs().filter(x => !x.parentElement.hidden);
    all.slice(all.indexOf(e.target) + 1).find(x => !x.disabled)?.focus();
  };
  f.onsubmit = async e => {
    e.preventDefault();
    ['cat', 'exam', 'cls', 'batch', 'subject', 'total', 'date'].forEach(n => last[n] = v[n].value);
    const items = list.map((s, i) => value(i) !== '' && { Exam_ID: id(), Exam_Date: v.date.value, Exam_Name: v.exam.value.trim(), Category: v.cat.value, Class: s.Class, Student_ID: s.Student_ID, Subject: v.subject.value, Marks_Obtained: value(i) === 'AB' ? 'AB' : Number(value(i)), Total_Marks: Number(v.total.value), Published: D.Results.find(r => r.Exam_ID == id() && r.Subject === v.subject.value)?.Published || 'No' }).filter(Boolean);
    if (!items.length) return toast('কমপক্ষে একজনের নম্বর দিন', true);
    const saved = key;
    await send(f, 'bulk', { sheet: 'Results', items });
    if (f.querySelector('.savebar button').disabled) try { localStorage.removeItem(saved); } catch {}
  };
  box.append(f); show();
}

function resultList(box) {
  group(D.Results).forEach(rows => {
    const r = rows[0], all = sheet(rows), model = isModel(r.Category), subs = [...new Set(rows.map(x => x.Subject))];
    const d = el('details', 'card exam-card', `<summary><b>${esc(r.Exam_Name)}</b><span class="badge ${shown(rows) ? 'success' : 'warning'}">${shown(rows) ? 'প্রকাশিত' : 'খসড়া'}</span><small>${esc(catName(r.Category))} · শ্রেণি ${bn(r.Class)} · ${subs.map(esc).join(', ')}</small></summary>
      ${table(['ক্রম', 'নাম', ...(model ? subs.map(esc) : []), 'মোট', 'গ্রেড'], all.map(x => [x.pos ? bn(x.pos) : '—', esc(x.name), ...(model ? subs.map(s => mk(x.subs.find(y => y.Subject === s)?.Marks_Obtained ?? 0)) : []), num(x.got) + '/' + num(x.total), x.grade]))}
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
    if (!isModel(r.Category)) return rows.forEach(x => view.append(el('div', 'card', `<b>${esc(x.Exam_Name)}</b> · ${esc(x.Subject)}<p>${mk(x.Marks_Obtained)} / ${num(x.Total_Marks)}</p>`)));
    const x = sheet(rows)[0]; x.pos = 0;
    const d = el('div', 'card', marks(x, r) + '<button class="btn btn-sm">মার্কশিট প্রিন্ট / PDF</button>');
    d.querySelector('button').onclick = () => printSheets([marks(x, r)], r.Exam_Name);
    view.append(d);
  });
  if (!D.Results.length) view.insertAdjacentHTML('beforeend', '<p class="empty">এখনো কোনো ফলাফল প্রকাশিত হয়নি</p>');
};
})();
