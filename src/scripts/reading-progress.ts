interface Progress {
  chapter: string;
  paragraph: number;
  offset: number;
  percent: number;
  knownLatest?: string;
}

export function progressKey(uid: string) {
  return 'yoizuki:reading:v1:' + uid;
}

export function readProgress(key: string): Progress | null {
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (p && typeof p.chapter === 'string' && Number.isSafeInteger(p.paragraph) && p.paragraph >= 0
      && Number.isFinite(p.offset) && Math.abs(p.offset) <= 1
      && Number.isInteger(p.percent) && p.percent >= 0 && p.percent <= 100) return p;
  } catch { /* 禁用存储时仍可正常阅读。 */ }
  return null;
}

export function trackReading(story: HTMLElement) {
  const key = progressKey(story.dataset.series!);
  const chapter = story.dataset.chapter!;
  const catalogue = story.dataset.catalogue!.split(' ');
  const paragraphs = [...story.querySelectorAll<HTMLElement>(':scope > p')];
  if (!paragraphs.length) return;

  // 只在主动续读时定位。刷新及前进后退沿用浏览器自己的页面位置。
  if (location.hash === '#resume') {
    history.replaceState(history.state, '', location.pathname + location.search);
    const saved = readProgress(key);
    if (saved?.chapter === chapter) {
      const target = paragraphs[Math.min(saved.paragraph, paragraphs.length - 1)];
      const rect = target.getBoundingClientRect();
      if (saved.percent === 100) story.scrollIntoView({ block: 'end' });
      else scrollBy(0, rect.top + saved.offset * rect.height);
    }
  }

  // 浏览器会为续读定位也触发 scroll，不能因此覆盖原来的进度。
  let lastY = scrollY;
  let lastWidth = story.clientWidth;
  let timer: number | undefined;
  function save() {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    // 窗口变宽或变窄时，浏览器为保持正文位置可能自动滚动。
    if (story.clientWidth !== lastWidth) return;
    // 回到页首使用返回链接时，保留此前的阅读位置。
    if (scrollY <= 0) return;
    const first = paragraphs[0].getBoundingClientRect();
    const finished = story.getBoundingClientRect().bottom <= innerHeight + 1;
    if (!finished && first.top > first.height) return;
    let low = 0, high = paragraphs.length - 1;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (paragraphs[middle].getBoundingClientRect().bottom <= 0) low = middle + 1;
      else high = middle;
    }
    const rect = paragraphs[low].getBoundingClientRect();
    const range = Math.max(1, story.offsetHeight - innerHeight);
    // 初次阅读记住当前目录末章。此后只在实际阅读新增章节时推进标记。
    const known = catalogue.indexOf(readProgress(key)?.knownLatest ?? '');
    const progress: Progress = {
      chapter, paragraph: low,
      knownLatest: known < 0 ? catalogue.at(-1) : catalogue[Math.max(known, catalogue.indexOf(chapter))],
      offset: Math.max(-1, Math.min(1, -rect.top / rect.height)),
      percent: finished ? 100 : Math.min(99, Math.max(0, Math.round(-first.top / range * 100)))
    };
    try { localStorage.setItem(key, JSON.stringify(progress)); } catch { /* 无存储权限 */ }
  }
  window.addEventListener('scroll', () => {
    if (scrollY === lastY) return;
    lastY = scrollY;
    if (story.clientWidth !== lastWidth) return;
    clearTimeout(timer);
    timer = window.setTimeout(save, 250);
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (story.clientWidth === lastWidth) return;
    clearTimeout(timer);
    timer = undefined;
    lastWidth = story.clientWidth;
    lastY = scrollY;
  });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
}
