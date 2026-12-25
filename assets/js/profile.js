// শিক্ষার্থী ও শিক্ষকের প্রোফাইল কার্ড
const phoneText = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? '0' + d : String(p || ''); };
const dateText = v => v ? new Date(String(v).slice(0, 10) + 'T00:00').toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// খালি তথ্য দেখানো হয় না
function infoBlock(title, rows) {
  const filled = rows.filter(r => String(r[1] ?? '').trim());
  return filled.length ? `<section><h3>${title}</h3><dl>${filled.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>` : '';
}
const profileShell = (name, english, badges, blocks) => `<article class="profile">
  <header><div class="avatar"><span>${esc(String(name || '?').trim()[0])}</span><img alt="" hidden></div>
  <div><h2>${esc(name)}</h2>${english ? `<p>${esc(english)}</p>` : ''}<p class="badges">${badges.map(b => `<span class="badge">${esc(b)}</span>`).join('')}</p></div></header>
  <div class="profile-body">${blocks.join('')}</div></article>`;

function setAvatar(box, url) {
  const img = box.querySelector('.avatar img');
  if (url && img) { img.src = url; img.hidden = false; }
}

function studentProfile(s, batch) {
  const address = p => ['Village', 'Upazila', 'District', 'Division'].map(k => s[p + '_' + k]).filter(Boolean).join(', ');
  return profileShell(s.Name, s.Name_English, [s.Student_ID, s.Status === 'Inactive' ? 'প্রাক্তন শিক্ষার্থী' : 'বর্তমান শিক্ষার্থী'], [
    infoBlock('প্রাতিষ্ঠানিক তথ্য', [['শ্রেণি', CLASSES[s.Class - 1] || s.Class], ['ব্যাচ', s.Batch_Name], ['বিদ্যালয়', s.School_Name], ['ভর্তির তারিখ', dateText(s.Admission_Date)], ['মাসিক বেতন', s.Monthly_Fee === '' || s.Monthly_Fee == null ? '' : '৳' + bn(s.Monthly_Fee)]]),
    infoBlock('ক্লাসের সময়সূচি', batch ? [['দিন', batch.Days], ['সময়', batch.Schedule_Time], ['শিক্ষক', batch.Teacher_Name]] : []),
    infoBlock('ব্যক্তিগত তথ্য', [['জন্মতারিখ', dateText(s.DOB)], ['লিঙ্গ', s.Gender], ['ধর্ম', s.Religion]]),
    infoBlock('অভিভাবক', [['পিতা', s.Father_Name], ['মাতা', s.Mother_Name], ['অন্য অভিভাবক', s.Local_Guardian], ['মোবাইল', phoneText(s.Guardian_Phone)]]),
    infoBlock('ঠিকানা', [['বর্তমান', address('Present')], ['স্থায়ী', address('Permanent')]])
  ]);
}

const teacherBatches = name => (D.Batches || []).filter(b => String(b.Teacher_Name || '').split(',').some(n => n.trim() === String(name).trim())).map(b => String(b.Batch_Name));

function teacherProfile(t) {
  return profileShell(t.Name, t.Name_English, [t.Teacher_ID, t.Status === 'Inactive' ? 'প্রাক্তন শিক্ষক' : 'কর্মরত শিক্ষক'], [
    infoBlock('পাঠদান', [['বিষয়', t.Subject], ['ব্যাচ', teacherBatches(t.Name).join(', ')]]),
    infoBlock('অন্যান্য তথ্য', [['মোবাইল', phoneText(t.Phone)], ['যোগদান', dateText(t.Join_Date)], ['ছাড়ার তারিখ', dateText(t.Leave_Date)]])
  ]);
}
