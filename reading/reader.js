(() => {
  const start = document.getElementById('reader-start');
  const tools = document.getElementById('reader-tools');
  const play = document.getElementById('reader-play');
  const speed = document.getElementById('reader-speed');
  const dismiss = document.getElementById('reader-dismiss');
  const progress = document.getElementById('reader-progress');

  if (!start || !tools || !play || !speed || !dismiss || !progress) return;

  const speedValue = document.getElementById('reader-speed-value');
  const article = document.getElementById('note-article');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isZh = () => document.documentElement.dataset.lang === 'zh';
  let frame = 0;
  let previousTime;
  let targetTop;
  let playing = false;

  function readingBounds() {
    const pageTop = window.scrollY;
    const height = window.innerHeight;
    const pageEnd = Math.max(0, document.documentElement.scrollHeight - height);
    if (!article) return [0, pageEnd];

    const { top, bottom } = article.getBoundingClientRect();
    const startTop = Math.min(pageEnd, Math.max(0, pageTop + top));
    const endTop = Math.min(pageEnd, Math.max(0, pageTop + bottom - height));
    return [startTop, endTop];
  }

  function showProgress() {
    const [startTop, endTop] = readingBounds();
    const distance = endTop - startTop;
    const amount = distance > 1
      ? (window.scrollY - startTop) / distance
      : Number(window.scrollY >= endTop - 1);
    progress.style.setProperty('--progress', String(Math.min(1, Math.max(0, amount))));
  }

  function syncSpeed() {
    const value = String(speed.valueAsNumber) + ' px/s';
    if (speedValue) speedValue.value = value;
    speed.setAttribute(
      'aria-valuetext',
      isZh() ? `每秒 ${speed.value} 像素` : `${speed.value} pixels per second`
    );
  }

  function setPlaying(active) {
    playing = active;
    play.setAttribute('aria-pressed', String(active));
    play.setAttribute(
      'aria-label',
      isZh() ? (active ? '暂停自动滚动' : '开始自动滚动') : (active ? 'Pause auto-scroll' : 'Start auto-scroll')
    );
  }

  function pause() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    setPlaying(false);
  }

  function advance(now) {
    if (previousTime !== undefined) {
      const elapsed = Math.min(50, now - previousTime) / 1000;
      const [, endTop] = readingBounds();
      targetTop = Math.min(endTop, targetTop + speed.valueAsNumber * elapsed);
      window.scrollTo({ top: targetTop, behavior: 'instant' });

      if (targetTop >= endTop) {
        pause();
        return;
      }
    }

    previousTime = now;
    frame = requestAnimationFrame(advance);
  }

  function begin() {
    const [, endTop] = readingBounds();
    if (document.hidden || window.scrollY >= endTop - 1) return;

    targetTop = window.scrollY;
    setPlaying(true);
    frame = requestAnimationFrame(advance);
  }

  start.addEventListener('click', () => {
    tools.hidden = false;
    start.setAttribute('aria-expanded', 'true');
    play.focus({ preventScroll: true });
    if (!frame && !motion.matches) begin();
  });

  play.addEventListener('click', () => {
    if (frame) pause();
    else begin();
  });

  dismiss.addEventListener('click', () => {
    pause();
    tools.hidden = true;
    start.setAttribute('aria-expanded', 'false');
    start.focus({ preventScroll: true });
  });

  speed.addEventListener('input', syncSpeed);

  function pauseOutsideControls(event) {
    if (frame && !tools.contains(event.target) && !start.contains(event.target)) pause();
  }

  const navigationKeys = new Set([
    ' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Escape',
  ]);

  window.addEventListener('scroll', showProgress, { passive: true });
  window.addEventListener('resize', showProgress, { passive: true });
  window.addEventListener('wheel', pauseOutsideControls, { passive: true });
  window.addEventListener('touchmove', pauseOutsideControls, { passive: true });
  window.addEventListener('pointerdown', pauseOutsideControls, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && frame) pause();
    else if (navigationKeys.has(event.key)) pauseOutsideControls(event);
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('hashchange', pause);
  window.addEventListener('site:langchange', () => {
    setPlaying(playing);
    syncSpeed();
    showProgress();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  motion.addEventListener('change', () => {
    if (motion.matches) pause();
  });

  start.setAttribute('aria-controls', tools.id);
  start.setAttribute('aria-expanded', 'false');
  setPlaying(false);
  syncSpeed();
  showProgress();
  progress.hidden = false;
  start.hidden = false;
})();
