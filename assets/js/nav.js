// Mobile menu + table labels for all pages
(() => {
  const header = document.querySelector('.header');
  const nav = header && header.querySelector('.nav');
  if (nav) {
    nav.id = nav.id || 'nav';
    const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'nav-toggle' });
    btn.setAttribute('aria-controls', nav.id);
    const set = open => {
      header.classList.toggle('open', open);
      btn.textContent = open ? '✕' : '☰';
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন');
    };
    set(false);
    nav.before(btn);
    header.classList.add('has-toggle');
    btn.addEventListener('click', () => set(!header.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('click', e => { if (!header.contains(e.target)) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  const label = () => document.querySelectorAll('table').forEach(table => {
    const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
    table.querySelectorAll('tbody tr, tfoot tr').forEach(tr => [...tr.cells].forEach((cell, i) => {
      if (cell.colSpan === 1 && heads[i]) cell.dataset.label = heads[i];
    }));
  });
  label();
  new MutationObserver(label).observe(document.body, { childList: true, subtree: true });
})();
