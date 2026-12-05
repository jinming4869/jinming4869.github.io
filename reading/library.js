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
  let activeFilter = 'all';
  let rows = [];

  function link(url, label, entry, arrow = '→') {
    const anchor = document.createElement('a');
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = arrow;
    anchor.href = url;
    anchor.setAttribute('aria-label', `${label}: ${entry.title}`);
    anchor.append(`${label} `, icon);
    return anchor;
  }

  function attachment(entry, file, tab, index, total) {
    const pdf = file.format?.toLowerCase() === 'pdf' || /\.pdf(?:[?#]|$)/i.test(file.href);
    const kind = tab === 'note' ? 'note' : 'paper';
    const params = new URLSearchParams({ item: entry.slug, tab, file: index });
    const url = pdf ? `./view/?${params}` : file.href;
    const serial = total > 1 ? ` ${index + 1}` : '';
    const format = pdf ? 'PDF' : (file.format ?? '').toUpperCase();
    const name = `${kind}${serial}${format ? ` ${format}` : ''}`;
    const anchor = link(url, `${pdf ? 'Read' : 'Download'} ${name}`, entry, pdf ? '→' : '↓');
    if (file.label) anchor.title = file.label;
    if (!pdf) anchor.download = '';
    return anchor;
  }

  function buildRow(entry) {
    const notes = entry.notes ?? [];
    const papers = entry.papers ?? [];
    const sources = entry.sources ?? [];
    const group = notes.length || entry.webNote ? 'notes' : 'papers';
    const row = document.createElement('li');
    const title = document.createElement('h3');
    const actions = document.createElement('div');
    row.className = 'library-entry';
    title.textContent = entry.title;
    if (entry.lang) title.lang = entry.lang;
    actions.className = 'library-actions';
    if (entry.webNote) actions.append(link(entry.webNote, 'Read web note', entry));
    notes.forEach((file, index) => actions.append(attachment(entry, file, 'note', index, notes.length)));
    papers.forEach((file, index) => actions.append(attachment(entry, file, 'paper', index, papers.length)));
    sources.forEach((source) => {
      const anchor = link(source.href, 'View published paper', entry, '↗');
      if (source.label) anchor.title = source.label;
      actions.append(anchor);
    });
    row.append(title, actions);
    const names = [...notes, ...papers, ...sources].map((file) => file.label ?? file.href);
    const terms = normalize([entry.title, ...(entry.aliases ?? []), ...names].join(' '));
    return { row, group, terms, files: notes.length + papers.length };
  }

  function update() {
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
    status.textContent = total ? `${total} ${total === 1 ? 'work' : 'works'} · ${files} ${files === 1 ? 'file' : 'files'}` : 'No works match your search and filters.';
    reset.hidden = total > 0;
  }

  function setFilter(filter) {
    activeFilter = filter;
    filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
    update();
  }

  async function load() {
    fallback.hidden = true;
    status.hidden = false;
    status.textContent = 'Loading the collection…';
    try {
      const response = await fetch('./library.json');
      if (!response.ok) throw new Error('Collection unavailable');
      const { entries } = await response.json();
      if (!Array.isArray(entries) || !entries.length) throw new Error('Collection is empty');
      rows = entries.map(buildRow);
      for (const [key, list] of Object.entries(lists)) {
        list.replaceChildren(...rows.filter(({ group }) => group === key).map(({ row }) => row));
      }
      tools.hidden = false;
      update();
    } catch {
      status.textContent = 'The collection could not be loaded.';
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
  load();
})();
