const $ = s => document.querySelector(s), view = $('#view'), form = $('#login');
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const MONTHS = 'জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর'.split(' ').map(m => m + ' ২০২৭');
let D, tab = 'Students';

const call = async (action, body = {}) => {
  try { return await apiPost(action, { ...body, token: session()?.token }); }
  catch (e) { if (e.message === 'SESSION') { await logout(); } throw e; }
};
const table = (heads, rows) => rows.length
  ? `<div class="table-wrap"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : '<p class="empty">এখনো কোনো তথ্য নেই</p>';
const cols = (list, keys, heads) => table(heads, list.map(x => keys.map(k => esc(x[k]))));

// ফিল্ড: [কী, লেবেল, ধরন বা অপশন]
const FIELDS = {
  Students: [['Name', 'নাম'], ['Class', 'শ্রেণি', 'number'], ['Batch_Name', 'ব্যাচ'], ['School_Name', 'স্কুল'], ['Guardian_Phone', 'অভিভাবকের মোবাইল', 'tel'], ['Admission_Date', 'ভর্তির তারিখ', 'date'], ['Monthly_Fee', 'মাসিক বেতন', 'number'], ['Status', 'অবস্থা', ['Active', 'Inactive']]],
  Notices: [['Date', 'তারিখ', 'date'], ['Category', 'ক্যাটাগরি'], ['Title', 'শিরোনাম'], ['Visible', 'প্রকাশিত']],
  Fees: [['Receipt_No', 'রশিদ নং'], ['Payment_Date', 'তারিখ', 'date'], ['Student_ID', 'শিক্ষার্থী আইডি'], ['Name', 'নাম'], ['Month', 'মাস', MONTHS], ['Fee_Type', 'ধরন', ['মাসিক বেতন', 'ভর্তি ফি', 'পরীক্ষা ফি']], ['Amount', 'টাকা', 'number'], ['Note', 'মন্তব্য']],
  Expenses: [['Date', 'তারিখ', 'date'], ['Category', 'খাত', ['শিক্ষক বেতন', 'ভাড়া', 'বিল', 'অন্যান্য']], ['Teacher_ID', 'শিক্ষক আইডি (বেতন হলে)'], ['Month', 'মাস', MONTHS], ['Description', 'বিবরণ'], ['Amount', 'টাকা', 'number']]
};
const OPTIONAL = ['Note', 'Teacher_ID', 'School_Name', 'Teacher_Name', 'Description'];

function noticeEditor(rec) {
  const words = t => t.trim().split(/\s+/).filter(Boolean);
  const old = String(rec.Details || ''), isLink = /^https:\/\//i.test(old);
  const pick = (list, val) => list.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${t}</option>`).join('');
  const f = document.createElement('form');
  f.className = 'card form';
  f.innerHTML = `<h2 class="full">${rec._row ? 'নোটিশ সংশোধন' : 'নতুন নোটিশ'}</h2>
    <label class="field">ক্যাটাগরি<select name="Category" required><option value="">বাছাই করুন</option>${pick(['ভর্তি', 'ছুটি', 'পরীক্ষা', 'অন্যান্য'].map(c => [c, c + ' নোটিশ']), rec.Category)}</select></label>
    <label class="field">তারিখ<input name="Date" type="date" required value="${esc(String(rec.Date || today()).slice(0, 10))}"></label>
    <label class="field full">শিরোনাম<input name="Title" required maxlength="120" value="${esc(rec.Title || '')}"></label>
    <label class="field full">সংক্ষিপ্ত নোটিশ<textarea name="Summary" rows="4" required>${esc(rec.Summary || (isLink ? '' : words(old).slice(0, 40).join(' ')))}</textarea><small></small></label>
    <label class="field full">বিস্তারিত (ফেসবুক পোস্টের লিংক, না থাকলে খালি রাখুন)<input name="Details" type="url" inputmode="url" placeholder="https://www.facebook.com/..." value="${esc(isLink ? old : '')}"></label>
    <label class="field">প্রকাশিত<select name="Visible">${pick([['Yes', 'হ্যাঁ'], ['No', 'না']], rec.Visible || 'Yes')}</select></label>
    <button class="btn full">সংরক্ষণ করুন</button>`;
  const box = f.elements.Summary, count = f.querySelector('small');
  const check = () => {
    const n = words(box.value).length;
    count.textContent = `${bn(n)}/৪০ শব্দ`;
    box.setCustomValidity(n > 40 ? 'সর্বোচ্চ ৪০ শব্দ লিখুন' : '');
  };
  box.oninput = check; check();
  if (rec._row) {
    f.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-danger full">নোটিশ মুছে ফেলুন</button>');
    const del = f.lastElementChild;
    del.onclick = () => {
      // প্রথম চাপে সতর্কতা, দ্বিতীয় চাপে মুছবে
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'নিশ্চিত? আবার চাপ দিন'; return; }
      send(f, 'deleteNotice', { sheet: 'Notices', row: rec._row, data: { Title: rec.Title } });
    };
  }
  f.onsubmit = e => { e.preventDefault(); send(f, 'save', { sheet: 'Notices', row: rec._row, data: Object.fromEntries(new FormData(f)) }); };
  return f;
}

function editor(sheet, rec = {}, approve) {
  if (sheet === 'Notices') return noticeEditor(rec);
  const inputs = FIELDS[sheet].map(([k, label, type]) => {
    const val = rec[k] ?? (type === 'date' ? today() : '');
    const need = OPTIONAL.includes(k) && !(k === 'Teacher_ID' && sheet === 'Teachers') ? '' : 'required';
    if (k === 'Batch_Name') return `<label class="field">${label}${batchSelect(rec.Class, val)}</label>`;
    return `<label class="field">${label}${Array.isArray(type)
      ? `<select name="${k}">${type.map(o => `<option ${o == val ? 'selected' : ''}>${o}</option>`).join('')}</select>`
      : `<input name="${k}" type="${type || 'text'}" value="${esc(type === 'date' ? String(val).slice(0, 10) : val)}" ${need}>`}</label>`;
  }).join('');
  const f = document.createElement('form');
  f.className = 'card form';
  f.innerHTML = `<h2 class="full">${approve ? 'যাচাই করে ভর্তি নিশ্চিত করুন' : rec._row ? 'সংশোধন' : 'নতুন যোগ'}</h2>${inputs}<button class="btn full">${approve ? 'ভর্তি নিশ্চিত করুন' : 'সংরক্ষণ করুন'}</button>`;
  f.elements.Class?.addEventListener('change', () => { f.elements.Batch_Name.outerHTML = batchSelect(f.elements.Class.value, f.elements.Batch_Name.value); });
  f.onsubmit = e => { e.preventDefault(); send(f, approve ? 'approve' : 'save', { sheet, row: rec._row, data: Object.fromEntries(new FormData(f)) }); };
  return f;
}

const bn = v => String(v ?? '').replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const CLASSES = ['১ম', '২য়', '৩য়', '৪র্থ', '৫ম', '৬ষ্ঠ', '৭ম', '৮ম'];
const DAYS = ['শনি-সোম-বুধ', 'রবি-মঙ্গল-বৃহস্পতি'];
const option = (value, text, chosen) => `<option value="${esc(value)}" ${String(value) === String(chosen) ? 'selected' : ''}>${esc(text)}</option>`;

// বিদ্যমান ব্যাচ: বাছাই করা শ্রেণিরগুলো আগে
function batchSelect(cls, chosen = '') {
  const group = (label, list) => {
    const names = [...new Set(list.map(b => String(b.Batch_Name)))];
    return names.length ? `<optgroup label="${label}">${names.map(n => option(n, n, chosen)).join('')}</optgroup>` : '';
  };
  const same = D.Batches.filter(b => String(b.Class) === String(cls));
  const rest = D.Batches.filter(b => !same.some(s => s.Batch_Name === b.Batch_Name));
  return `<select name="Batch_Name" required><option value="">${D.Batches.length ? 'ব্যাচ বাছাই করুন' : 'আগে ব্যাচ যোগ করুন'}</option>${group('এই শ্রেণির ব্যাচ', same)}${group('অন্যান্য ব্যাচ', rest)}</select>`;
}

// "4:30 PM" ↔ "16:30"
const to24 = t => {
  const m = String(t).match(/(\d{1,2})\s*:\s*(\d{2})\s*([AP]M)/i);
  return m ? String(m[1] % 12 + (m[3].toUpperCase() === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + m[2] : '';
};
const to12 = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

function batchForm(rec = {}) {
  const [start, end] = String(rec.Schedule_Time || '').split(/[-–]/).map(to24);
  const chosen = String(rec.Teacher_Name || '').split(',').map(x => x.trim()).filter(Boolean);
  const teachers = [...new Set([...(D.Teachers || []).filter(t => t.Status !== 'Inactive').map(t => String(t.Name)), ...chosen])];
  const f = document.createElement('form');
  f.className = 'card form';
  f.innerHTML = `<h2 class="full">${rec._row ? 'ব্যাচ সংশোধন' : 'নতুন ব্যাচ যোগ করুন'}</h2>
    <label class="field">ব্যাচ আইডি / ব্যাচের নাম<input name="Batch_Name" value="${esc(rec.Batch_Name)}" maxlength="30" required></label>
    <label class="field">শ্রেণি<select name="Class" required><option value="">বাছাই করুন</option>${CLASSES.map((c, i) => option(i + 1, c + ' শ্রেণি', rec.Class)).join('')}</select></label>
    <fieldset class="full choices"><legend>দিন</legend>${DAYS.map(d => `<label><input type="radio" name="Days" value="${d}" ${rec.Days === d ? 'checked' : ''} required>${d}</label>`).join('')}</fieldset>
    <div class="full pair"><label class="field">শুরুর সময়<input type="time" name="start" value="${start || ''}" required></label><label class="field">শেষের সময়<input type="time" name="end" value="${end || ''}" required></label></div>
    <fieldset class="full choices"><legend>শিক্ষক (একাধিক বাছাই করা যাবে)</legend>${teachers.map(t => `<label><input type="checkbox" name="teacher" value="${esc(t)}" ${chosen.includes(t) ? 'checked' : ''}>${esc(t)}</label>`).join('') || '<p class="muted">আগে শিক্ষক যোগ করুন</p>'}</fieldset>
    <button class="btn full">সংরক্ষণ করুন</button>`;
  f.onsubmit = e => {
    e.preventDefault();
    const v = new FormData(f), name = v.get('Batch_Name').trim(), teacher = v.getAll('teacher').join(', ');
    if (!name) return toast('ব্যাচের নাম লিখুন', true);
    if (D.Batches.some(b => b._row !== rec._row && String(b.Batch_Name).trim().toUpperCase() === name.toUpperCase())) return toast('এই নামের ব্যাচ আগে থেকেই আছে', true);
    if (v.get('end') <= v.get('start')) return toast('শেষের সময় শুরুর সময়ের পরে দিন', true);
    if (!teacher) return toast('অন্তত একজন শিক্ষক বাছাই করুন', true);
    send(f, 'save', { sheet: 'Batches', row: rec._row, data: { Batch_ID: name, Batch_Name: name, Class: v.get('Class'), Days: v.get('Days'), Schedule_Time: `${to12(v.get('start'))} - ${to12(v.get('end'))}`, Teacher_Name: teacher } });
  };
  return f;
}

async function send(el, action, body) {
  const b = el.querySelector('button'); b.disabled = true;
  try { await call(action, body); await load(); toast(action === 'deleteNotice' ? 'নোটিশ মুছে ফেলা হয়েছে' : 'সংরক্ষণ হয়েছে'); }
  catch (e) { toast(e.message, true); b.disabled = false; }
}

// তালিকা + সংশোধন ফর্ম
function crud(sheet, list) {
  const f = FIELDS[sheet].slice(0, 5);
  const box = document.createElement('div'); box.className = 'stack';
  box.append(editor(sheet));
  box.insertAdjacentHTML('beforeend', table([...f.map(x => x[1]), ''], list.slice().reverse().map(r => [...f.map(x => esc(r[x[0]])), `<button class="btn btn-sm" data-row="${r._row}">সংশোধন</button>`])));
  box.onclick = e => {
    const row = e.target.dataset.row; if (!row) return;
    box.firstChild.replaceWith(editor(sheet, list.find(x => x._row == row)));
    box.firstChild.scrollIntoView();
  };
  return box;
}

function tabs(names, make) {
  if (!names[tab]) tab = Object.keys(names)[0];
  const nav = document.createElement('div'); nav.className = 'tabs';
  nav.innerHTML = Object.entries(names).map(([k, t]) => `<button class="btn btn-sm ${k === tab ? '' : 'btn-outline'}" data-k="${k}">${t}</button>`).join('');
  nav.onclick = e => { if (e.target.dataset.k) { tab = e.target.dataset.k; render(); } };
  view.append(nav, make(tab));
}

function entry(isExam) {
  const box = document.createElement('form'); box.className = 'stack';
  const classes = [...new Set(D.Students.map(s => String(isExam ? s.Class : s.Batch_Name)))].sort();
  box.innerHTML = `<div class="card form">
    <label class="field">তারিখ<input type="date" name="date" value="${today()}" required></label>
    <label class="field">${isExam ? 'শ্রেণি' : 'ব্যাচ'}<select name="group" required><option value="">বাছাই করুন</option>${classes.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
    ${isExam ? '<label class="field">পরীক্ষার নাম<input name="exam" required></label><label class="field">বিষয়<input name="subject" required></label><label class="field">পূর্ণমান<input name="total" type="number" min="1" value="100" required></label>' : ''}
    </div><div></div><button class="btn">${isExam ? 'নম্বর সংরক্ষণ' : 'হাজিরা সংরক্ষণ'}</button>`;
  let list = [];
  box.elements.group.onchange = () => {
    list = D.Students.filter(s => String(isExam ? s.Class : s.Batch_Name) === box.elements.group.value && s.Status !== 'Inactive');
    box.children[1].innerHTML = table(['আইডি', 'নাম', isExam ? 'প্রাপ্ত নম্বর' : 'উপস্থিত'], list.map((s, i) => [esc(s.Student_ID), esc(s.Name), isExam ? `<input type="number" name="m${i}" min="0" step="0.5" style="max-width:7rem">` : `<input type="checkbox" name="m${i}" checked style="width:28px;height:28px">`]));
  };
  box.onsubmit = e => {
    e.preventDefault();
    const v = box.elements;
    const items = list.map((s, i) => isExam
      ? v['m' + i].value !== '' && { Exam_ID: `${v.date.value}-${v.group.value}-${v.exam.value.trim()}`.slice(0, 40), Exam_Date: v.date.value, Exam_Name: v.exam.value.trim(), Class: s.Class, Student_ID: s.Student_ID, Subject: v.subject.value.trim(), Marks_Obtained: Number(v['m' + i].value), Total_Marks: Number(v.total.value) }
      : { Date: v.date.value, Batch_Name: s.Batch_Name, Student_ID: s.Student_ID, Name: s.Name, Status: v['m' + i].checked ? 'Present' : 'Absent' }).filter(Boolean);
    if (items.length) send(box, 'bulk', { sheet: isExam ? 'Results' : 'Attendance', items });
  };
  return box;
}

const sum = list => list.reduce((t, x) => t + Number(x.Amount || 0), 0);
const card = (t, v) => `<div class="card stat">${t}<strong>${esc(v)}</strong></div>`;

const PAGES = {
  dashboard() {
    const pending = D.Admissions.filter(a => a.Status === 'Pending');
    view.innerHTML = `<h1>স্বাগতম, ${esc(D.user.name)}</h1><div class="grid">${card('শিক্ষার্থী', D.Students.filter(s => s.Status !== 'Inactive').length)}${card('শিক্ষক', D.Teachers.length)}${card('ব্যাচ', D.Batches.length)}${card('নতুন আবেদন', pending.length)}${card('আজ উপস্থিত', D.Attendance.filter(a => String(a.Date).startsWith(today()) && a.Status === 'Present').length)}${card('মোট আয় ৳', sum(D.Fees))}${card('মোট ব্যয় ৳', sum(D.Expenses))}${card('স্থিতি ৳', sum(D.Fees) - sum(D.Expenses))}</div>`;
  },
  profile() {
    const m = D.me || {};
    if (D.user.role === 'teacher') {
      view.innerHTML = `${teacherProfile(m)}<h2>বেতন প্রাপ্তি</h2>${table(['মাস', 'পেয়েছেন'], MONTHS.map(x => [x, D.salary.some(s => s.Month === x && s.Category === 'শিক্ষক বেতন') ? '✅ হ্যাঁ' : 'না']))}`;
    } else {
      const present = D.Attendance.filter(a => a.Status === 'Present').length, total = D.Attendance.length;
      view.innerHTML = `${studentProfile(m, (D.Batches || [])[0])}
        <div class="grid">${card('উপস্থিতির হার', total ? bn(Math.round(present / total * 100)) + '%' : '—')}${card('উপস্থিত দিন', bn(present) + ' / ' + bn(total))}${card('মোট পরিশোধ', '৳' + bn(sum(D.Fees)))}</div>
        <h2>সাম্প্রতিক উপস্থিতি</h2>${table(['তারিখ', 'অবস্থা'], D.Attendance.slice(-10).reverse().map(a => [esc(dateText(a.Date)), a.Status === 'Present' ? '<span class="badge success">উপস্থিত</span>' : '<span class="badge danger">অনুপস্থিত</span>']))}
        <h2>বেতন ও ফি</h2>${cols(D.Fees, ['Month', 'Fee_Type', 'Amount', 'Receipt_No'], ['মাস', 'ধরন', 'টাকা', 'রশিদ'])}`;
    }
    setAvatar(view, D.photo);
  },
  results() { view.innerHTML = '<h1>ফলাফল</h1>' + cols(D.Results.slice().reverse(), ['Exam_Name', 'Subject', 'Marks_Obtained', 'Total_Marks'], ['পরীক্ষা', 'বিষয়', 'প্রাপ্ত', 'পূর্ণমান']); },
  attendance() { view.innerHTML = '<h1>শিক্ষার্থী হাজিরা</h1>'; view.append(entry(false)); },
  exam() {
    view.innerHTML = '<h1>পরীক্ষা ও নম্বর</h1>'; view.append(entry(true));
    view.insertAdjacentHTML('beforeend', cols(D.Results.slice(-30).reverse(), ['Exam_Name', 'Student_ID', 'Subject', 'Marks_Obtained'], ['পরীক্ষা', 'আইডি', 'বিষয়', 'নম্বর']));
  },
  manage() { hub('ম্যানেজ', [['attendance', 'হাজিরা'], ['exam', 'পরীক্ষা ও নম্বর এন্ট্রি'], ['students', 'শিক্ষার্থী'], ['admissions', 'ভর্তি আবেদন'], ['batches', 'ব্যাচ যোগ'], ...(boss() ? [] : [['notices', 'নোটিশ']])]); },
  more() {
    hub('আরও', [['notices', 'নোটিশ তৈরি'], ['teachers', 'শিক্ষক যোগ'], ['settings', 'অনুমতি ও পাসওয়ার্ড'], ...(D.user.role === 'admin' ? [['audit', 'লগ']] : [])]);
    view.insertAdjacentHTML('beforeend', '<button class="btn btn-danger" id="out">লগআউট</button>');
    $('#out').onclick = () => logout();
  },
  students() { studentsPage(); },
  batches() {
    view.innerHTML = '<h1>ব্যাচ</h1>';
    const box = document.createElement('div'); box.className = 'stack';
    box.append(batchForm());
    box.insertAdjacentHTML('beforeend', table(['ব্যাচ', 'শ্রেণি', 'দিন', 'সময়', 'শিক্ষক', ''], D.Batches.map(b => [...['Batch_Name', 'Class', 'Days', 'Schedule_Time', 'Teacher_Name'].map(k => esc(b[k])), `<button class="btn btn-sm" data-row="${b._row}">সংশোধন</button>`])));
    box.onclick = e => {
      const row = e.target.dataset.row; if (!row) return;
      box.firstChild.replaceWith(batchForm(D.Batches.find(b => b._row == row)));
      box.firstChild.scrollIntoView();
    };
    view.append(box);
  },
  notices() { list('নোটিশ', 'Notices'); },
  teachers() { teachersPage(); },
  admissions() {
    view.innerHTML = '<h1>ভর্তি আবেদন</h1>';
    const box = document.createElement('div'); box.className = 'stack';
    box.innerHTML = table(['নাম', 'শ্রেণি', 'মোবাইল', ''], D.Admissions.filter(a => a.Status === 'Pending').map(a => [esc(a.Student_Name), esc(a.Class), esc(a.Guardian_Phone), `<button class="btn btn-sm" data-row="${a._row}">যাচাই করুন</button>`]));
    box.onclick = e => {
      const a = D.Admissions.find(x => x._row == e.target.dataset.row); if (!a) return;
      box.replaceChildren(editor('Students', { ...a, Name: a.Student_Name, Status: 'Active' }, true));
    };
    view.append(box);
  },
  money() {
    const summary = (title, n) => {
      const m = {};
      const add = (rows, key, i) => rows.forEach(x => { const d = String(x[key] || '').slice(0, n); if (d) (m[d] ||= [0, 0])[i] += Number(x.Amount || 0); });
      add(D.Fees, 'Payment_Date', 0); add(D.Expenses, 'Date', 1);
      return `<h2>${title}</h2>` + table(['সময়', 'আয়', 'ব্যয়', 'স্থিতি'], Object.keys(m).sort().reverse().slice(0, 31).map(d => [esc(d), m[d][0], m[d][1], m[d][0] - m[d][1]]));
    };
    view.innerHTML = `<h1>ফান্ড</h1><div class="grid">${card('মোট আয় ৳', sum(D.Fees))}${card('মোট ব্যয় ৳', sum(D.Expenses))}${card('স্থিতি ৳', sum(D.Fees) - sum(D.Expenses))}</div>`;
    tabs({ Fees: 'বেতন কালেকশন', Expenses: 'শিক্ষক পেমেন্ট ও ব্যয়', Daily: 'দৈনিক হিসাব', Monthly: 'মাসিক হিসাব' }, k => {
      if (D[k]) return crud(k, D[k]);
      const box = document.createElement('div'); box.className = 'stack';
      box.innerHTML = k === 'Daily' ? summary('দৈনিক হিসাব', 10) : summary('মাসিক হিসাব', 7);
      return box;
    });
  },
  about() {
    view.innerHTML = `<h1>About</h1><div class="card"><h2>${esc(CONFIG.CENTER_NAME)}</h2><p>${esc(CONFIG.ADDRESS)}<br>মোবাইল: ${esc(CONFIG.PHONE)}</p><p class="muted">শিক্ষার্থী ভর্তি, হাজিরা, পরীক্ষা ও হিসাব ব্যবস্থাপনার ওয়েব অ্যাপ।</p></div>
      <div class="card"><h2>অ্যাপ আপডেট</h2><p>নতুন সংস্করণ ডাউনলোড হলে ফাইলটি খুলে Install চাপুন।</p><button class="btn" id="update">আপডেট করুন</button></div>`;
    $('#update').onclick = () => { toast('আপডেট ডাউনলোড শুরু হচ্ছে…'); location.assign(['https://github.com', 'BadhonCR/kcc/releases/latest/download/KCC.apk'].join('/')); };
  },
  settings() {
    view.innerHTML = '<h1>সেটিং</h1><h2>শিক্ষকের ম্যানেজ অনুমতি</h2>' + D.Teachers.map(t => `<label class="card" style="display:flex;gap:.75rem;align-items:center"><input type="checkbox" data-row="${t._row}" ${t.Can_Manage === 'Yes' ? 'checked' : ''} style="width:28px;height:28px">${esc(t.Name)}</label>`).join('');
    view.onchange = async e => {
      const row = +e.target.dataset.row; if (!row) return;
      try { await call('save', { sheet: 'Teachers', row, data: { Can_Manage: e.target.checked ? 'Yes' : 'No' } }); await load(); } catch (err) { toast(err.message, true); }
    };
    if (D.user.role !== 'admin') return;
    const f = document.createElement('form'); f.className = 'card form';
    f.innerHTML = '<h2 class="full">পাসওয়ার্ড পরিবর্তন</h2><label class="field">কার<select name="Key"><option value="ADMIN_PASS">অ্যাডমিন</option><option value="MOD_PASS">মডারেটর</option></select></label><label class="field">নতুন পাসওয়ার্ড<input name="Value" class="secret" type="text" autocomplete="off" minlength="6" required></label><button class="btn full">পরিবর্তন করুন</button>';
    f.onsubmit = e => { e.preventDefault(); send(f, 'password', { data: Object.fromEntries(new FormData(f)) }); };
    view.append(f);
  },
  audit() { view.innerHTML = '<h1>সাম্প্রতিক পরিবর্তন</h1>' + cols(D.Audit_Log || [], ['Timestamp', 'User_ID', 'Action', 'Details'], ['সময়', 'ইউজার', 'কাজ', 'বিস্তারিত']); }
};

const boss = () => ['admin', 'moderator'].includes(D.user.role);
const hub = (title, items) => view.innerHTML = `<h1>${title}</h1><div class="hub">${items.map(([k, t]) => `<a class="card" href="${k === 'students' ? 'students.html' : '#' + k}">${t}</a>`).join('')}</div>`;
const list = (title, sheet) => { view.innerHTML = `<h1>${title}</h1>`; view.append(crud(sheet, D[sheet] || [])); };

function render() {
  const r = D.user.role;
  const allowed = r === 'student' ? ['profile', 'results'] : r === 'teacher' ? ['profile', 'attendance', 'exam', ...(D.user.canManage ? ['manage', 'students', 'admissions', 'batches', 'notices'] : [])] : ['dashboard', 'manage', 'attendance', 'exam', 'students', 'admissions', 'batches', 'money', 'more', 'reports', 'notices', 'teachers', 'settings', 'about', ...(r === 'admin' ? ['audit'] : [])];
  const own = document.body.dataset.page;
  let page = own || location.hash.slice(1);
  if (own && !allowed.includes(own)) return location.replace('login.html');
  if (!own && page === 'students' && allowed.includes(page)) return location.replace('students.html');
  if (!own && page === 'exam' && allowed.includes(page)) return location.replace('exam.html');
  if (!allowed.includes(page)) { page = allowed[0]; history.replaceState(null, '', '#' + page); }
  buildNav(); view.onchange = null; PAGES[page](); touched = false;
}

let seq = 0, touched = false;
['input', 'click'].forEach(type => view.addEventListener(type, () => touched = true));

function cached() {
  try {
    const c = JSON.parse(sessionStorage.getItem('kc_boot'));
    return c.token === session().token && Date.now() - c.at < 300000 ? c.data : null;
  } catch { return null; }
}

// quiet: পুরোনো তথ্য দেখানো অবস্থায় ব্যবহারকারী কিছু লিখলে পাতা নতুন করে আঁকা হয় না
async function load(quiet) {
  const n = ++seq, data = await call('boot');
  if (n !== seq) return;
  const unchanged = JSON.stringify(data) === JSON.stringify(D);
  D = data;
  localStorage.setItem('kc', JSON.stringify({ token: session().token, user: D.user }));
  try { sessionStorage.setItem('kc_boot', JSON.stringify({ token: session().token, at: Date.now(), data })); } catch {}
  if (!(quiet && (touched || unchanged))) render();
}
const open_ = () => {
  const old = cached();
  if (old) { D = old; render(); return load(true).catch(() => {}); }
  view.innerHTML = '<div class="loader"></div>';
  load().catch(e => view.innerHTML = `<p class="empty">${esc(e.message)}। পাতাটি আবার লোড করুন।</p>`);
};

form.onsubmit = async e => {
  e.preventDefault();
  const b = form.querySelector('button'); b.disabled = true; $('#err').textContent = '';
  try {
    const res = await apiPost('login', Object.fromEntries(new FormData(form)));
    localStorage.setItem('kc', JSON.stringify(res));
    form.hidden = true; form.reset(); buildNav(); open_();
  } catch (err) { $('#err').textContent = err.message; }
  b.disabled = false;
};
addEventListener('hashchange', () => D && render());
// pro.js লোড হওয়ার পর প্রথমবার পাতা আঁকা হয়
addEventListener('DOMContentLoaded', () => { if (session()) open_(); else form.hidden = false; });
