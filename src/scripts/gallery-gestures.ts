type Point = { x: number; y: number };
const origin = { x: 0, y: 0 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
const clamp = (value: number, range: number) => Math.max(-range, Math.min(range, value));
const maxZoom = 5;

export function initGestures(
  surface: HTMLElement,
  change: (delta: number, side: number) => void,
  toggle: () => void,
  report: (percent: number) => void
) {
  const stages = [...surface.querySelectorAll<HTMLElement>('.stage')];
  const images = stages.map(stage => stage.querySelector('img')!);
  let side = 0;
  const pointers = new Map<number, Point>();
  let zoom = 1;
  let offset = origin;
  let start = origin;
  let moved = false;
  let pinched = false;
  let pendingTap: { timer: number; point: Point } | undefined;

  // 根据 object-fit: contain 的实际画幅限位，避免拖到画面外的留白。
  function render() {
    const w = stages[0].clientWidth, h = stages[0].clientHeight;
    const iw = images[0].naturalWidth || w, ih = images[0].naturalHeight || h;
    if (!w || !h) return;
    const fit = Math.min(w / iw, h / ih);
    offset = {
      x: clamp(offset.x, Math.max(0, (iw * fit * zoom - w) / 2)),
      y: clamp(offset.y, Math.max(0, (ih * fit * zoom - h) / 2))
    };
    // 两张表情共用同一画幅，缩放后保持眼睛、嘴角等细节对齐。
    const transform = 'translate(' + offset.x + 'px,' + offset.y + 'px) scale(' + zoom + ')';
    stages.forEach((stage, i) => {
      images[i].style.transform = transform;
      stage.classList.toggle('zoomed', zoom > 1);
    });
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
  function sideOf(e: MouseEvent) {
    return e.target === stages[1] ? 1 : 0;
  }
  function point(e: MouseEvent, i = side) {
    const rect = stages[i].getBoundingClientRect();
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

  surface.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) {
      if (side !== sideOf(e)) cancelTap();
      side = sideOf(e);
    }
    stages[side].setPointerCapture(e.pointerId);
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
  surface.addEventListener('pointermove', e => {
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
  surface.addEventListener('pointerup', e => {
    if (!pointers.delete(e.pointerId) || pointers.size || pinched) return;
    const p = point(e);
    const dx = p.x - start.x, dy = p.y - start.y;
    if (!moved && distance(start, p) <= 8) {
      tap(p);
    } else if (zoom === 1 && Math.abs(dx) > 44 && Math.abs(dx) > 1.3 * Math.abs(dy)) {
      change(dx < 0 ? 1 : -1, side);
    }
  });
  function cancelPointer(e: PointerEvent) {
    if (pointers.delete(e.pointerId)) pinched = true;
  }
  surface.addEventListener('pointercancel', cancelPointer);
  surface.addEventListener('lostpointercapture', cancelPointer);
  surface.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const step = e.deltaMode === 0 ? e.deltaY / 500 : Math.sign(e.deltaY) / 5;
    scaleTo(zoom * Math.exp(-step), point(e, sideOf(e)));
  }, {passive: false});
  surface.addEventListener('click', e => { if (e.detail === 0) toggle(); });
  images[0].addEventListener('load', render);
  new ResizeObserver(render).observe(stages[0]);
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
