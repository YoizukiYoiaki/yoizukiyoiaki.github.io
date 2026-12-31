import { extras, greetings } from '../data/site.ts';

const key = 'yoizuki:greetings:v1';
const indices = greetings.map((_, i) => i);
const idleAfter = [30_000, 60_000, 180_000, 600_000];

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage() {
  try { return window.localStorage; } catch { return undefined; }
}

export function createGreetings(storage: Store | undefined = browserStorage(), random = Math.random) {
  let seen: number[] = [];
  let changes = 0;
  let ending = -1;
  let started = false;
  let returns = 0;

  // 只保存本轮抽过的常规句编号。抽取前重读一次，兼顾已打开的其他标签页。
  function draw(restart = false) {
    if (storage) {
      try {
        const saved = JSON.parse(storage.getItem(key) ?? '[]');
        seen = Array.isArray(saved) && saved.length <= indices.length
          ? [...new Set<number>(saved.filter(i => indices.includes(i)))] : [];
      } catch { /* 存储不可读时沿用本页记录。 */ }
    }
    const previous = seen.at(-1);
    if (seen.length === indices.length) seen = [];
    const pool = indices.filter(i => !seen.includes(i) && i !== previous);
    // 另一个标签页可能已在结尾对白期间开始了新一轮。
    const id = restart && !seen.includes(0) ? 0 : pool[Math.floor(random() * pool.length)];
    seen.push(id);
    try { storage?.setItem(key, JSON.stringify(seen)); } catch { storage = undefined; }
    if (seen.length === indices.length) ending = 0;
    return greetings[id];
  }

  function start(elapsedMs = 0, recentMeteor = false) {
    changes = 0;
    ending = -1;
    const returning = started;
    started = true;
    if (recentMeteor && random() < .25) {
      return extras.meteor[Math.floor(random() * extras.meteor.length)];
    }
    const idle = idleAfter.filter(ms => elapsedMs >= ms).length;
    if (idle) return extras.idle[idle - 1];
    if (returning && returns < extras.returns.length) return extras.returns[returns++];
    return draw();
  }

  function another() {
    if (ending >= 0) {
      if (ending < extras.ending.length) return extras.ending[ending++];
      ending = -1;
      changes = 0;
      return draw(true);
    }
    return extras.changes[++changes] ?? draw();
  }

  return { start, another };
}
