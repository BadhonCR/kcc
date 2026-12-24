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
    const s = session(); localStorage.removeItem('kc');
    try { if (s) await apiPost('logout', { token: s.token }); } catch {}
    location.href = 'login.html'; if (location.pathname.endsWith('login.html')) location.reload();
  };

  window.buildNav = () => {
    const header = document.querySelector('.header'), nav = header && header.querySelector('.nav');
    if (!nav) return;
    const u = session()?.user, r = u?.role, l = h => 'login.html#' + h;
    let items = [['index.html', '🏠', 'হোম'], ['index.html#notices', '📢', 'নোটিশ'], ['admission.html', '📝', 'ভর্তি'], ['login.html', '🔑', 'লগইন']];
    if (r === 'student') items = [items[0], [l('profile'), '👤', 'প্রোফাইল'], [l('results'), '🏆', 'ফলাফল']];
    if (r === 'teacher') items = [items[0], [l('profile'), '👤', 'প্রোফাইল'], [l('attendance'), '✅', 'হাজিরা'], [l('exam'), '✏️', 'পরীক্ষা'], ...(u.canManage ? [[l('manage'), '🗂️', 'ম্যানেজ']] : [])];
    if (r === 'admin' || r === 'moderator') items = [[l('dashboard'), '📊', 'ড্যাশবোর্ড'], [l('attendance'), '✅', 'হাজিরা'], [l('exam'), '✏️', 'পরীক্ষা'], [l('manage'), '🗂️', 'ম্যানেজ'], [l('money'), '💰', 'আয়/ব্যয়'], [l('settings'), '⚙️', 'সেটিং'], ...(r === 'admin' ? [[l('audit'), '🕘', 'লগ']] : [])];
    if (u) items.push(['#logout', '🚪', 'লগআউট']);
    const here = (location.pathname.split('/').pop() || 'index.html') + location.hash;
    nav.innerHTML = items.map(([h, i, t]) => `<a href="${h}" class="${h === here ? 'active' : ''}"><i aria-hidden="true">${i}</i>${t}</a>`).join('');
    nav.classList.toggle('many', items.length > 5);
    document.body.classList.toggle('two-rows', items.length > 5);
    nav.onclick = e => { if (e.target.closest('a')?.getAttribute('href') === '#logout') { e.preventDefault(); logout(); } };
  };
  buildNav(); addEventListener('hashchange', buildNav);

  const label = () => document.querySelectorAll('table').forEach(t => {
    const h = [...t.querySelectorAll('thead th')].map(x => x.textContent);
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((c, i) => { if (h[i]) c.dataset.label = h[i]; }));
  });
  label(); new MutationObserver(label).observe(document.body, { childList: true, subtree: true });
})();
