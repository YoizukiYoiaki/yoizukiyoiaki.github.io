import { chapters, number, order, works } from '../data/pixel-chapters';

type Chapter = (typeof chapters)[number];
const el = (id: string) => document.getElementById(id)!;
const link = (id: string) => el(id) as HTMLAnchorElement;
const art = el('art') as HTMLImageElement;
const cover = el('cover') as HTMLImageElement;
const reader = el('reader');
const jump = el('jump');
const gallery = document.querySelector<HTMLAnchorElement>('.to-gallery')!;
const lounge = new URL(location.href).searchParams.get('lounge');
if (lounge) gallery.search = new URLSearchParams({lounge, focus: 'pixel'}).toString();
const page = (id: number) => '#view-' + id;
const home = (chapter: Chapter) => '#chapter-' + chapter.index;
const grid = (chapter: Chapter) => '#index-' + chapter.index;
const jumps: Record<number, [number, string]> = {
  56:[61,'推开天台的门'], 61:[56,'回到夏夜'], 66:[67,'走进梦里'],
  48:[37,'打开个人主页'], 37:[48,'等电话线空下来'], 2:[68,'搭上云中电车']
};
let current = 56;
let alternate = false;
let source = '';
let scroll = 0;
let lastLink = '';

function tile(id: number, thumb: number, title: string, prefix: string) {
  const a = document.createElement('a');
  a.className = 'tile';
  a.href = page(id);
  a.innerHTML = '<span class="thumb"><img loading="lazy" decoding="async" alt=""></span>' +
    '<span class="title"><span class="number"></span></span>';
  a.querySelector('img')!.src = works[thumb].thumb;
  a.querySelector('.number')!.textContent = prefix;
  a.querySelector('.title')!.append(title);
  return a;
}

function showChapter(c: Chapter) {
  el('vol').textContent = 'CH. ' + number(c.index + 1) + '　 /　' + c.ids.length + ' 景';
  el('chapter-title').textContent = c.title;
  el('subtitle').textContent = c.en;
  el('intro').textContent = c.intro;
  link('first').href = page(c.ids[0]);
  link('special').href = page(c.spot);
  link('special').textContent = '✦ ' + c.link;
  const hero = works[c.cover];
  cover.src = hero.src;
  cover.alt = hero.title;
  link('coverlink').href = page(c.cover);
  link('coverlink').textContent = c.cover === c.spot ? '查看封面　↗' : hero.title + '　↗';
  link('showall').href = grid(c);
  el('parts').classList.toggle('pair', c.parts.length === 2);
  el('parts').replaceChildren(...c.parts.map((p, i) => tile(p.ids[0], p.thumb, p.title, number(i + 1))));
}

function showList(c?: Chapter) {
  const list = el('list');
  list.innerHTML = '<div class="over"></div><h1></h1>';
  list.querySelector('.over')!.textContent = '宵明的像素相簿　 /　' + (c?.ids.length ?? order.length) + ' 景';
  list.querySelector('h1')!.textContent = c?.title ?? '全册索引';
  for (const chapter of c ? [c] : chapters) {
    for (const part of chapter.parts) {
      const section = document.createElement('section');
      section.innerHTML = '<div class="section"><h2><a></a></h2><div class="line"></div>' +
        '<span class="note"></span></div><div class="mosaic"></div>';
      const a = section.querySelector('a')!;
      a.href = home(chapter);
      a.textContent = chapter.title;
      if (part.title !== chapter.title) a.after('　·　' + part.title);
      section.querySelector('.note')!.textContent = part.ids.length + ' 景';
      section.querySelector('.mosaic')!.append(...part.ids.map(id =>
        tile(id, id, works[id].title, number(order.indexOf(id) + 1))));
      list.append(section);
    }
  }
}

function paint() {
  const chapter = chapters.find(c => c.ids.includes(current))!;
  const part = chapter.parts.find(p => p.ids.includes(current))!;
  const work = works[current];
  const view = alternate && work.pair ? works[work.pair] : work;
  art.src = alternate && work.alt ? work.alt : view.src;
  art.alt = view.title;
  el('trail').textContent = chapter.title === part.title ? chapter.title : chapter.title + '　/　' + part.title;
  el('tag').textContent = alternate ? (work.pair ? '醒时' : '动画稿') : (work.tag || 'No. ' + number(order.indexOf(current) + 1));
  el('piece').textContent = view.title;
  el('caption').textContent = (alternate && work.pair ? work.pairNote : work.caption) || '';
  el('counter').textContent = number(order.indexOf(current) + 1) + ' / ' + order.length;
  jump.hidden = !(work.pair || work.alt || jumps[current]);
  jump.classList.toggle('held', alternate);
  jump.textContent = work.pair ? (alternate ? '☾ 回到梦里' : '✧ 醒时的上海')
    : work.alt ? (alternate ? '✦ 像素稿' : '✧ 动画稿')
    : jumps[current] ? jumps[current][1] + ' ↗' : '';
  link('contents').href = grid(chapter);
  link('back').href = source || home(chapter);
  document.title = view.title + ' · 宵明的像素相簿';
}

function change() {
  const hash = location.hash || home(chapters[0]);
  const [mode, num] = hash.slice(1).split('-');
  const id = Number(num);
  const fromView = !reader.hidden;
  const viewing = mode === 'view' && order.includes(id);
  const c = mode === 'all' ? undefined : (chapters[id] || chapters[0]);
  const listing = mode === 'all' || mode === 'index';
  el('home').hidden = listing || viewing;
  el('list').hidden = !listing;
  el('top').hidden = viewing;
  reader.hidden = !viewing;
  if (viewing) {
    current = id;
    alternate = false;
    paint();
    if (!fromView) {
      window.scrollTo(0,0);
      link('back').focus({preventScroll:true});
    }
    return;
  }
  reader.classList.remove('bare');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.title = (c?.title ?? '全册索引') + ' · 宵明的像素相簿';
  document.querySelectorAll('nav a').forEach((a,i) => {
    if (i === c?.index) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if (listing) showList(c);
  else showChapter(c!);
  if (fromView && source === hash) {
    window.scrollTo(0,scroll);
    const parent = listing ? el('list') : el('home');
    if (lastLink) parent.querySelector<HTMLElement>(lastLink)?.focus({preventScroll:true});
  } else if (fromView && listing) {
    const target = el('list').querySelector<HTMLElement>('a[href="' + page(current) + '"]');
    target?.scrollIntoView({block:'center'});
    target?.focus({preventScroll:true});
  } else window.scrollTo(0,0);
  source = hash;
  scroll = window.scrollY;
  lastLink = '';
}

document.addEventListener('click', event => {
  if (!reader.hidden || !(event.target instanceof Element)) return;
  const a = event.target.closest<HTMLAnchorElement>('a[href^="#view-"]');
  if (a) {
    scroll = window.scrollY;
    lastLink = a.id ? '#' + a.id : 'a[href="' + a.hash + '"]';
  }
});

function turn(delta: number) {
  const idx = order.indexOf(current);
  location.replace(page(order[(idx + delta + order.length) % order.length]));
}
el('prev').onclick = () => turn(-1);
el('next').onclick = () => turn(1);
jump.onclick = () => {
  const work = works[current];
  if (work.alt || work.pair) {
    alternate = !alternate;
    paint();
  } else if (jumps[current]) location.hash = page(jumps[current][0]);
};
function bare() {
  reader.classList.toggle('bare');
  art.focus({preventScroll:true});
}
el('hide').onclick = bare;
el('full').hidden = !document.fullscreenEnabled;
el('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { el('full').hidden = true; }
};

let start: Touch | undefined;
let swiped = false;
art.addEventListener('touchstart', e => {
  start = e.touches.length === 1 ? e.touches[0] : undefined;
  swiped = false;
}, {passive:true});
art.addEventListener('touchcancel', () => {start = undefined;});
art.addEventListener('touchend', e => {
  if (!start || e.touches.length) return;
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  start = undefined;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.3) {
    swiped = true;
    turn(dx > 0 ? -1 : 1);
    setTimeout(() => {swiped = false;},350);
  }
}, {passive:true});
art.onclick = () => { if (!swiped) bare(); };
window.addEventListener('keydown', e => {
  if (reader.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    turn(e.key === 'ArrowRight' ? 1 : -1);
  }
  if (e.target === art && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    bare();
  }
  if (e.key === 'Escape') {
    if (reader.classList.contains('bare')) bare();
    else link('back').click();
  }
  if (e.key.toLowerCase() === 'f') el('full').click();
  if (e.key.toLowerCase() === 'm') bare();
});
history.scrollRestoration = 'manual';
window.addEventListener('hashchange',change);
change();
