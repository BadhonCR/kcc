// লগ ও সেটিং পাতা (portal.js, pro.js, ui.js এর পরে লোড হবে)
(() => {
  const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
  const ROLE = { admin: 'অ্যাডমিন', moderator: 'মডারেটর', teacher: 'শিক্ষক', student: 'শিক্ষার্থী' };
  const SHEET = { Students: 'শিক্ষার্থী', Teachers: 'শিক্ষক', Batches: 'ব্যাচ', Notices: 'নোটিশ', Fees: 'ফি', Expenses: 'ব্যয়', Admissions: 'ভর্তি আবেদন', Attendance: 'হাজিরা', Results: 'ফলাফল' };
  // ধরন: [লেবেল, আইকন]
  const KIND = {
    login: ['লগইন', 'M14 4h6v16h-6M4 12h11M11 8l4 4-4 4'],
    change: ['পরিবর্তন', 'M4 20h4L19 9l-4-4L4 16z'],
    delete: ['মুছে ফেলা', 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'],
    security: ['নিরাপত্তা', 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3']
  };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  function describe(x) {
    const action = String(x.Action || '').toUpperCase(), details = String(x.Details || '').trim();
    const cut = details.indexOf(' ');
    const first = cut < 0 ? details : details.slice(0, cut), rest = cut < 0 ? '' : details.slice(cut + 1).trim();
    const thing = SHEET[first] || '';
    const extra = thing ? rest : details;
    if (action === 'LOGIN') return { kind: 'login', title: 'পোর্টালে লগইন করেছেন', extra: '' };
    if (action === 'PASSWORD') return { kind: 'security', title: (details === 'MOD_PASS' ? 'মডারেটর' : 'অ্যাডমিন') + ' পাসওয়ার্ড পরিবর্তন', extra: '' };
    if (action === 'DELETENOTICE') return { kind: 'delete', title: 'নোটিশ মুছে ফেলা হয়েছে', extra };
    const title = action === 'SAVE' ? `${thing || 'তথ্য'} সংরক্ষণ` : action === 'APPROVE' ? 'ভর্তি আবেদন অনুমোদন'
      : action === 'BULK' ? `${thing || 'তথ্য'} এন্ট্রি` : action === 'PUBLISH' ? 'ফলাফল প্রকাশনা পরিবর্তন' : action;
    return { kind: 'change', title, extra: action === 'APPROVE' && first === 'Students' ? rest : extra };
  }

  const stamp = v => { const s = String(v || ''); return [s.slice(0, 10), s.slice(11, 16)]; };
  const dayLabel = d => {
    const yesterday = new Date(Date.parse(today()) - 86400000).toISOString().slice(0, 10);
    return d === today() ? 'আজ' : d === yesterday ? 'গতকাল' : dateText(d) || 'তারিখ নেই';
  };

  PAGES.audit = () => {
    const log = (D.Audit_Log || []).map(x => {
      const info = describe(x), [date, time] = stamp(x.Timestamp);
      const name = info.kind === 'login' && x.Details ? String(x.Details) : ROLE[x.Role] || String(x.User_ID || '');
      return { ...info, date, time, name, id: String(x.User_ID || ''), role: ROLE[x.Role] || String(x.Role || '') };
    });
    let kind = '', query = '', limit = 25, shown = log;
    const todays = log.filter(x => x.date === today());
    view.innerHTML = `<div class="page-head"><div><h1>সাম্প্রতিক পরিবর্তন</h1><p class="muted">সর্বশেষ ${bn(log.length)}টি কার্যক্রম</p></div>
        <button type="button" class="btn btn-outline" id="csv">CSV ডাউনলোড</button></div>
      <dl class="summary">
        <div><dt>আজকের কার্যক্রম</dt><dd>${bn(todays.length)}</dd></div>
        <div><dt>আজকের লগইন</dt><dd>${bn(todays.filter(x => x.kind === 'login').length)}</dd></div>
        <div><dt>আজকের পরিবর্তন</dt><dd>${bn(todays.filter(x => x.kind !== 'login').length)}</dd></div>
      </dl>
      <input type="search" class="search" placeholder="নাম, আইডি বা কাজ লিখে খুঁজুন" aria-label="লগে খুঁজুন">
      <div class="chips">${[['', 'সব'], ...Object.entries(KIND).map(([k, v]) => [k, v[0]])].map(([k, t]) => `<button type="button" class="chip" data-kind="${k}" aria-pressed="${!k}">${t}</button>`).join('')}</div>
      <div id="feed" aria-live="polite"></div>
      <button type="button" class="btn btn-outline more-btn">আরও দেখুন</button>`;
    const feed = view.querySelector('#feed'), more = view.querySelector('.more-btn');
    const paint = () => {
      shown = log.filter(x => (!kind || x.kind === kind) && `${x.name} ${x.id} ${x.role} ${x.title} ${x.extra}`.toLowerCase().includes(query));
      const groups = new Map();
      shown.slice(0, limit).forEach(x => { if (!groups.has(x.date)) groups.set(x.date, []); groups.get(x.date).push(x); });
      feed.innerHTML = [...groups].map(([date, list]) => `<section class="day"><h2>${esc(dayLabel(date))}</h2><ol>${list.map(x => `<li class="event ${x.kind}">
          <i>${svg(KIND[x.kind][1])}</i>
          <div><b>${esc(x.title)}</b>${x.extra ? `<p>${esc(x.extra)}</p>` : ''}<small>${esc(x.name)}${x.name === x.role ? '' : ' (' + esc(x.role) + ')'}, আইডি: ${esc(x.id)}</small></div>
          <time>${x.time ? bn(to12(x.time)) : ''}</time></li>`).join('')}</ol></section>`).join('')
        || '<p class="empty">কোনো কার্যক্রম পাওয়া যায়নি</p>';
      more.hidden = shown.length <= limit;
    };
    view.querySelector('.search').oninput = e => { query = e.target.value.trim().toLowerCase(); limit = 25; paint(); };
    view.querySelector('.chips').onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      kind = b.dataset.kind; limit = 25;
      view.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b));
      paint();
    };
    more.onclick = () => { limit += 25; paint(); };
    view.querySelector('#csv').onclick = () => {
      if (!shown.length) return toast('ডাউনলোড করার মতো তথ্য নেই', true);
      // ফর্মুলা হিসেবে যেন না চলে
      const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
      const rows = [['তারিখ', 'সময়', 'নাম', 'আইডি', 'ভূমিকা', 'কাজ', 'বিস্তারিত'], ...shown.map(x => [x.date, x.time, x.name, x.id, x.role, x.title, x.extra])];
      const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      Object.assign(document.createElement('a'), { href: url, download: `kcc-log-${today()}.csv` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
    paint();
  };

  PAGES.settings = () => {
    const teachers = D.Teachers.filter(t => t.Status !== 'Inactive' || t.Can_Manage === 'Yes');
    const count = () => `${bn(teachers.length)} জনের মধ্যে ${bn(teachers.filter(t => t.Can_Manage === 'Yes').length)} জনের অনুমতি আছে`;
    view.innerHTML = `<h1>সেটিং</h1>
      <div class="settings">
        <section class="account card">
          <span class="initial">${esc(String(D.user.name || '?').charAt(0))}</span>
          <div><b>${esc(D.user.name)}</b><small>${ROLE[D.user.role]}, আইডি: ${esc(D.user.id)}</small></div>
          <button type="button" class="btn btn-outline btn-sm" id="out">লগ আউট</button>
        </section>
        <section class="card">
          <h2>শিক্ষকের ম্যানেজ অনুমতি</h2>
          <p class="muted">অনুমতি পেলে শিক্ষক শিক্ষার্থী, ভর্তি আবেদন, ব্যাচ ও নোটিশ পরিচালনা করতে পারবেন।</p>
          <p class="permit-count">${count()}</p>
          ${teachers.length > 5 ? '<input type="search" class="search" placeholder="শিক্ষকের নাম বা আইডি" aria-label="শিক্ষক খুঁজুন">' : ''}
          <ul class="permits">${teachers.map(t => `<li><label>
            <span class="initial">${esc(String(t.Name || '?').charAt(0))}</span>
            <span class="who"><b>${esc(t.Name)}</b><small>${esc([t.Teacher_ID, t.Subject].filter(Boolean).join(', '))}</small></span>
            <input type="checkbox" role="switch" class="switch" data-row="${t._row}" ${t.Can_Manage === 'Yes' ? 'checked' : ''}>
          </label></li>`).join('') || '<li class="muted">আগে শিক্ষক যোগ করুন</li>'}</ul>
        </section>
      </div>`;
    view.querySelector('#out').onclick = async () => { if (await ask('লগ আউট করবেন?')) logout(); };
    const search = view.querySelector('.settings .search');
    if (search) search.oninput = () => view.querySelectorAll('.permits li').forEach(li => li.hidden = !li.textContent.toLowerCase().includes(search.value.trim().toLowerCase()));
    view.querySelector('.permits').onchange = async e => {
      const box = e.target, row = +box.dataset.row; if (!row) return;
      const t = teachers.find(x => x._row === row), value = box.checked ? 'Yes' : 'No';
      box.disabled = true;
      try {
        await call('save', { sheet: 'Teachers', row, data: { Can_Manage: value } });
        t.Can_Manage = value;
        view.querySelector('.permit-count').textContent = count();
        toast(`${t.Name}: অনুমতি ${value === 'Yes' ? 'দেওয়া হয়েছে' : 'বন্ধ করা হয়েছে'}`);
        load(true).catch(() => {});
      } catch (err) { box.checked = !box.checked; toast(err.message, true); }
      box.disabled = false;
    };

    if (D.user.role !== 'admin') return;
    const f = make('form', 'card form password', `<h2 class="full">পাসওয়ার্ড পরিবর্তন</h2>
      <fieldset class="full choices chips-row"><legend>কার পাসওয়ার্ড</legend>
        <label><input type="radio" name="Key" value="ADMIN_PASS" checked>অ্যাডমিন</label>
        <label><input type="radio" name="Key" value="MOD_PASS">মডারেটর</label></fieldset>
      <label class="field">নতুন পাসওয়ার্ড<input name="Value" class="secret" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" minlength="6" required></label>
      <label class="field">আবার লিখুন<input name="again" class="secret" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required></label>
      <label class="full show-pass"><input type="checkbox" id="show">পাসওয়ার্ড দেখুন</label>
      <p class="full muted" id="hint">কমপক্ষে ৬ অক্ষর, অন্তত একটি ইংরেজি অক্ষর ও একটি সংখ্যা।</p>
      <button class="btn full">পাসওয়ার্ড পরিবর্তন করুন</button>`);
    const pass = f.elements.Value, again = f.elements.again;
    f.querySelector('#show').onchange = e => [pass, again].forEach(i => i.classList.toggle('secret', !e.target.checked));
    f.oninput = () => {
      // শুধু সংখ্যা হলে শিটে শুরুর ০ বাদ পড়ে যায়, তাই অক্ষরও লাগবে
      pass.setCustomValidity(!pass.value || (/[a-z]/i.test(pass.value) && /\d/.test(pass.value) && pass.value === pass.value.trim()) ? '' : 'অন্তত একটি ইংরেজি অক্ষর ও একটি সংখ্যা দিন, শুরুতে বা শেষে ফাঁকা রাখবেন না');
      again.setCustomValidity(!again.value || again.value === pass.value ? '' : 'দুটি পাসওয়ার্ড মিলছে না');
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const Key = f.elements.Key.value, Value = pass.value, who = Key === 'ADMIN_PASS' ? 'অ্যাডমিন' : 'মডারেটর';
      if (!await ask(`${who} পাসওয়ার্ড পরিবর্তন করবেন?`)) return;
      const b = f.querySelector('button'); b.disabled = true;
      try { await call('password', { data: { Key, Value } }); f.reset(); pass.classList.add('secret'); again.classList.add('secret'); toast(`${who} পাসওয়ার্ড পরিবর্তন হয়েছে`); }
      catch (err) { toast(err.message, true); }
      b.disabled = false;
    };
    view.querySelector('.settings').append(f);
  };
})();
