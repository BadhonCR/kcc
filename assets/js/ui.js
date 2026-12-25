// ড্যাশবোর্ড ও More পাতা
PAGES.dashboard = () => {
  const cur = D.Students.filter(active), m = today().slice(0, 7);
  const inMonth = (list, key) => list.filter(x => day(x[key]).startsWith(m));
  const inc = sum(inMonth(D.Fees, 'Payment_Date')), exp = sum(inMonth(D.Expenses, 'Date'));
  const todays = D.Attendance.filter(a => day(a.Date) === today()), present = todays.filter(a => a.Status === 'Present').length;
  const due = cur.filter(s => Number(s.Monthly_Fee) > 0 && !D.Fees.some(f => same(f.Student_ID, s.Student_ID) && f.Fee_Type === 'মাসিক বেতন' && f.Month === thisMonth()));
  const unpaid = D.Teachers.filter(t => active(t) && !D.Expenses.some(x => x.Category === SALARY && same(x.Teacher_ID, t.Teacher_ID) && x.Month === thisMonth()));
  const by = {};
  inMonth(D.Attendance, 'Date').forEach(a => { const r = by[a.Student_ID] ||= [a.Name, 0, 0]; r[a.Status === 'Present' ? 1 : 2]++; });
  const low = Object.values(by).map(([n, p, q]) => [n, Math.round(p / (p + q) * 100)]).filter(x => x[1] < 75);
  const panel = (t, html) => `<section class="card"><h3>${t}</h3>${html}</section>`;
  const rows = (list, empty) => list.length ? `<ul class="lines">${list.slice(0, 6).map(([a, b]) => `<li><span>${esc(a)}</span><b>${esc(b)}</b></li>`).join('')}</ul>` : `<p class="muted">${empty}</p>`;
  const counts = CLASSES.map((c, i) => [c, cur.filter(s => Number(s.Class) === i + 1).length]), max = Math.max(1, ...counts.map(x => x[1]));
  view.innerHTML = `<h1>স্বাগতম, ${esc(D.user.name)}</h1>
    ${stats([['শিক্ষার্থী', bn(cur.length)], ['শিক্ষক', bn(D.Teachers.filter(active).length)], ['ব্যাচ', bn(D.Batches.length)], ['নতুন আবেদন', bn(D.Admissions.filter(a => a.Status === 'Pending').length)], ['আজ উপস্থিত', todays.length ? bn(present) + '/' + bn(todays.length) : '—'], ['ফি বাকি', bn(due.length) + ' জন']])}
    <div class="dash">
    ${panel(thisMonth() + ' এর হিসাব', rows([['আয়', taka(inc)], ['ব্যয়', taka(exp)], ['স্থিতি', taka(inc - exp)]]))}
    ${panel('শ্রেণিভিত্তিক শিক্ষার্থী', counts.map(([c, n]) => `<div class="bar"><span>${c}</span><i style="--w:${n / max * 100}%"></i><b>${bn(n)}</b></div>`).join(''))}
    ${panel('এ মাসে ফি বাকি', rows(due.map(s => [s.Name, taka(s.Monthly_Fee)]), 'কারো বাকি নেই'))}
    ${panel('কম উপস্থিতি (৭৫% এর নিচে)', rows(low.map(([n, p]) => [n, bn(p) + '%']), 'কেউ নেই'))}
    ${panel('শিক্ষক বেতন বাকি', rows(unpaid.map(t => [t.Name, thisMonth()]), 'কারো বাকি নেই'))}
    ${panel('সাম্প্রতিক ভর্তি', rows(cur.slice(-6).reverse().map(s => [s.Name, 'শ্রেণি ' + bn(s.Class)]), 'কোনো ভর্তি নেই'))}
    </div>`;
};
PAGES.more = () => {
  const items = [['notices', 'নোটিশ প্রকাশ করুন', 'সবার জন্য ঘোষণা দিন'], ['teachers', 'শিক্ষক যুক্ত করুন', 'শিক্ষকের তথ্য ও ছবি'], ['reports', 'রিপোর্ট ডাউনলোড করুন', 'CSV অথবা PDF'], ['settings', 'সেটিং', 'অনুমতি ও পাসওয়ার্ড'], ...(D.user.role === 'admin' ? [['audit', 'লগ', 'কার্যক্রমের ইতিহাস']] : [])];
  view.innerHTML = `<h1>More</h1><div class="menu">${items.map(([k, t, d]) => `<a href="#${k}"><b>${t}</b><span>${d}</span></a>`).join('')}<button class="btn btn-danger" id="out">লগ আউট</button></div>`;
  $('#out').onclick = () => logout();
};
