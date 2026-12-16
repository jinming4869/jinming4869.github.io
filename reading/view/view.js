// PDF viewer for the reading library: ./view/?item=<slug>&tab=note|paper&file=<index>
(() => {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const slug = params.get('item');
  const tab = params.get('tab') === 'paper' ? 'paper' : 'note';
  const index = Math.max(0, parseInt(params.get('file') ?? '0', 10) || 0);
  // library.json hrefs are relative to /reading/; this page sits one level deeper.
  const resolve = (href) => (/^(https?:)?\/\//.test(href) ? href : `../${href.replace(/^\.\//, '')}`);
  const isZh = () => document.documentElement.dataset.lang === 'zh';

  let currentEntry = null;
  let currentFiles = null;
  let failed = false;

  const displayTitle = (entry) => (isZh() ? (entry.titleZh || entry.title) : (entry.titleEn || entry.title));
  const fileLabel = (file) => (isZh() ? (file.labelZh || file.label) : (file.labelEn || file.label));

  function syncText() {
    const zh = isZh();
    if (failed) {
      $('pdf-title').textContent = zh ? '未找到文件' : 'File not found';
      document.title = zh ? '未找到文件 · 阅读笔记 · 何锦明' : 'File not found · Reading Notes · JinMing He';
      return;
    }
    if (!currentEntry || !currentFiles) return;
    const titleText = displayTitle(currentEntry);
    document.title = zh ? `${titleText} · 阅读笔记 · 何锦明` : `${titleText} · Reading Notes · JinMing He`;
    const title = $('pdf-title');
    title.textContent = titleText;
    title.lang = zh ? 'zh-CN' : 'en';

    const nav = $('pdf-files');
    nav.replaceChildren();
    for (const kind of ['note', 'paper']) {
      currentFiles[kind].forEach((f, i) => {
        const a = document.createElement('a');
        const serial = currentFiles[kind].length > 1 ? ` ${i + 1}` : '';
        const base = zh ? (kind === 'note' ? '阅读笔记' : '论文原文') : (kind === 'note' ? 'Reading note' : 'Paper');
        a.textContent = `${base}${serial}`;
        const tip = fileLabel(f);
        if (tip) a.title = tip;
        a.href = `?${new URLSearchParams({ item: slug, tab: kind, file: i })}`;
        if (kind === tab && i === index) a.setAttribute('aria-current', 'page');
        nav.append(a);
      });
    }
    nav.hidden = nav.children.length < 2;

    const frame = $('pdf-frame').querySelector('iframe');
    if (frame) {
      frame.title = zh
        ? `${tab === 'note' ? '阅读笔记' : '论文原文'}：${titleText}`
        : `${tab === 'note' ? 'Reading note' : 'Paper'}: ${titleText}`;
    }
  }

  function fail() {
    failed = true;
    syncText();
    $('pdf-error').hidden = false;
  }

  async function load() {
    try {
      const response = await fetch('../library.json');
      if (!response.ok) throw new Error('library');
      const { entries } = await response.json();
      const entry = entries.find((e) => e.slug === slug);
      const files = { note: entry?.notes ?? [], paper: entry?.papers ?? [] };
      const file = files[tab][index];
      if (!entry || !file) return fail();

      currentEntry = entry;
      currentFiles = files;

      const url = resolve(file.href);
      $('pdf-open').href = url;
      $('pdf-download').href = url;
      $('pdf-actions').hidden = false;

      const frame = document.createElement('iframe');
      frame.src = `${url}#view=FitH`;
      frame.loading = 'eager';
      $('pdf-frame').append(frame);
      $('pdf-frame').hidden = false;

      syncText();
    } catch {
      fail();
    }
  }

  window.addEventListener('site:langchange', syncText);
  if (!slug) fail(); else load();
})();
