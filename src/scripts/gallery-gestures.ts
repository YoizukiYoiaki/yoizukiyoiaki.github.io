type Point = { x: number; y: number };
const origin = { x: 0, y: 0 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
const clamp = (value: number, range: number) => Math.max(-range, Math.min(range, value));
const maxZoom = 5;

export function initGestures(
  stage: HTMLElement,
  change: (delta: number) => void,
  toggle: () => void,
  report: (percent: number) => void
) {
  const image = stage.querySelector('img')!;
  const pointers = new Map<number, Point>();
  let zoom = 1;
  let offset = origin;
  let start = origin;
  let moved = false;
  let pinched = false;
  let pendingTap: { timer: number; point: Point } | undefined;

  // 根据 object-fit: contain 的实际画幅限位，避免拖到画面外的留白。
  function render() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const iw = image.naturalWidth || w, ih = image.naturalHeight || h;
    if (!w || !h) return;
    const fit = Math.min(w / iw, h / ih);
    offset = {
      x: clamp(offset.x, Math.max(0, (iw * fit * zoom - w) / 2)),
      y: clamp(offset.y, Math.max(0, (ih * fit * zoom - h) / 2))
    };
    image.style.transform = 'translate(' + offset.x + 'px,' + offset.y + 'px) scale(' + zoom + ')';
    stage.classList.toggle('zoomed', zoom > 1);
    report(Math.round(zoom * 100));
  }

  // 缩放时把原来的指尖位置映射到新的指尖位置，双指平移也使用同一计算。
  function scaleTo(target: number, from = origin, to = from) {
    const next = target < 1.005 ? 1 : Math.min(maxZoom, target);
    offset = {
      x: to.x + (offset.x - from.x) * next / zoom,
      y: to.y + (offset.y - from.y) * next / zoom
    };
    zoom = next;
    render();
  }
  function point(e: MouseEvent) {
    const rect = stage.getBoundingClientRect();
    return {x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2};
  }
  function cancelTap() {
    clearTimeout(pendingTap?.timer);
    pendingTap = undefined;
  }
  function tap(p: Point) {
    const double = pendingTap && distance(pendingTap.point, p) < 36;
    cancelTap();
    if (double) {
      scaleTo(zoom > 1 ? 1 : 2.5, p);
    } else {
      pendingTap = {point: p, timer: window.setTimeout(() => {
        pendingTap = undefined;
        toggle();
      }, 280)};
    }
  }

  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    stage.setPointerCapture(e.pointerId);
    const p = point(e);
    if (!pointers.size) {
      start = p;
      moved = pinched = false;
    } else {
      pinched = true;
      cancelTap();
    }
    pointers.set(e.pointerId, p);
  });
  stage.addEventListener('pointermove', e => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    const p = point(e);
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    pointers.set(e.pointerId, p);
    if (distance(start, p) > 8) {
      moved = true;
      cancelTap();
    }
    if (other) {
      const d = distance(previous, other);
      if (d > 1) scaleTo(zoom * distance(p, other) / d, middle(previous, other), middle(p, other));
    } else if (zoom > 1) {
      scaleTo(zoom, previous, p);
    }
  });
  stage.addEventListener('pointerup', e => {
    if (!pointers.delete(e.pointerId) || pointers.size || pinched) return;
    const p = point(e);
    const dx = p.x - start.x, dy = p.y - start.y;
    if (!moved && distance(start, p) <= 8) {
      tap(p);
    } else if (zoom === 1 && Math.abs(dx) > 44 && Math.abs(dx) > 1.3 * Math.abs(dy)) {
      change(dx < 0 ? 1 : -1);
    }
  });
  function cancelPointer(e: PointerEvent) {
    if (pointers.delete(e.pointerId)) pinched = true;
  }
  stage.addEventListener('pointercancel', cancelPointer);
  stage.addEventListener('lostpointercapture', cancelPointer);
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const step = e.deltaMode === 0 ? e.deltaY / 500 : Math.sign(e.deltaY) / 5;
    scaleTo(zoom * Math.exp(-step), point(e));
  }, {passive: false});
  stage.addEventListener('click', e => { if (e.detail === 0) toggle(); });
  image.addEventListener('load', render);
  new ResizeObserver(render).observe(stage);
  return {
    adjust(step: number) {
      cancelTap();
      scaleTo(step ? zoom + step : 1);
    },
    reset() {
      cancelTap();
      pointers.clear();
      scaleTo(1);
    }
  };
}
