(() => {
  const search = document.querySelector('#library-search');
  const query = document.querySelector('#library-query');
  const tools = document.querySelector('#library-tools');
  const status = document.querySelector('#library-status');
  const groups = {
    notes: document.querySelector('#library-with-notes'),
    papers: document.querySelector('#library-paper-only'),
  };
  const filters = [...document.querySelectorAll('[data-filter]')];
  const reset = document.querySelector('#library-reset');
  const fallback = document.querySelector('#library-fallback');
  const lists = Object.fromEntries(Object.entries(groups).map(([key, group]) => [key, group.querySelector('ul')]));
  const normalize = (text) => text.normalize('NFKC').toLowerCase();
  const isZh = () => document.documentElement.dataset.lang === 'zh';

  let activeFilter = 'all';
  let loadedEntries = [];
  let loadState = 'loading';
  let rows = [];

  const displayTitle = (entry) => (isZh() ? (entry.titleZh || entry.title) : (entry.titleEn || entry.title));
  const fileLabel = (file) => (isZh() ? (file.labelZh || file.label) : (file.labelEn || file.label));

  function link(url, label, entryTitle, arrow = '→') {
    const anchor = document.createElement('a');
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = arrow;
    anchor.href = url;
    anchor.setAttribute('aria-label', isZh() ? `${label}：${entryTitle}` : `${label}: ${entryTitle}`);
    anchor.append(`${label} `, icon);
    return anchor;
  }

  function attachment(entry, entryTitle, file, tab, index, total) {
    const zh = isZh();
    const pdf = file.format?.toLowerCase() === 'pdf' || /\.pdf(?:[?#]|$)/i.test(file.href);
    const params = new URLSearchParams({ item: entry.slug, tab, file: index });
    const url = pdf ? `./view/?${params}` : file.href;
    const serial = total > 1 ? ` ${index + 1}` : '';
    const format = pdf ? 'PDF' : (file.format ?? '').toUpperCase();
    let text;
    if (zh) {
      const kind = tab === 'note' ? '笔记' : '论文';
      const verb = pdf ? '阅读' : '下载';
      text = `${verb}${kind}${serial}${format ? ` ${format}` : ''}`;
    } else {
      const kind = tab === 'note' ? 'note' : 'paper';
      text = `${pdf ? 'Read' : 'Download'} ${kind}${serial}${format ? ` ${format}` : ''}`;
    }
    const anchor = link(url, text, entryTitle, pdf ? '→' : '↓');
    const tip = fileLabel(file);
    if (tip) anchor.title = tip;
    if (!pdf) anchor.download = '';
    return anchor;
  }

  function buildRow(entry) {
    const zh = isZh();
    const notes = entry.notes ?? [];
    const papers = entry.papers ?? [];
    const sources = entry.sources ?? [];
    const group = notes.length || entry.webNote ? 'notes' : 'papers';
    const row = document.createElement('li');
    const title = document.createElement('h3');
    const actions = document.createElement('div');
    const titleText = displayTitle(entry);
    row.className = 'library-entry';
    title.textContent = titleText;
    title.lang = zh ? 'zh-CN' : 'en';
    actions.className = 'library-actions';
    if (entry.webNote) actions.append(link(entry.webNote, zh ? '阅读网页笔记' : 'Read web note', titleText));
    notes.forEach((file, index) => actions.append(attachment(entry, titleText, file, 'note', index, notes.length)));
    papers.forEach((file, index) => actions.append(attachment(entry, titleText, file, 'paper', index, papers.length)));
    sources.forEach((source) => {
      const anchor = link(source.href, zh ? '查看已发表论文' : 'View published paper', titleText, '↗');
      const tip = fileLabel(source);
      if (tip) anchor.title = tip;
      actions.append(anchor);
    });
    row.append(title, actions);
    const names = [...notes, ...papers, ...sources].flatMap((file) => [file.label, file.labelEn, file.labelZh, file.href].filter(Boolean));
    const terms = normalize([entry.title, entry.titleEn, entry.titleZh, ...(entry.aliases ?? []), ...names].filter(Boolean).join(' '));
    return { row, group, terms, files: notes.length + papers.length };
  }

  function update() {
    const zh = isZh();
    if (loadState === 'loading') {
      status.textContent = zh ? '正在加载文库…' : 'Loading the collection…';
      return;
    }
    if (loadState === 'error') {
      status.textContent = zh ? '文库加载失败。' : 'The collection could not be loaded.';
      return;
    }
    const words = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    const counts = { notes: 0, papers: 0 };
    let files = 0;
    for (const { row, group, terms, files: count } of rows) {
      row.hidden = (activeFilter !== 'all' && group !== activeFilter) || !words.every((word) => terms.includes(word));
      if (row.hidden) continue;
      counts[group] += 1;
      files += count;
    }
    for (const [key, group] of Object.entries(groups)) group.hidden = !counts[key];
    const total = counts.notes + counts.papers;
    if (zh) {
      status.textContent = total ? `共 ${total} 篇文献 · ${files} 份文件` : '没有符合搜索与筛选条件的文献。';
    } else {
      status.textContent = total ? `${total} ${total === 1 ? 'work' : 'works'} · ${files} ${files === 1 ? 'file' : 'files'}` : 'No works match your search and filters.';
    }
    reset.hidden = total > 0;
  }

  function rebuild() {
    if (loadState !== 'ready') {
      update();
      return;
    }
    rows = loadedEntries.map(buildRow);
    for (const [key, list] of Object.entries(lists)) {
      list.replaceChildren(...rows.filter(({ group }) => group === key).map(({ row }) => row));
    }
    update();
  }

  function setFilter(filter) {
    activeFilter = filter;
    filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
    update();
  }

  async function load() {
    fallback.hidden = true;
    status.hidden = false;
    loadState = 'loading';
    update();
    try {
      const response = await fetch('./library.json');
      if (!response.ok) throw new Error('Collection unavailable');
      const { entries } = await response.json();
      if (!Array.isArray(entries) || !entries.length) throw new Error('Collection is empty');
      loadedEntries = entries;
      loadState = 'ready';
      tools.hidden = false;
      rebuild();
    } catch {
      loadState = 'error';
      update();
      fallback.hidden = false;
    }
  }

  search.addEventListener('submit', (event) => event.preventDefault());
  query.addEventListener('input', update);
  filters.forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.filter)));
  reset.addEventListener('click', () => {
    query.value = '';
    setFilter('all');
    query.focus();
  });
  document.querySelector('#library-retry').addEventListener('click', load);
  window.addEventListener('site:langchange', rebuild);
  load();
})();
