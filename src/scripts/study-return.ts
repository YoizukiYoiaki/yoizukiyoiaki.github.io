// 目录快照只随本次导航传递。两个标签页可以各自保留不同的筛选与展开状态。
export function takeShelf(url: URL): string {
  const shelf = url.searchParams.get('shelf') ?? history.state?.shelf ?? '';
  url.searchParams.delete('shelf');
  history.replaceState({ ...history.state, shelf }, '', url);
  return shelf;
}

export function setupStudyReturn(list: HTMLElement) {
  const url = new URL(location.href);
  const initial = takeShelf(url);
  const courses = [...list.querySelectorAll<HTMLElement>('[data-course]')];
  const entries = [...list.querySelectorAll<HTMLAnchorElement>('a[data-post], a[data-lesson]')];
  const id = (a: HTMLAnchorElement) => a.dataset.post ?? a.dataset.lesson!;

  function remember(event: MouseEvent) {
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const entry = entries.find(a => a.pathname === link.pathname);
    if (!entry) return;
    const shelf = new URLSearchParams({
      filter: location.hash, top: String(list.scrollTop), last: id(entry)
    });
    for (const row of courses) {
      if (row.querySelector('details[open]')) shelf.append('open', row.dataset.course!);
    }
    const target = new URL(link.href);
    target.searchParams.set('shelf', shelf.toString());
    link.href = target.href;
    history.replaceState({ ...history.state, shelf: shelf.toString() }, '');
  }
  list.addEventListener('click', remember);
  list.addEventListener('auxclick', remember);

  function restore() {
    const shelf = new URLSearchParams(history.state?.shelf ?? initial);
    if (!shelf.has('last') || shelf.get('filter') !== location.hash) return;
    const open = new Set(shelf.getAll('open'));
    for (const row of courses) row.querySelector('details')!.open = open.has(row.dataset.course!);
    const current = entries.find(a => id(a) === shelf.get('last'));
    for (const a of entries) a.classList.toggle('last-read', a === current);
    list.scrollTop = Number(shelf.get('top')) || 0;
    if (!current) return;
    const anchor = current.getClientRects().length ? current : current.closest('details')?.querySelector('summary');
    if (!anchor) return;
    const bounds = list.getBoundingClientRect();
    const rect = anchor.getBoundingClientRect();
    if (rect.bottom <= bounds.top || rect.top >= bounds.bottom)
      list.scrollTop += rect.top - bounds.top - (bounds.height - rect.height) / 2;
  }
  window.addEventListener('pageshow', () => requestAnimationFrame(restore));
}
