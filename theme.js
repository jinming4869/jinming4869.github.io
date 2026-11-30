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
    const label = toggle.querySelector('.theme-label');
    const chrome = document.querySelector('meta[name="theme-color"]');

    const update = () => {
      const dark = root.dataset.theme === 'dark';
      label.textContent = dark ? (toggle.dataset.lightLabel || 'Light mode') : (toggle.dataset.darkLabel || 'Dark mode');
      chrome.content = dark ? '#050505' : '#f6f3eb';
    };

    update();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      update();
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
    });
  });
})();
