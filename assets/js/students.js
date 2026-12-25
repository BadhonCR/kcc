// শিক্ষার্থীর তালিকা, ফিল্টার ও ভর্তি ফর্ম (students.html)
const filters = { status: 'Active', cls: '', school: '', batch: '', gender: '', from: '', to: '', q: '' };
const isFormer = s => s.Status === 'Inactive';
const uniq = key => [...new Set(D.Students.map(s => String(s[key] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'bn'));
const phoneText = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? '0' + d : String(p || ''); };

function studentsPage() {
  view.innerHTML = `<div class="card-head"><h1>শিক্ষার্থী</h1><button class="btn btn-accent" id="add">নতুন শিক্ষার্থী যোগ করুন</button></div>`;
  $('#add').onclick = () => studentForm();

  const select = (key, label, items) => `<label class="field">${label}<select name="${key}">${items.map(([v, t]) => option(v, t, filters[key])).join('')}</select></label>`;
  const all = list => [['', 'সব'], ...list.map(x => [x, x])];
  const panel = document.createElement('form');
  panel.className = 'card stack';
  panel.innerHTML = `<label class="field">খুঁজুন<input name="q" type="search" placeholder="নাম, আইডি বা মোবাইল" value="${esc(filters.q)}"></label>
    <div class="filters">
    ${select('status', 'ধরন', [['Active', 'বর্তমান'], ['Inactive', 'প্রাক্তন'], ['', 'সবাই']])}
    ${select('cls', 'শ্রেণি', [['', 'সব'], ...CLASSES.map((c, i) => [i + 1, c])])}
    ${select('school', 'বিদ্যালয়', all(uniq('School_Name')))}
    ${select('batch', 'ব্যাচ', all(uniq('Batch_Name')))}
    ${select('gender', 'লিঙ্গ', all(['ছেলে', 'মেয়ে', 'অন্যান্য']))}
    <label class="field">ভর্তি: থেকে<input type="date" name="from" value="${filters.from}"></label>
    <label class="field">ভর্তি: পর্যন্ত<input type="date" name="to" value="${filters.to}"></label>
    </div>
    <button type="button" class="btn btn-outline btn-sm" id="clear">ফিল্টার মুছুন</button>`;
  const out = document.createElement('div'); out.className = 'stack';
  view.append(panel, out);

  const show = () => {
    const f = filters, q = f.q.trim().toLowerCase();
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
    out.innerHTML = `<p class="muted" role="status">মোট ${bn(list.length)} জন</p>` + table(['নাম', 'আইডি', 'শ্রেণি', 'ব্যাচ', 'বিদ্যালয়', 'মোবাইল', 'ভর্তির তারিখ', 'ধরন', ''], list.map(s => [
      esc(s.Name), esc(s.Student_ID), esc(s.Class), esc(s.Batch_Name), esc(s.School_Name),
      `<a href="tel:${esc(phoneText(s.Guardian_Phone))}">${esc(phoneText(s.Guardian_Phone))}</a>`,
      esc(String(s.Admission_Date || '').slice(0, 10)),
      isFormer(s) ? '<span class="badge warning">প্রাক্তন</span>' : '<span class="badge success">বর্তমান</span>',
      `<button class="btn btn-sm" data-row="${s._row}">দেখুন ও সংশোধন</button>`]));
  };
  panel.oninput = panel.onchange = e => { if (e.target.name) { filters[e.target.name] = e.target.value; show(); } };
  panel.onsubmit = e => e.preventDefault();
  $('#clear').onclick = () => { Object.keys(filters).forEach(k => filters[k] = k === 'status' ? 'Active' : ''); studentsPage(); };
  out.onclick = e => { const row = e.target.dataset.row; if (row) studentForm(D.Students.find(s => s._row == row)); };
  show();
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
    <div class="field full">শিক্ষার্থীর ছবি${rec.Photo_URL ? ' <small class="muted">ছবি আছে। বদলাতে নতুন ছবি দিন।</small>' : ''}
      <input type="file" accept="image/*" id="photo">
      <div id="crop" class="stack" hidden><canvas class="cropper" width="300" height="300"></canvas>
      <label>ছোট–বড় করুন <input type="range" id="zoom" min="1" max="3" step="0.05" value="1"></label>
      <small class="muted">ছবিটি টেনে মুখ মাঝখানে আনুন।</small></div></div>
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

  // ছবি: বর্গাকার ৩০০×৩০০, সর্বোচ্চ ১০০ KB
  const cv = q('canvas'), g = cv.getContext('2d'), zoom = q('#zoom');
  let img = null, at;
  const draw = () => {
    const s = Math.min(img.width, img.height) / zoom.value;
    at.x = Math.min(Math.max(at.x, s / 2), img.width - s / 2);
    at.y = Math.min(Math.max(at.y, s / 2), img.height - s / 2);
    g.drawImage(img, at.x - s / 2, at.y - s / 2, s, s, 0, 0, 300, 300);
  };
  q('#photo').onchange = async e => {
    const file = e.target.files[0]; img = null; q('#crop').hidden = true;
    if (!file) return;
    const next = new Image(); next.src = URL.createObjectURL(file);
    try { await next.decode(); } catch { return toast('এই ছবিটি খোলা যাচ্ছে না, JPG বা PNG দিন', true); }
    URL.revokeObjectURL(next.src);
    img = next; zoom.value = 1; at = { x: img.width / 2, y: Math.min(img.width, img.height) / 2 };
    q('#crop').hidden = false; draw();
  };
  zoom.oninput = () => img && draw();
  cv.onpointerdown = e => cv.setPointerCapture(e.pointerId);
  cv.onpointermove = e => {
    if (!img || !cv.hasPointerCapture(e.pointerId)) return;
    const k = Math.min(img.width, img.height) / zoom.value / cv.clientWidth;
    at.x -= e.movementX * k; at.y -= e.movementY * k; draw();
  };

  f.onsubmit = e => {
    e.preventDefault();
    syncSame();
    const data = {};
    [...f.elements].forEach(x => { if (x.name) data[x.name] = x.value.trim(); });
    if (!data.School_Name) return toast('বিদ্যালয়ের নাম দিন', true);
    if (data.Guardian_Phone.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '').replace(/^88/, '').replace(/^0/, '').length !== 10) return toast('সঠিক মোবাইল নম্বর দিন', true);
    ['Present', 'Permanent'].forEach(p => {
      if (data[p + '_Upazila'] === OTHER) data[p + '_Upazila'] = data[p + '_Other'];
      delete data[p + '_Other'];
    });
    if (img) {
      let quality = .92, url = cv.toDataURL('image/jpeg', quality);
      while (url.length * .75 > 100000 && quality > .3) url = cv.toDataURL('image/jpeg', quality -= .1);
      data.Photo = url;
    }
    send(f, 'save', { sheet: 'Students', row: rec._row, data });
  };
}
