// 光源和流星轨迹以 coast.webp 的原始像素为坐标，竖屏补景用自己的 SVG 坐标。
const width = 1671, height = 941;
const stars = [
  [87, 181], [99, 77], [283, 63], [355, 140], [373, 41], [401, 223],
  [493, 130], [508, 256], [567, 25], [607, 168], [689, 138], [733, 219],
  [770, 131], [832, 224], [858, 139], [869, 303], [942, 206], [982, 289],
  [1013, 156], [1040, 41], [1068, 299], [1104, 102], [1162, 188],
  [1280, 192], [1313, 87], [1438, 130]
];
const portraitStars = [
  [39.8, 153.6], [111.9, 58.7], [169.8, 41.9], [205.9, 41.2],
  [286, 45.1], [342.7, 107.1], [375.6, 206.2], [76.9, 246.3]
];
const lamps = [
  // 台灯、拱桥两端、洋馆壁灯、石阶旁的两盏路灯。
  [638, 573, 154], [853, 438, 51], [1120, 445, 53],
  [1225, 436, 72], [1237, 685, 70], [1040, 789, 108]
];
const between = (min: number, max: number) => min + Math.random() * (max - min);

function light(layer: HTMLElement, type: string, x: number, y: number, size: number, cycle: number) {
  const point = document.createElement('span');
  point.className = type;
  point.style.left = x + '%';
  point.style.top = y + '%';
  point.style.width = size + '%';
  point.style.animationDuration = cycle + 's';
  point.style.animationDelay = -Math.random() * cycle + 's';
  layer.append(point);
}

function illuminate(layer: HTMLElement, sky: HTMLElement) {
  for (const [x, y] of stars) {
    light(layer, 'twinkle', x / width * 100, y / height * 100, between(.8, 1.6), between(5, 12));
  }
  for (const [x, y] of portraitStars) {
    light(sky, 'twinkle', x / 390 * 100, y / 844 * 100, between(2.4, 4), between(5, 12));
  }
  for (const [x, y, diameter] of lamps) {
    light(layer, 'lamplight', x / width * 100, y / height * 100, diameter / width * 100, between(6, 11));
  }
  light(layer, 'moonlight', 201 / width * 100, 106 / height * 100, 15, 13);
  // 竖屏裁去左侧的倒影，桥洞下依然可以看到远处的水光。
  for (const [x, y] of [[898, 663], [959, 679], [924, 698], [958, 719]]) {
    light(layer, 'distant-wave', x / width * 100, y / height * 100, between(2, 4), between(4, 8));
  }
}

// 流星仅在两段开阔的夜空中飞行。等待时间由 CSS 动画承担，不需要逐帧计时。
function meteor(layer: HTMLElement, first: boolean) {
  const fromGalaxy = Math.random() < .5;
  const x = fromGalaxy ? between(1160, 1210) : between(940, 1010);
  const y = fromGalaxy ? between(134, 155) : between(72, 99);
  const dx = -between(218, 306);
  const dy = between(95, 142);
  const track = document.createElement('span');
  track.className = 'meteor';
  track.style.left = x / width * 100 + '%';
  track.style.top = y / height * 100 + '%';
  track.style.width = Math.hypot(dx, dy) / width * 100 + '%';
  track.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
  const streak = document.createElement('span');
  streak.style.animationDelay = (first ? between(4, 8) : between(22, 42)) + 's';
  streak.style.animationDuration = between(1.15, 1.55) + 's';
  streak.addEventListener('animationend', () => {
    if (!track.isConnected) return;
    track.remove();
    meteor(layer, false);
  }, { once: true });
  track.append(streak);
  layer.append(track);
}

// 仅在月光落下的 160 × 192 区域叠画碎光。越往近岸，波峰间隔越大。
function reflection(layer: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'sea-light';
  canvas.width = 320;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  layer.append(canvas);
  const crests = Array.from({ length: 26 }, (_, i) => {
    const depth = (i + .5) / 26;
    return {
      y: 4 + 182 * depth * (.48 + .52 * depth),
      phase: between(0, Math.PI * 2),
      speed: between(1.4, 2.2),
      reach: between(12, 25) + depth * 8,
      strength: (.6 + depth) * Math.sin(Math.PI * depth) ** .6
    };
  });
  const silver = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  silver.addColorStop(0, '#fffaff');
  silver.addColorStop(.35, '#d8e6ffcc');
  silver.addColorStop(1, '#94bcff00');
  const blue = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  blue.addColorStop(0, '#0d286e');
  blue.addColorStop(1, '#15347800');

  const ripple = (x: number, y: number, rx: number, ry: number, color: CanvasGradient, alpha: number) => {
    if (alpha < .004) return;
    ctx.setTransform(2 * rx, 0, 0, 2 * ry, 2 * x, 2 * y);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(-1, -1, 2, 2);
  };
  return () => {
    const t = performance.now() / 1000;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const crest of crests) {
      const phase = t * crest.speed + crest.phase;
      const x = 80 + 12 * Math.sin(phase * .58) + 6 * Math.cos(phase);
      const y = crest.y + 1.35 * Math.sin(phase);
      const swell = .5 + .5 * Math.cos(phase + .7 * Math.sin(t));
      const length = crest.reach * (.65 + swell);
      ripple(x, y + 2, length * 1.5, 2.3, blue, .16 * crest.strength * (1 - swell));
      ripple(x, y, length, 1.5, silver, .32 * crest.strength * swell);
      for (let j = -1; j <= 1; j++) {
        const glint = Math.max(0, Math.sin(phase * 1.5 + j * 2.4));
        ripple(x + j * 21 + 6 * Math.sin(phase + j), y + j * 1.1,
          3 + 9 * glint, 1, silver, .58 * crest.strength * glint ** 3);
      }
    }
  };
}

export function initCoastMotion() {
  if (!CSS.supports('width', '1cqh')) return;
  const coast = document.querySelector<HTMLElement>('.coast')!;
  const layer = coast.querySelector<HTMLElement>('.coast-light')!;
  const image = coast.querySelector('img')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer: number | undefined;
  let draw: (() => void) | undefined;
  let visible = false;
  let active = false;

  function syncSea() {
    clearInterval(timer);
    if (active && visible && draw) {
      draw();
      timer = window.setInterval(draw, Math.ceil(1000 / 24));
    }
  }

  function update() {
    const run = !document.hidden && !reduced.matches && image.naturalWidth > 0;
    if (run === active) return;
    active = run;
    coast.classList.toggle('lit', active);
    if (active) {
      if (!layer.childElementCount) {
        illuminate(layer, coast.querySelector('.night')!);
        draw = reflection(layer);
        const water = layer.querySelector('canvas');
        if (water) {
          // 竖屏、超宽屏等看不到倒影的画幅不启动水面绘制。
          const observer = new IntersectionObserver(entries => {
            visible = entries[entries.length - 1].intersectionRatio > 0;
            syncSea();
          }, { threshold: .01 });
          observer.observe(water);
        }
      }
      meteor(layer, true);
    } else {
      layer.querySelector('.meteor')?.remove();
    }
    syncSea();
  }
  image.addEventListener('load', update, { once: true });
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  update();
}
