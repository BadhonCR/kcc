// শিক্ষক যোগ ও সংশোধন
const SUBJECTS = ['বাংলা', 'ইংরেজি', 'গণিত', 'বাওবি', 'বিজ্ঞান', 'ধর্ম', 'আইসিটি'];

function teacherForm(rec = {}) {
  const chosen = String(rec.Subject || '').split(',').map(x => x.trim());
  const mine = rec._row ? teacherBatches(rec.Name) : [];
  const batches = [...new Set(D.Batches.map(b => String(b.Batch_Name)))];
  const checks = (name, list, on) => list.map(x => `<label><input type="checkbox" name="${name}" value="${esc(x)}" ${on.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('');
  const date = k => esc(String(rec[k] || '').slice(0, 10));
  const f = document.createElement('form');
  f.className = 'card form'; f.autocomplete = 'off';
  f.innerHTML = `<h2 class="full">${rec._row ? 'শিক্ষক সংশোধন' : 'নতুন শিক্ষক যোগ করুন'}</h2>
    <label class="field">শিক্ষক আইডি<input value="${esc(rec.Teacher_ID || 'সেভ করলে তৈরি হবে')}" readonly></label>
    <label class="field">নাম (বাংলা)<input name="Name" value="${esc(rec.Name)}" required></label>
    <label class="field">নাম (ইংরেজি)<input name="Name_English" value="${esc(rec.Name_English)}" pattern="[A-Za-z .'\\-]+" title="ইংরেজি অক্ষরে লিখুন" required></label>
    <label class="field">মোবাইল<input name="Phone" type="tel" inputmode="numeric" placeholder="01XXXXXXXXX" value="${esc(phoneText(rec.Phone))}" required></label>
    <div class="field full" data-photo></div>
    <fieldset class="full choices chips"><legend>বিষয় (একাধিক বাছাই করা যাবে)</legend>${checks('subject', SUBJECTS, chosen)}</fieldset>
    <fieldset class="full choices chips"><legend>ব্যাচ (একাধিক বাছাই করা যাবে)</legend>${checks('batch', batches, mine) || '<p class="muted">আগে ব্যাচ যোগ করুন</p>'}</fieldset>
    <label class="field">যোগদানের তারিখ<input type="date" name="Join_Date" value="${rec._row ? date('Join_Date') : today()}" required></label>
    <label class="field">অবস্থা<select name="Status">${option('Active', 'Active', rec.Status)}${option('Inactive', 'Active না (ছেড়ে গেছেন)', rec.Status)}</select></label>
    <label class="field" data-leave>ছাড়ার তারিখ<input type="date" name="Leave_Date" value="${date('Leave_Date')}"></label>
    <button class="btn full">সংরক্ষণ করুন</button>`;
  const picker = photoPicker(f.querySelector('[data-photo]'));
  if (rec.Photo_URL) call('photo', { sheet: 'Teachers', row: rec._row }).then(url => picker.show(url)).catch(() => {});
  const leave = () => {
    const off = f.elements.Status.value === 'Inactive';
    f.querySelector('[data-leave]').hidden = !off;
    f.elements.Leave_Date.required = off;
  };
  f.elements.Status.onchange = leave; leave();

  f.onsubmit = e => {
    e.preventDefault();
    if (picker.busy) return toast('ছবি প্রস্তুত হওয়া পর্যন্ত অপেক্ষা করুন', true);
    const v = new FormData(f), subjects = v.getAll('subject');
    const data = Object.fromEntries(['Name', 'Name_English', 'Phone', 'Join_Date', 'Status', 'Leave_Date'].map(k => [k, v.get(k).trim()]));
    if (!subjects.length) return toast('অন্তত একটি বিষয় বাছাই করুন', true);
    if (data.Status !== 'Inactive') data.Leave_Date = '';
    else if (data.Leave_Date < data.Join_Date) return toast('ছাড়ার তারিখ যোগদানের আগে হতে পারে না', true);
    Object.assign(data, { Subject: subjects.join(', '), Batches: v.getAll('batch'), Photo: picker.data() });
    send(f, 'save', { sheet: 'Teachers', row: rec._row, data });
  };
  return f;
}

function teachersPage() {
  view.innerHTML = '<h1>শিক্ষক</h1>';
  const box = document.createElement('div'); box.className = 'stack';
  box.append(teacherForm());
  box.insertAdjacentHTML('beforeend', table(['আইডি', 'নাম', 'মোবাইল', 'বিষয়', 'ব্যাচ', 'অবস্থা', ''], (D.Teachers || []).map(t => [
    esc(t.Teacher_ID), esc(t.Name), esc(phoneText(t.Phone)), esc(t.Subject), esc(teacherBatches(t.Name).join(', ')),
    t.Status === 'Inactive' ? '<span class="badge warning">Inactive</span>' : '<span class="badge success">Active</span>',
    `<button class="btn btn-sm" data-row="${t._row}">সংশোধন</button>`])));
  box.onclick = e => {
    const row = e.target.dataset.row; if (!row) return;
    box.firstChild.replaceWith(teacherForm(D.Teachers.find(t => t._row == row)));
    box.firstChild.scrollIntoView();
  };
  view.append(box);
}
