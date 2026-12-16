(() => {
  const key = 'jinming-site-theme';
  const root = document.documentElement;
  try {
    const stored = localStorage.getItem(key);
    if (stored === 'light' || stored === 'dark') root.dataset.theme = stored;
  } catch {
    // The control still works in this tab when storage is unavailable.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('#theme-toggle');
    if (!toggle) return;
    const label = toggle.querySelector('.theme-label');
    const chrome = document.querySelector('meta[name="theme-color"]');

    const update = () => {
      const dark = root.dataset.theme === 'dark';
      const zh = root.dataset.lang === 'zh';
      if (label) {
        label.textContent = dark
          ? (zh ? '浅色模式' : (toggle.dataset.lightLabel || 'Light mode'))
          : (zh ? '深色模式' : (toggle.dataset.darkLabel || 'Dark mode'));
      }
      toggle.setAttribute(
        'aria-label',
        dark ? (zh ? '切换到浅色模式' : 'Switch to light mode') : (zh ? '切换到深色模式' : 'Switch to dark mode')
      );
      if (chrome) chrome.content = dark ? '#050505' : '#f6f3eb';
    };

    update();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      update();
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
    });
    window.addEventListener('site:langchange', update);
  });
})();
