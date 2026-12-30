import { initGestures } from './gallery-gestures';
import { initComparison } from './gallery-comparison';

export function initGalleryViewer() {
  const viewer = document.querySelector<HTMLDialogElement>('#gallery-viewer')!;
  const stage = viewer.querySelector<HTMLElement>('.stage')!;
  const image = stage.querySelector('img')!;
  const line = viewer.querySelector<HTMLElement>('[data-line-text]')!;
  const name = viewer.querySelector<HTMLElement>('[data-name]')!;
  const count = viewer.querySelector<HTMLElement>('[data-count]')!;
  const collection = viewer.querySelector<HTMLElement>('[data-collection]')!;
  const button = (action: string) => viewer.querySelector<HTMLButtonElement>('[data-' + action + ']')!;
  const smaller = button('out'), bigger = button('in'), reset = button('reset');
  const full = button('full');
  const notice = viewer.querySelector<HTMLElement>('.notice')!;
  let noticeTimer: number | undefined;
  let current: HTMLAnchorElement | undefined;
  let ownsFullscreen = false;
  let closing = false;

  function toggleMenu() {
    viewer.classList.toggle('bare');
    stage.focus({preventScroll: true});
  }
  const gestures = initGestures(viewer.querySelector<HTMLElement>('.images')!, change, toggleMenu, percent => {
    reset.textContent = percent + '%';
    smaller.disabled = percent <= 100;
    bigger.disabled = percent >= 500;
  });

  // 只为打开大图新增一条历史记录。翻页更新这一条，返回或前进都能找回最后一张。
  const groups = [...document.querySelectorAll<HTMLElement>('.panel .pictures')].map(grid => ({
    panel: grid.closest<HTMLElement>('.panel')!,
    photos: [...grid.querySelectorAll<HTMLAnchorElement>('a[data-photo]')]
  }));
  const faces = groups.find(g => g.panel.id === 'faces')!;
  const comparison = initComparison(viewer, faces.photos, pair => {
    if (closing) return;
    const state = {...history.state, galleryPair: pair};
    if (viewer.classList.contains('comparing')) {
      history.replaceState(state, '');
      comparison.render(pair);
    } else {
      // 从单张进入时保留上一层大图，切换两侧表情不累积历史记录。
      history.pushState(state, '');
      syncHistory();
    }
  });
  button('compare').onclick = () => {
    if (current && faces.panel.contains(current)) comparison.fromPhoto(faces.photos.indexOf(current));
  };
  function display(group: typeof groups[number], index: number) {
    const wasPair = viewer.classList.contains('comparing');
    if (wasPair) viewer.classList.remove('comparing', 'bare');
    viewer.setAttribute('aria-label', '大图鉴赏');
    button('close').setAttribute('aria-label', '关闭大图');
    button('close').title = '返回目录（Esc）';
    current = group.photos[index];
    viewer.dataset.panel = group.panel.id;
    collection.textContent = group.panel.querySelector('h2')!.textContent;
    name.textContent = current.dataset.photo!;
    line.textContent = current.dataset.line ?? '';
    count.textContent = (index + 1) + ' / ' + group.photos.length;
    image.alt = current.querySelector('img')?.alt ?? current.dataset.photo!;
    stage.setAttribute('aria-description', image.alt);
    image.src = current.href;
    if (!viewer.open) viewer.showModal();
    if (wasPair) button('compare').focus({preventScroll: true});
    gestures.reset();
  }
  for (const group of groups) {
    group.photos.forEach((photo, index) => photo.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      history.pushState({...history.state, galleryPhoto: index}, '');
      display(group, index);
    }));
  }
  function change(delta: number, side = document.activeElement === stage ? 0 : 1) {
    if (closing) return;
    if (viewer.classList.contains('comparing')) return comparison.step(side, delta);
    if (!current) return;
    const group = groups.find(g => g.panel.id === viewer.dataset.panel)!;
    const length = group.photos.length;
    const index = (group.photos.indexOf(current) + delta + length) % length;
    history.replaceState({...history.state, galleryPhoto: index}, '');
    display(group, index);
  }

  function close() {
    if (closing || !viewer.open) return;
    closing = true;
    history.back();
  }
  function syncHistory() {
    closing = false;
    const group = groups.find(g => location.hash === '#' + g.panel.id);
    const index = history.state?.galleryPhoto;
    const pair = history.state?.galleryPair;
    if (group === faces && comparison.valid(pair)) {
      const fromSingle = Number.isInteger(index) && group.photos[index];
      const back = fromSingle ? '返回单张' : '表情鉴赏';
      viewer.classList.add('comparing');
      viewer.classList.remove('bare');
      viewer.dataset.panel = 'faces';
      viewer.setAttribute('aria-label', '表情对比');
      collection.textContent = back;
      button('close').setAttribute('aria-label', fromSingle ? back : '关闭表情对比');
      button('close').title = back + '（Esc）';
      comparison.render(pair);
      if (!viewer.open) viewer.showModal();
      button('close').focus({preventScroll: true});
      gestures.reset();
      return;
    }
    if (group && Number.isInteger(index) && group.photos[index]) {
      display(group, index);
      return;
    }
    if (!viewer.open) return;
    const last = viewer.classList.contains('comparing') ? comparison.entry : current;
    current = undefined;
    viewer.close();
    clearTimeout(noticeTimer);
    notice.textContent = '';
    viewer.classList.remove('bare', 'comparing');
    gestures.reset();
    if (ownsFullscreen && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    ownsFullscreen = false;
    if (last && group?.panel.contains(last)) {
      // 等浏览器恢复历史滚动位置后，再让最后一张缩略图进入视野。
      requestAnimationFrame(() => {
        if (viewer.open || location.hash !== '#' + group.panel.id) return;
        last.focus({preventScroll: true});
        last.scrollIntoView({block: 'nearest', inline: 'nearest'});
      });
    }
  }
  window.addEventListener('popstate', syncHistory);
  syncHistory();

  function updateFullscreen() {
    const active = Boolean(document.fullscreenElement);
    if (!active) ownsFullscreen = false;
    const label = active ? '退出全屏' : '全屏';
    full.setAttribute('aria-pressed', String(active));
    full.setAttribute('aria-label', label);
    full.title = label + '（F）';
    full.querySelector('span')!.textContent = label;
  }
  full.hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange', updateFullscreen);
  updateFullscreen();
  full.onclick = async () => {
    try {
      notice.textContent = '';
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        if (viewer.open) ownsFullscreen = true;
        else await document.exitFullscreen();
      }
    } catch {
      // 窗口未获焦点时也可能被暂时拒绝，保留按钮以便重试。
      if (!viewer.open) return;
      notice.textContent = '浏览器未能切换全屏，请重试或选择「只看画面」。';
      clearTimeout(noticeTimer);
      noticeTimer = window.setTimeout(() => { notice.textContent = ''; }, 3000);
    }
  };
  button('prev').onclick = () => change(-1);
  button('next').onclick = () => change(1);
  button('close').onclick = close;
  button('hide').onclick = toggleMenu;
  smaller.onclick = () => gestures.adjust(-.5);
  bigger.onclick = () => gestures.adjust(.5);
  reset.onclick = () => gestures.adjust(0);
  viewer.addEventListener('cancel', e => {
    e.preventDefault();
    if (viewer.classList.contains('bare')) toggleMenu();
    else close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLSelectElement) return;
    switch (e.key.toLowerCase()) {
      case 'arrowleft': change(-1); break;
      case 'arrowright': change(1); break;
      case '0': gestures.adjust(0); break;
      case '+': case '=': gestures.adjust(.5); break;
      case '-': gestures.adjust(-.5); break;
      case 'm': toggleMenu(); break;
      case 'f': if (!full.hidden) full.click(); break;
      case 'enter': case ' ':
        if (!(e.target instanceof HTMLElement && e.target.classList.contains('stage'))) return;
        toggleMenu();
        break;
      default: return;
    }
    e.preventDefault();
  });
}
