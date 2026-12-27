import { readingRange } from './reading-progress';

interface Bookmark {
  section: string;
  block: number;
  offset: number;
  percent: number;
  turn?: number;
}

export function trackArticle(prose: HTMLElement, panel: HTMLElement, mode: 'magazine' | 'academic') {
  // 杂志沿用已有的存储键，跨区收录的同一篇笔记分版式保存。
  const prefix = mode === 'academic' ? 'yoizuki:academic:v1:' : 'yoizuki:article:v1:';
  const key = prefix + panel.dataset.article;
  const article = prose.closest('article')!;
  const blocks = [...prose.children].filter((b): b is HTMLElement => b instanceof HTMLElement);
  const sections = new Map<string, number>([['', 0]]);
  let currentSection = '';
  const anchors = blocks.map((block, index) => {
    if (block.matches('h2[id], h3[id], h4[id]')) {
      currentSection = block.id;
      sections.set(currentSection, index);
    }
    return currentSection;
  });
  const resume = panel.querySelector<HTMLButtonElement>('.resume-article')!;
  const clear = panel.querySelector<HTMLButtonElement>('.clear-article')!;
  const label = panel.querySelector<HTMLElement>('.resume-label')!;
  const section = panel.querySelector<HTMLElement>('.resume-section')!;
  const line = () => innerHeight * .22;
  let saved: Bookmark | undefined;

  // 用小节内的相对段落定位。前文增删、换字号或展开对白都不依赖旧像素坐标。
  function locate(mark: Bookmark) {
    const start = sections.get(mark.section);
    if (start === undefined) return;
    return anchors[start + mark.block] === mark.section ? blocks[start + mark.block] : blocks[start];
  }

  function showBookmark() {
    panel.hidden = !saved;
    if (!saved) return;
    const heading = saved.section && document.getElementById(saved.section);
    label.textContent = saved.percent === 100 ? '已读完 · 回到文末' : '继续阅读 · ' + saved.percent + '%';
    section.textContent = heading ? heading.textContent : '';
  }
  try {
    const m = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (m && typeof m.section === 'string' && Number.isSafeInteger(m.block) && m.block >= 0 &&
      Number.isFinite(m.offset) && m.offset >= 0 && m.offset <= 1 &&
      Number.isInteger(m.percent) && m.percent > 0 && m.percent <= 100 &&
      (m.turn === undefined || (Number.isSafeInteger(m.turn) && m.turn >= 0)) && locate(m)) saved = m;
  } catch { return; }
  showBookmark();

  let timer: number | undefined;
  let lastY = scrollY;
  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    lastY = scrollY;
  }
  function save(dialogue?: HTMLElement) {
    cancel();
    const { percent } = readingRange(article);
    if (!percent || prose.getBoundingClientRect().top > line()) return;
    const index = dialogue ? blocks.findIndex(b => b.contains(dialogue)) :
      blocks.findIndex(b => b.getBoundingClientRect().bottom > line());
    if (index < 0) return;
    const block = blocks[index];
    const heading = anchors[index];
    const turns = [...block.querySelectorAll<HTMLElement>('.main-dialogue .turn')];
    const turn = turns.findIndex(t => !t.inert && (dialogue ? dialogue.contains(t) :
      t.getBoundingClientRect().bottom > line()));
    const rect = (turn >= 0 ? turns[turn] : block).getBoundingClientRect();
    const mark: Bookmark = {
      section: heading,
      block: index - sections.get(heading)!,
      offset: dialogue ? 0 : Math.max(0, Math.min(1, (line() - rect.top) / Math.max(rect.height, 1))),
      percent, turn: turn >= 0 ? turn : undefined
    };
    try {
      localStorage.setItem(key, JSON.stringify(mark));
      saved = mark;
    } catch { /* 存储不可用时继续阅读 */ }
  }
  function flush() {
    if (timer !== undefined) save();
  }
  resume.onclick = () => {
    if (!saved) return;
    const block = locate(saved);
    if (!block) return;
    const turn = saved.turn === undefined ? null : block.querySelectorAll<HTMLElement>('.main-dialogue .turn')[saved.turn];
    if (turn) {
      const box = turn.closest('.dialogue')!;
      box.dispatchEvent(new CustomEvent('resume-turn', {detail: [...box.children].indexOf(turn)}));
    }
    const target = saved.percent === 100 ? blocks.at(-1)! : turn ?? block;
    const rect = target.getBoundingClientRect();
    if (saved.percent === 100) prose.scrollIntoView({block: 'end', behavior: 'instant'});
    else scrollBy({top: rect.top + saved.offset * rect.height - line(), behavior: 'instant'});
    target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: true});
    cancel();
  };
  clear.onclick = () => {
    if (!confirm('清除这篇文章在当前浏览器里的阅读进度？')) return;
    cancel();
    try { localStorage.removeItem(key); } catch { return; }
    saved = undefined;
    showBookmark();
  };

  // 初次定位、引用往返、回到刊头和排版重排都不应冲掉书签。
  let reading = false;
  const start = () => { reading = true; };
  const pause = () => { cancel(); reading = false; };
  window.addEventListener('wheel', start, {passive: true});
  window.addEventListener('touchmove', start, {passive: true});
  window.addEventListener('pointerdown', start, {passive: true});
  window.addEventListener('keydown', start);
  window.addEventListener('hashchange', pause);
  let width = innerWidth;
  window.addEventListener('resize', () => {
    if (width !== innerWidth) pause();
    width = innerWidth;
  });
  prose.addEventListener('reader-layout', pause);
  prose.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('a[href^="#"]')) pause();
    if (!event.target.closest('.advance, .previous')) return;
    const dialogue = event.target.closest<HTMLElement>('.main-dialogue');
    if (dialogue) save(dialogue);
  });
  window.addEventListener('scroll', () => {
    if (lastY === scrollY) return;
    cancel();
    if (scrollY === 0) showBookmark();
    else if (reading) timer = window.setTimeout(save, 300);
  }, {passive: true});
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
}
