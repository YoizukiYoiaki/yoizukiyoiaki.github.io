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

// 菜单和书签共用正文起止位置，排除扉页、后记入口及页尾导航。
export function readingRange(story: HTMLElement) {
  const rect = story.getBoundingClientRect();
  const end = Math.max(0, scrollY + rect.bottom - innerHeight);
  // 短文可能连同扉页才超过一屏，此时从页首定位到正文末尾。
  const start = rect.height > innerHeight + 1 ? scrollY + rect.top : 0;
  const finished = rect.bottom <= innerHeight + 1;
  const percent = finished ? 100 : Math.min(99, Math.max(0,
    Math.round((scrollY - start) / Math.max(1, end - start) * 100)));
  return {start, end, percent};
}

interface CourseReading {
  series: string;
  chapter: string;
  catalogue: string[];
  panel: HTMLElement;
}

export function trackReading(story: HTMLElement, course?: CourseReading) {
  const key = progressKey(course?.series ?? story.dataset.series!);
  const chapter = course?.chapter ?? story.dataset.chapter!;
  const catalogue = course?.catalogue ?? story.dataset.catalogue!.split(' ');
  // 讲义的标题、公式、插图和列表也可作为定位点。
  const paragraphs = [...story.querySelectorAll<HTMLElement>(course ? ':scope > *' : ':scope > p')];
  if (!paragraphs.length) return;

  // 只在主动续读时定位。刷新及前进后退沿用浏览器自己的页面位置。
  function restore() {
    if (location.hash !== '#resume') return;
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
  function savePosition(complete = false) {
    if (!complete && timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    // 窗口变宽或变窄时，浏览器为保持正文位置可能自动滚动。
    if (story.clientWidth !== lastWidth) return;
    // 回到页首使用返回链接时，保留此前的阅读位置。
    if (!complete && scrollY <= 0) return;
    const first = paragraphs[0].getBoundingClientRect();
    const percent = complete ? 100 : readingRange(story).percent;
    if (percent < 100 && first.top > first.height) return;
    let low = 0, high = paragraphs.length - 1;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (paragraphs[middle].getBoundingClientRect().bottom <= 0) low = middle + 1;
      else high = middle;
    }
    const rect = paragraphs[low].getBoundingClientRect();
    // 初次阅读记住当前目录末章。此后只在实际阅读新增章节时推进标记。
    const known = catalogue.indexOf(readProgress(key)?.knownLatest ?? '');
    const progress: Progress = {
      chapter, paragraph: low,
      knownLatest: known < 0 ? catalogue.at(-1) : catalogue[Math.max(known, catalogue.indexOf(chapter))],
      offset: Math.max(-1, Math.min(1, -rect.top / Math.max(1, rect.height))),
      percent
    };
    try {
      localStorage.setItem(key, JSON.stringify(progress));
      course?.panel.dispatchEvent(new Event('progress-change'));
    } catch { /* 无存储权限 */ }
  }
  const save = () => savePosition();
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
  // 排版改变引起的滚动不算阅读，下一次正常滚动仍需按新宽度保存。
  function resetLayout() {
    clearTimeout(timer);
    timer = undefined;
    lastWidth = story.clientWidth;
    lastY = scrollY;
  }
  story.addEventListener('reader-layout', resetLayout);
  if (course) {
    // 一屏内能读完的讲义可能从未滚动，允许读者明确标记读完。
    const finish = document.querySelector<HTMLButtonElement>('.finish-lesson')!;
    const updateFinish = () => {
      const mark = readProgress(key);
      finish.hidden = story.offsetHeight > innerHeight ||
        (mark?.chapter === chapter && mark.percent === 100);
    };
    finish.onclick = () => savePosition(true);
    new ResizeObserver(updateFinish).observe(story);
    window.addEventListener('resize', updateFinish);
    window.addEventListener('storage', updateFinish);
    window.addEventListener('pageshow', updateFinish);
    course.panel.addEventListener('progress-change', updateFinish);
    course.panel.addEventListener('progress-clear', updateFinish);
    course.panel.addEventListener('progress-clear', resetLayout);
    window.addEventListener('hashchange', resetLayout);
    // 等待公式字体和图片完成布局，再按段落比例恢复位置。
    if (location.hash === '#resume') {
      const resume = () => { restore(); resetLayout(); };
      if (document.readyState === 'complete') resume();
      else window.addEventListener('load', resume, { once: true });
    }
  } else {
    restore();
    resetLayout();
  }
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
}
