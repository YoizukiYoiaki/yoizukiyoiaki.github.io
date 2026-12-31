import { extras, greetings, timeGreetings } from '../data/site.ts';

const key = 'yoizuki:greetings:v1';
const followUpKey = 'yoizuki:greetings:tomorrow:v1';
const indices = greetings.map((_, i) => i);
const idleAfter = [30_000, 60_000, 180_000, 600_000];

type Store = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;

function browserStorage() {
  try { return window.localStorage; } catch { return undefined; }
}

export function createGreetings(
  storage: Store | undefined = browserStorage(),
  random = Math.random,
  now = () => new Date()
) {
  let seen: number[] = [];
  let changes = 0;
  let ending = -1;
  let started = false;
  let returns = 0;
  let timeShown = false;
  let followUpDay: string | null = null;
  let followUpStore = storage;

  function saveFollowUp(day: string | null) {
    followUpDay = day;
    try {
      if (day === null && followUpStore?.removeItem) followUpStore.removeItem(followUpKey);
      else followUpStore?.setItem(followUpKey, day ?? '');
    } catch { followUpStore = undefined; }
  }

  function timedLine() {
    if (timeShown) return;
    const date = now();
    const hour = date.getHours();
    // 按设备所在时区的日历翻页，不把跨日当成固定经过 24 小时。
    const tomorrow = hour >= 22
      ? new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12).toDateString()
      : null;
    try {
      if (followUpStore) followUpDay = followUpStore.getItem(followUpKey);
    } catch { /* 存储不可读时保留本页的跨日记录。 */ }
    const followUp = hour < 5 && followUpDay === date.toDateString();
    if (followUpDay && !followUp && followUpDay !== tomorrow) saveFollowUp(null);

    if ((hour >= 14 && hour < 18) || random() >= .15) return;
    timeShown = true;
    if (hour < 5) {
      // 前夜听过 T06 时，只调整两句凌晨问候的相对概率，直至接上 T08。
      if (random() < (followUp ? .2 : .5)) return timeGreetings.T07;
      if (followUp) saveFollowUp(null);
      return timeGreetings.T08;
    }
    if (hour < 8) return random() < .5 ? timeGreetings.T01 : timeGreetings.T02;
    if (hour < 12) return timeGreetings.T03;
    if (hour < 14) return timeGreetings.T04;
    if (hour < 22) return timeGreetings.T05;
    saveFollowUp(tomorrow);
    return timeGreetings.T06;
  }

  function nextLine() {
    return timedLine() ?? draw();
  }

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
    timeShown = false;
    const returning = started;
    started = true;
    if (recentMeteor && random() < .25) {
      return extras.meteor[Math.floor(random() * extras.meteor.length)];
    }
    const idle = idleAfter.filter(ms => elapsedMs >= ms).length;
    if (idle) return extras.idle[idle - 1];
    if (returning && returns < extras.returns.length) return extras.returns[returns++];
    return nextLine();
  }

  function another() {
    if (ending >= 0) {
      if (ending < extras.ending.length) return extras.ending[ending++];
      ending = -1;
      changes = 0;
      return draw(true);
    }
    return extras.changes[++changes] ?? nextLine();
  }

  return { start, another };
}
