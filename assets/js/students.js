// শিক্ষার্থীর তালিকা, ফিল্টার ও ভর্তি ফর্ম (students.html)
const filters = { status: 'Active', cls: '', school: '', batch: '', gender: '', from: '', to: '', q: '' };
const isFormer = s => s.Status === 'Inactive';
const uniq = key => [...new Set(D.Students.map(s => String(s[key] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'bn'));

let filtersOpen = false, limit = 30;

// কার্ড পর্দায় এলে ছবি আনা হয়, একবার আনা ছবি মনে রাখা হয়
const photos = new Map();
const photoWatch = new IntersectionObserver(entries => entries.forEach(async ({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  photoWatch.unobserve(target);
  const s = D.Students.find(x => x._row == target.dataset.photoRow);
  if (!s) return;
  if (!photos.has(s.Photo_URL)) photos.set(s.Photo_URL, call('photo', { sheet: 'Students', row: s._row }));
  try {
    const url = await photos.get(s.Photo_URL);
    if (url) target.replaceChildren(Object.assign(new Image(), { src: url, alt: '' }));
  } catch { photos.delete(s.Photo_URL); }
}), { rootMargin: '200px' });

function studentsPage() {
  const former = D.Students.filter(isFormer).length, current = D.Students.length - former;
  const fresh = D.Students.filter(s => !isFormer(s) && String(s.Admission_Date || '').slice(0, 7) === today().slice(0, 7)).length;
  view.innerHTML = `<div class="page-head"><div><h1>শিক্ষার্থী</h1><p class="muted">২০২৭ সেশনের শিক্ষার্থী ব্যবস্থাপনা</p></div><button class="btn btn-accent" id="add">+ নতুন শিক্ষার্থী যোগ করুন</button></div>
    <div class="stats">${[['বর্তমান', current], ['প্রাক্তন', former], ['এ মাসে ভর্তি', fresh]].map(([t, n]) => `<div><strong>${bn(n)}</strong><span>${t}</span></div>`).join('')}</div>`;
  $('#add').onclick = () => studentForm();

  const select = (key, label, items) => `<label class="field">${label}<select name="${key}">${items.map(([v, t]) => option(v, t, filters[key])).join('')}</select></label>`;
  const all = list => [['', 'সব'], ...list.map(x => [x, x])];
  const panel = document.createElement('form');
  panel.className = 'toolbar';
  panel.innerHTML = `<input name="q" type="search" aria-label="শিক্ষার্থী খুঁজুন" placeholder="নাম, আইডি বা মোবাইল" value="${esc(filters.q)}">
    <button type="button" class="btn btn-outline" id="toggle" aria-controls="filterPanel" aria-expanded="${filtersOpen}">ফিল্টার <span class="count" hidden></span></button>
    <div class="card stack" id="filterPanel" ${filtersOpen ? '' : 'hidden'}><div class="filters">
    ${select('status', 'ধরন', [['Active', 'বর্তমান'], ['Inactive', 'প্রাক্তন'], ['', 'সবাই']])}
    ${select('cls', 'শ্রেণি', [['', 'সব'], ...CLASSES.map((c, i) => [i + 1, c])])}
    ${select('school', 'বিদ্যালয়', all(uniq('School_Name')))}
    ${select('batch', 'ব্যাচ', all(uniq('Batch_Name')))}
    ${select('gender', 'লিঙ্গ', all(['ছেলে', 'মেয়ে', 'অন্যান্য']))}
    <label class="field">ভর্তি: থেকে<input type="date" name="from" value="${filters.from}"></label>
    <label class="field">ভর্তি: পর্যন্ত<input type="date" name="to" value="${filters.to}"></label>
    </div><button type="button" class="btn btn-outline btn-sm" id="clear">ফিল্টার মুছুন</button></div>`;
  const out = document.createElement('div'); out.className = 'stack';
  view.append(panel, out);

  const show = () => {
    const f = filters, q = f.q.trim().toLowerCase();
    const used = ['cls', 'school', 'batch', 'gender', 'from', 'to'].filter(k => f[k]).length + (f.status !== 'Active');
    const count = panel.querySelector('.count'); count.textContent = bn(used); count.hidden = !used;
    const list = D.Students.filter(s => {
      const date = String(s.Admission_Date || '').slice(0, 10);
      return (!f.status || isFormer(s) === (f.status === 'Inactive'))
        && (!f.cls || String(s.Class) === f.cls)
        && (!f.school || String(s.School_Name).trim() === f.school)
        && (!f.batch || String(s.Batch_Name).trim() === f.batch)
        && (!f.gender || s.Gender === f.gender)
        && (!f.from || date >= f.from)
        && (!f.to || (date && date <= f.to))
        && (!q || [s.Name, s.Name_English, s.Student_ID, phoneText(s.Guardian_Phone)].join(' ').toLowerCase().includes(q));
    }).sort((a, b) => a.Class - b.Class || String(a.Name).localeCompare(String(b.Name), 'bn'));
    const cards = list.slice(0, limit).map(s => {
      const phone = esc(phoneText(s.Guardian_Phone));
      return `<article class="student">
        <header><span class="initial" aria-hidden="true" ${s.Photo_URL ? `data-photo-row="${s._row}"` : ''}>${esc(String(s.Name || '?').trim()[0])}</span>
        <div><h3>${esc(s.Name)}</h3><small>${esc(s.Student_ID)}</small></div>
        <span class="badge ${isFormer(s) ? 'warning' : 'success'}">${isFormer(s) ? 'প্রাক্তন' : 'বর্তমান'}</span></header>
        <dl>${[['শ্রেণি', CLASSES[s.Class - 1] || s.Class], ['ব্যাচ', s.Batch_Name], ['বিদ্যালয়', s.School_Name], ['ভর্তি', dateText(s.Admission_Date)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}
        <div><dt>মোবাইল</dt><dd>${phone ? `<a href="tel:${phone}">${phone}</a>` : '—'}</dd></div></dl>
        <footer><button class="btn btn-sm btn-outline" data-do="view" data-row="${s._row}">প্রোফাইল</button><button class="btn btn-sm" data-do="edit" data-row="${s._row}">সংশোধন</button></footer></article>`;
    }).join('');
    out.innerHTML = `<p class="muted" role="status">মোট ${bn(list.length)} জন</p>
      ${list.length ? `<div class="students">${cards}</div>` : '<p class="empty">কোনো শিক্ষার্থী পাওয়া যায়নি</p>'}
      ${list.length > limit ? '<button class="btn btn-outline" data-do="more">আরও দেখুন</button>' : ''}`;
    out.querySelectorAll('[data-photo-row]').forEach(x => photoWatch.observe(x));
  };
  panel.oninput = panel.onchange = e => { if (e.target.name) { filters[e.target.name] = e.target.value; limit = 30; show(); } };
  panel.onsubmit = e => e.preventDefault();
  $('#toggle').onclick = () => {
    filtersOpen = !filtersOpen;
    $('#filterPanel').hidden = !filtersOpen;
    $('#toggle').setAttribute('aria-expanded', filtersOpen);
  };
  $('#clear').onclick = () => { Object.keys(filters).forEach(k => filters[k] = k === 'status' ? 'Active' : ''); limit = 30; studentsPage(); };
  out.onclick = e => {
    const b = e.target.closest('[data-do]'); if (!b) return;
    if (b.dataset.do === 'more') { limit += 30; return show(); }
    const s = D.Students.find(x => x._row == b.dataset.row);
    b.dataset.do === 'edit' ? studentForm(s) : studentView(s);
  };
  show();
}

function studentView(s) {
  view.innerHTML = `<div class="actions"><button class="btn" id="edit">সংশোধন করুন</button><button class="btn btn-outline" id="back">তালিকায় ফিরুন</button></div>${studentProfile(s, D.Batches.find(b => String(b.Batch_Name) === String(s.Batch_Name)))}`;
  $('#edit').onclick = () => studentForm(s);
  $('#back').onclick = () => studentsPage();
  scrollTo(0, 0);
  const shown = view.querySelector('.profile');
  if (s.Photo_URL) call('photo', { sheet: 'Students', row: s._row }).then(url => setAvatar(shown, url)).catch(() => {});
}

function studentForm(rec = {}) {
  const val = k => esc(rec[k]);
  const input = (k, label, attrs = '') => `<label class="field">${label}<input name="${k}" value="${val(k)}" ${attrs}></label>`;
  const select = (k, label, items, attrs = '') => `<label class="field">${label}<select name="${k}" ${attrs}>${items.map(([v, t]) => option(v, t, rec[k])).join('')}</select></label>`;
  const pickList = list => [['', 'বাছাই করুন'], ...list.map(x => [x, x])];
  const address = p => `<fieldset class="full form" data-p="${p}" style="border:0;min-width:0">
    <label class="field">বিভাগ<select name="${p}_Division"></select></label><label class="field">জেলা<select name="${p}_District"></select></label>
    <label class="field">উপজেলা/থানা<select name="${p}_Upazila"></select></label><label class="field" hidden>উপজেলা/থানার নাম<input name="${p}_Other"></label>
    ${input(p + '_Village', 'গ্রাম/মহল্লা/রোড নম্বর')}</fieldset>`;
  const known = SCHOOLS.includes(rec.School_Name);

  view.innerHTML = '';
  const f = document.createElement('form');
  f.className = 'card form'; f.autocomplete = 'off';
  f.innerHTML = `<h1 class="full">${rec._row ? 'শিক্ষার্থী সংশোধন: ' + val('Student_ID') : 'নতুন শিক্ষার্থী'}</h1>
    <p class="full muted">* চিহ্নিত ঘরগুলো অবশ্যই পূরণ করতে হবে।</p>
    ${input('Name', 'শিক্ষার্থীর নাম (বাংলা) *', 'required')}
    ${input('Name_English', 'শিক্ষার্থীর নাম (ইংরেজি) *', `pattern="[A-Za-z .'\\-]+" title="ইংরেজি অক্ষরে লিখুন" ${rec._row ? '' : 'required'}`)}
    <label class="field">জন্মতারিখ<input type="date" name="DOB" value="${esc(String(rec.DOB || '').slice(0, 10))}" max="${today()}"></label>
    ${select('Gender', 'লিঙ্গ', pickList(['ছেলে', 'মেয়ে', 'অন্যান্য']))}
    ${select('Religion', 'ধর্ম', pickList(['হিন্দু', 'মুসলিম', 'বৌদ্ধ', 'খ্রিষ্টান']))}
    <div class="field full" data-photo></div>
    ${select('Class', 'শ্রেণি *', [['', 'বাছাই করুন'], ...CLASSES.map((c, i) => [i + 1, c + ' শ্রেণি'])], 'required')}
    <label class="field">অধ্যয়নরত বিদ্যালয় *<select id="pick" required>${[['', 'বাছাই করুন'], ...SCHOOLS.map(x => [x, x]), ['other', OTHER]].map(([v, t]) => option(v, t, known ? rec.School_Name : rec.School_Name ? 'other' : '')).join('')}</select></label>
    <label class="field" id="otherSchool" ${known || !rec.School_Name ? 'hidden' : ''}>বিদ্যালয়ের নাম *<input name="School_Name" value="${val('School_Name')}"></label>
    <label class="field">ব্যাচ *<span id="batchBox">${batchSelect(rec.Class, rec.Batch_Name)}</span></label>
    <label class="field">ভর্তির তারিখ *<input type="date" name="Admission_Date" value="${esc(String(rec.Admission_Date || today()).slice(0, 10))}" required></label>
    ${input('Monthly_Fee', 'মাসিক বেতন', 'type="number" min="0" inputmode="numeric"')}
    ${select('Status', 'ধরন', [['Active', 'বর্তমান'], ['Inactive', 'প্রাক্তন']])}
    ${input('Father_Name', 'পিতার নাম')}
    ${input('Mother_Name', 'মাতার নাম')}
    ${input('Local_Guardian', 'পিতা-মাতার অবর্তমানে অভিভাবক', 'placeholder="নাম ও সম্পর্ক"')}
    <label class="field">অভিভাবকের মোবাইল *<input name="Guardian_Phone" type="tel" inputmode="numeric" placeholder="01XXXXXXXXX" value="${esc(phoneText(rec.Guardian_Phone))}" required></label>
    <h2 class="full">বর্তমান ঠিকানা</h2>${address('Present')}
    <h2 class="full">স্থায়ী ঠিকানা</h2>
    <label class="full"><input type="checkbox" id="sameAddress"> বর্তমান ঠিকানার মতোই</label>${address('Permanent')}
    <div class="full actions"><button class="btn">সংরক্ষণ করুন</button><button type="button" class="btn btn-outline" id="cancel">ফিরে যান</button></div>`;
  view.append(f);
  scrollTo(0, 0);
  const q = s => f.querySelector(s), el = n => f.elements[n];
  q('#cancel').onclick = () => studentsPage();

  q('#pick').onchange = e => {
    const other = e.target.value === 'other';
    q('#otherSchool').hidden = !other;
    el('School_Name').value = other ? '' : e.target.value;
    el('School_Name').required = other;
  };
  el('Class').onchange = () => q('#batchBox').innerHTML = batchSelect(el('Class').value, el('Batch_Name').value);

  // ঠিকানা: বিভাগ → জেলা → উপজেলা
  const fill = (s, list, v) => { s.replaceChildren(new Option('বাছাই করুন', ''), ...list.map(x => new Option(x))); s.value = list.includes(v) ? v : ''; };
  const cascade = (p, v = {}) => {
    const d = el(p + '_Division'), z = el(p + '_District'), u = el(p + '_Upazila'), o = el(p + '_Other');
    const div = v.d ?? d.value, dist = v.z ?? z.value, up = v.u ?? u.value;
    fill(d, Object.keys(GEO), div);
    fill(z, Object.keys(GEO[d.value] || {}), dist);
    const list = GEO[d.value]?.[z.value];
    const custom = up && list && !list.includes(up);
    fill(u, list ? [...list, OTHER] : [], custom ? OTHER : up);
    if (custom && up !== OTHER) o.value = up;
    o.closest('label').hidden = u.value !== OTHER;
  };
  const saved = p => ({ d: rec[p + '_Division'] || '', z: rec[p + '_District'] || '', u: rec[p + '_Upazila'] || '' });
  ['Present', 'Permanent'].forEach(p => cascade(p, saved(p)));
  const syncSame = () => {
    const on = q('#sameAddress').checked;
    if (on) {
      cascade('Permanent', { d: el('Present_Division').value, z: el('Present_District').value, u: el('Present_Upazila').value });
      ['Other', 'Village'].forEach(k => el('Permanent_' + k).value = el('Present_' + k).value);
    }
    q('[data-p=Permanent]').disabled = on;
  };
  f.addEventListener('change', e => {
    const m = e.target.name?.match(/^(Present|Permanent)_(Division|District|Upazila)$/);
    if (m) cascade(m[1]);
    syncSame();
  });

  const picker = photoPicker(q('[data-photo]'));
  if (rec.Photo_URL) call('photo', { sheet: 'Students', row: rec._row }).then(url => picker.show(url)).catch(() => {});

  f.onsubmit = e => {
    e.preventDefault();
    if (picker.busy) return toast('ছবি প্রস্তুত হওয়া পর্যন্ত অপেক্ষা করুন', true);
    syncSame();
    const data = {};
    [...f.elements].forEach(x => { if (x.name) data[x.name] = x.value.trim(); });
    if (!data.School_Name) return toast('বিদ্যালয়ের নাম দিন', true);
    if (data.Guardian_Phone.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '').replace(/^88/, '').replace(/^0/, '').length !== 10) return toast('সঠিক মোবাইল নম্বর দিন', true);
    ['Present', 'Permanent'].forEach(p => {
      if (data[p + '_Upazila'] === OTHER) data[p + '_Upazila'] = data[p + '_Other'];
      delete data[p + '_Other'];
    });
    const photo = picker.data();
    if (photo) data.Photo = photo;
    send(f, 'save', { sheet: 'Students', row: rec._row, data });
  };
}
