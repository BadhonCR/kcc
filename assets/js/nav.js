// লোড বার, ভূমিকা অনুযায়ী মেনু, সেশন, API
(() => {
  const bar = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'loadbar' }));
  let busy = 0, p = 0, timer;
  const paint = () => bar.style.width = p + '%';
  const start = () => { if (busy++) return; bar.style.opacity = 1; p = 10; paint(); timer = setInterval(() => { p += (92 - p) * .08; paint(); }, 200); };
  const done = () => { if (!busy || --busy) return; clearInterval(timer); p = 100; paint(); setTimeout(() => { if (!busy) { bar.style.opacity = 0; p = 0; paint(); } }, 400); };
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (...a) => { start(); return nativeFetch(...a).finally(done); };
  if (document.readyState !== 'complete') { start(); addEventListener('load', done); }

  window.session = () => { try { return JSON.parse(localStorage.getItem('kc')); } catch { return null; } };
  window.logout = async () => {
    const s = session(); localStorage.removeItem('kc'); sessionStorage.removeItem('kc_boot');
    try { if (s) await apiPost('logout', { token: s.token }); } catch {}
    location.href = 'login.html'; if (location.pathname.endsWith('login.html')) location.reload();
  };

  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = {
    home: 'M3 11l9-8 9 8M5 10v10h14V10', notice: 'M4 10v4h3l8 5V5L7 10H4zM19 9v6', admit: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
    login: 'M14 4h6v16h-6M4 12h11M11 8l4 4-4 4', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-8 15-8 16 0', result: 'M8 4h8v6a4 4 0 01-8 0zM12 14v6M8 20h8',
    check: 'M4 12l5 5L20 6', edit: 'M4 20h4L19 9l-4-4L4 16z', dash: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    manage: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4', fund: 'M3 7h18v12H3zM3 7l13-3v3M16 13h2', more: 'M5 12h.01M12 12h.01M19 12h.01',
    about: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7h.01', out: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4'
  };
  const PARENT = { attendance: 'manage', exam: 'manage', students: 'manage', admissions: 'manage', batches: 'manage', notices: 'more', teachers: 'more', settings: 'more', audit: 'more', reports: 'more' };
  window.buildNav = () => {
    const nav = document.querySelector('.header .nav');
    if (!nav) return;
    const u = session()?.user, r = u?.role, l = h => 'login.html#' + h, boss = r === 'admin' || r === 'moderator';
    let items = [['index.html', 'home', 'হোম'], ['index.html#notices', 'notice', 'নোটিশ'], ['admission.html', 'admit', 'ভর্তি'], ['login.html', 'login', 'লগইন']];
    if (r === 'student') items = [items[0], [l('profile'), 'user', 'প্রোফাইল'], [l('results'), 'result', 'ফলাফল']];
    if (r === 'teacher') items = [items[0], [l('profile'), 'user', 'প্রোফাইল'], [l('attendance'), 'check', 'হাজিরা'], [l('exam'), 'edit', 'পরীক্ষা'], ...(u.canManage ? [[l('manage'), 'manage', 'ম্যানেজ']] : [])];
    if (boss) items = [[l('dashboard'), 'dash', 'Dashboard'], [l('manage'), 'manage', 'Manage'], [l('money'), 'fund', 'Fund'], [l('more'), 'more', 'More'], [l('about'), 'about', 'About']];
    else if (u) items.push(['#logout', 'out', 'লগআউট']);
    let h = location.hash.slice(1) || document.body.dataset.page || '';
    if (boss) h = PARENT[h] || h;
    const here = (document.body.dataset.page ? 'login.html' : location.pathname.split('/').pop() || 'index.html') + (h ? '#' + h : '');
    nav.innerHTML = items.map(([to, i, t]) => `<a href="${to}" class="${to === here ? 'active' : ''}">${svg(IC[i])}<span>${t}</span></a>`).join('');
    nav.onclick = e => { if (e.target.closest('a')?.getAttribute('href') === '#logout') { e.preventDefault(); logout(); } };
  };
  // ব্রাউজারের alert/confirm ওয়েবসাইটের ঠিকানা দেখায়, তাই নিজস্ব বার্তা
  window.toast = (text, bad) => {
    const t = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast' + (bad ? ' error' : ''), textContent: text, role: 'status' }));
    setTimeout(() => t.remove(), 3500);
  };
  window.ask = text => new Promise(done => {
    const m = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'modal' }));
    m.innerHTML = '<div class="modal-box"><p></p><div class="actions"><button class="btn" value="1">হ্যাঁ</button><button class="btn btn-outline" value="">না</button></div></div>';
    m.querySelector('p').textContent = text;
    m.onclick = e => { if (e.target.tagName === 'BUTTON') { m.remove(); done(!!e.target.value); } };
  });
  buildNav(); addEventListener('hashchange', buildNav);

  const label = () => document.querySelectorAll('table').forEach(t => {
    const h = [...t.querySelectorAll('thead th')].map(x => x.textContent);
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((c, i) => { if (h[i]) c.dataset.label = h[i]; }));
  });
  label(); new MutationObserver(label).observe(document.body, { childList: true, subtree: true });
})();
