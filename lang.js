(() => {
  const key = 'jinming-site-lang';
  const root = document.documentElement;
  const listeners = new Set();

  const normalize = (value) => {
    if (!value) return null;
    const lower = String(value).trim().toLowerCase();
    if (lower === 'zh' || lower.startsWith('zh-')) return 'zh';
    if (lower === 'en' || lower.startsWith('en-')) return 'en';
    return null;
  };

  const detect = () => {
    try {
      const fromUrl = normalize(new URLSearchParams(location.search).get('lang'));
      if (fromUrl) {
        try { localStorage.setItem(key, fromUrl); } catch {}
        return fromUrl;
      }
    } catch {}
    try {
      const stored = normalize(localStorage.getItem(key));
      if (stored) return stored;
    } catch {}
    return 'en';
  };

  let current = detect();
  const applyRoot = (lang) => {
    root.dataset.lang = lang;
    root.lang = lang === 'zh' ? 'zh-CN' : 'en';
  };
  applyRoot(current);

  const syncDom = (lang) => {
    const isZh = lang === 'zh';
    const title = isZh ? root.dataset.titleZh : root.dataset.titleEn;
    if (title) document.title = title;

    const desc = isZh ? root.dataset.descZh : root.dataset.descEn;
    if (desc) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.content = desc;
    }

    document.querySelectorAll('[data-aria-en][data-aria-zh]').forEach((el) => {
      el.setAttribute('aria-label', isZh ? el.dataset.ariaZh : el.dataset.ariaEn);
    });
    document.querySelectorAll('[data-placeholder-en][data-placeholder-zh]').forEach((el) => {
      el.setAttribute('placeholder', isZh ? el.dataset.placeholderZh : el.dataset.placeholderEn);
    });
    document.querySelectorAll('[data-alt-en][data-alt-zh]').forEach((el) => {
      el.setAttribute('alt', isZh ? el.dataset.altZh : el.dataset.altEn);
    });
    document.querySelectorAll('[data-title-en][data-title-zh]').forEach((el) => {
      el.setAttribute('title', isZh ? el.dataset.titleZh : el.dataset.titleEn);
    });

    const toggle = document.querySelector('#lang-toggle');
    if (toggle) {
      const label = toggle.querySelector('.lang-label');
      if (label) label.textContent = isZh ? 'EN' : '中文';
      toggle.setAttribute('aria-label', isZh ? 'Switch to English' : '切换到中文');
      toggle.title = isZh ? 'Switch to English' : '切换到中文';
    }
  };

  const set = (next) => {
    const lang = normalize(next) || 'en';
    current = lang;
    applyRoot(lang);
    try { localStorage.setItem(key, lang); } catch {}
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', lang);
        history.replaceState(null, '', url.toString());
      }
    } catch {}
    syncDom(lang);
    listeners.forEach((fn) => {
      try { fn(lang); } catch {}
    });
    window.dispatchEvent(new CustomEvent('site:langchange', { detail: { lang } }));
  };

  window.siteLang = {
    get: () => current,
    set,
    onChange: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    syncDom(current);
    const toggle = document.querySelector('#lang-toggle');
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        set(current === 'zh' ? 'en' : 'zh');
      });
    }
  });
})();
