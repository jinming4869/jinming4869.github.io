// PDF viewer for the reading library: ./view/?item=<slug>&tab=note|paper&file=<index>
(() => {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const slug = params.get('item');
  const tab = params.get('tab') === 'paper' ? 'paper' : 'note';
  const index = Math.max(0, parseInt(params.get('file') ?? '0', 10) || 0);
  // library.json hrefs are relative to /reading/; this page sits one level deeper.
  const resolve = (href) => (/^(https?:)?\/\//.test(href) ? href : `../${href.replace(/^\.\//, '')}`);

  function fail() {
    $('pdf-title').textContent = 'File not found';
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

      document.title = `${entry.title} · Reading Notes · JinMing He`;
      const title = $('pdf-title');
      title.textContent = entry.title;
      if (entry.lang) title.lang = entry.lang;

      const nav = $('pdf-files');
      for (const kind of ['note', 'paper']) {
        files[kind].forEach((f, i) => {
          const a = document.createElement('a');
          const serial = files[kind].length > 1 ? ` ${i + 1}` : '';
          a.textContent = `${kind === 'note' ? 'Reading note' : 'Paper'}${serial}`;
          if (f.label) a.title = f.label;
          a.href = `?${new URLSearchParams({ item: slug, tab: kind, file: i })}`;
          if (kind === tab && i === index) a.setAttribute('aria-current', 'page');
          nav.append(a);
        });
      }
      nav.hidden = nav.children.length < 2;

      const url = resolve(file.href);
      $('pdf-open').href = url;
      $('pdf-download').href = url;
      $('pdf-actions').hidden = false;

      const frame = document.createElement('iframe');
      frame.src = `${url}#view=FitH`;
      frame.title = `${tab === 'note' ? 'Reading note' : 'Paper'}: ${entry.title}`;
      frame.loading = 'eager';
      $('pdf-frame').append(frame);
      $('pdf-frame').hidden = false;
    } catch {
      fail();
    }
  }

  if (!slug) fail(); else load();
})();
