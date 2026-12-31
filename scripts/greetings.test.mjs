import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extras, greetings, timeGreetings } from '../src/data/site.ts';
import { createGreetings } from '../src/scripts/greetings.ts';

const first = () => 0;
// 下午没有时段问候，原有规则的测试不依赖运行时的本机时钟。
const afternoon = (storage, random) => createGreetings(storage, random, () => new Date(2026, 11, 31, 15));

function testStorage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
}

test('连点彩蛋不占用常规对白，结尾后以首句开启下一轮', () => {
  const dialog = afternoon(undefined, first);
  const ordinary = [dialog.start()];
  const milestones = [3, 5, 10, 15];
  const clicks = greetings.length - 1 + milestones.length;
  for (let click = 1; click <= clicks; click++) {
    const line = dialog.another();
    if (milestones.includes(click)) assert.equal(line, extras.changes[click]);
    else ordinary.push(line);
  }
  assert.equal(new Set(ordinary).size, greetings.length);
  assert.deepEqual(new Set(ordinary), new Set(greetings));
  assert.deepEqual([dialog.another(), dialog.another()], extras.ending);
  assert.equal(dialog.another(), greetings[0]);
  assert.notEqual(dialog.another(), greetings[0]);
});

test('多标签页和刷新后接着抽，跨轮不连着重复，也不把结尾当作开场', () => {
  const storage = testStorage();
  // 倒序抽完一轮后再从头抽，让新旧两轮在首句上发生冲突。
  const open = () => afternoon(storage, () => .999);
  const tab = open();
  const seen = [tab.start(), open().start(), tab.another()];
  while (seen.length < greetings.length) seen.push(open().start());
  assert.deepEqual(new Set(seen), new Set(greetings));
  const next = afternoon(storage, first).start();
  assert.ok(greetings.includes(next));
  assert.notEqual(next, seen.at(-1));
});

test('结尾期间另一标签页已抽到首句时继续去重', () => {
  const storage = testStorage();
  storage.setItem('yoizuki:greetings:v1', JSON.stringify(greetings.slice(0, -1).map((_, i) => i)));
  const tab = afternoon(storage, first);
  assert.equal(tab.start(), greetings.at(-1));
  assert.equal(tab.another(), extras.ending[0]);
  assert.equal(afternoon(storage, first).start(), greetings[0]);
  assert.equal(tab.another(), extras.ending[1]);
  assert.notEqual(tab.another(), greetings[0]);
});

test('存储损坏或不可用时在本页继续去重', () => {
  const denied = () => { throw new Error('存储不可用'); };
  for (const getItem of [denied, () => '{', () => 'null']) {
    const dialog = afternoon({ getItem, setItem: denied }, first);
    const lines = [dialog.start(), dialog.another(), dialog.another()];
    assert.ok(lines.every(line => greetings.includes(line)));
    assert.equal(new Set(lines).size, 3);
  }
});

test('每次重新进入标题后重计换句次数，返回彩蛋只播放一轮', () => {
  const dialog = afternoon(undefined, first);
  const opening = dialog.start();
  dialog.another();
  dialog.another();
  for (const line of extras.returns) {
    assert.equal(dialog.start(), line);
    assert.ok(greetings.includes(dialog.another()));
    assert.ok(greetings.includes(dialog.another()));
    assert.equal(dialog.another(), extras.changes[3]);
  }
  const next = dialog.start();
  assert.ok(greetings.includes(next));
  assert.notEqual(next, opening);
});

test('在 30 秒、1 分钟、3 分钟和 10 分钟整切换停留对白', () => {
  const open = ms => afternoon(undefined, first).start(ms);
  assert.ok(greetings.includes(open(29_999)));
  for (const [index, ms] of [30_000, 60_000, 180_000, 600_000].entries()) {
    assert.equal(open(ms), extras.idle[index]);
    if (index > 0) assert.equal(open(ms - 1), extras.idle[index - 1]);
  }
});

test('仅近期流星命中概率时出现彩蛋，流星和停留优先于返回对白', () => {
  const dialog = afternoon(undefined, () => .249);
  assert.ok(greetings.includes(dialog.start(0, false)));
  assert.ok(extras.meteor.includes(dialog.start(0, true)));
  assert.equal(dialog.start(60_000), extras.idle[1]);
  assert.ok(greetings.includes(afternoon(undefined, () => .25).start(0, true)));
});

const { T01, T02, T03, T04, T05, T06, T07, T08 } = timeGreetings;
const rolls = (...values) => () => values.shift() ?? 0;

test('按设备本地时间切换八句问候，14 至 18 点保持常规对白', () => {
  const at = (h, m, pick) => createGreetings(undefined, rolls(.149, pick),
    () => new Date(2026, 11, 31, h, m)).start();
  for (const [h, m, expected] of [
    [0, 0, T07], [4, 59, T07], [5, 0, T01], [7, 59, T01],
    [8, 0, T03], [11, 59, T03], [12, 0, T04], [13, 59, T04],
    [18, 0, T05], [21, 59, T05], [22, 0, T06], [23, 59, T06]
  ]) assert.equal(at(h, m, .499), expected);
  assert.equal(at(0, 0, .5), T08);
  assert.equal(at(5, 0, .5), T02);
  assert.ok(greetings.includes(at(14, 0, 0)));
  assert.ok(greetings.includes(at(17, 59, 0)));
});

test('15% 门槛同样适用于换句，每次开场最多一次，不消耗常规句', () => {
  let now = new Date(2026, 11, 31, 11, 59);
  const dialog = createGreetings(undefined, rolls(.15), () => now);
  assert.equal(dialog.start(), greetings[0]);
  now = new Date(2026, 11, 31, 12);
  assert.equal(dialog.another(), T04);
  assert.equal(dialog.another(), greetings[1]);
  assert.equal(dialog.another(), extras.changes[3]);
  assert.equal(dialog.start(), extras.returns[0]);
  assert.equal(dialog.another(), T04);
});

test('流星、停留、连点和整轮结尾优先，换轮不重置本次开场的问候', () => {
  let hour = 15;
  const dialog = createGreetings(undefined, first, () => new Date(2026, 11, 31, hour));
  dialog.start();
  dialog.another();
  dialog.another();
  hour = 18;
  assert.equal(dialog.another(), extras.changes[3]);
  assert.equal(dialog.another(), T05);
  const last = greetings.length + Object.keys(extras.changes).length;
  for (let click = 5; click < last; click++) dialog.another();
  assert.equal(dialog.another(), greetings.at(-1));
  assert.deepEqual([dialog.another(), dialog.another()], extras.ending);
  assert.equal(dialog.another(), greetings[0]);
  assert.equal(dialog.another(), greetings[1]);
  assert.equal(dialog.start(60_000, true), extras.meteor[0]);
  assert.equal(dialog.start(60_000), extras.idle[1]);
});

test('跨年后仅次日凌晨加权，抽到 T08 后恢复各半，未命中时保留机会', () => {
  const storage = testStorage();
  const night = () => new Date(2026, 11, 31, 23, 59);
  const next = (...values) => createGreetings(storage, rolls(...values), () => new Date(2027, 0, 1, 0)).start();
  assert.equal(createGreetings(storage, first, night).start(), T06);
  assert.ok(greetings.includes(next(.15)));
  assert.equal(next(0, .199), T07);
  assert.equal(next(0, .2), T08);
  assert.equal(next(0, .2), T07);
});

test('错过次日凌晨则五点过期，清晨问候不受加权影响', () => {
  const storage = testStorage();
  const night = () => new Date(2026, 11, 31, 22);
  assert.equal(createGreetings(storage, first, night).start(), T06);
  const morning = () => new Date(2027, 0, 1, 5);
  assert.equal(createGreetings(storage, rolls(0, .3), morning).start(), T01);
  assert.equal(storage.getItem('yoizuki:greetings:tomorrow:v1'), null);
  const later = () => new Date(2027, 0, 2, 1);
  assert.equal(createGreetings(storage, rolls(0, .3), later).start(), T07);
});

test('禁用存储时仍可抽到时段问候，写入失败不影响常规句去重', () => {
  const denied = () => { throw new Error('存储不可用'); };
  const night = () => new Date(2026, 11, 31, 22);
  const storage = testStorage();
  assert.equal(afternoon(storage, first).start(), greetings[0]);
  for (const [getItem, next] of [[denied, greetings[0]], [storage.getItem, greetings[1]]]) {
    const dialog = createGreetings({ getItem, setItem: denied }, first, night);
    assert.equal(dialog.start(), T06);
    assert.equal(dialog.another(), next);
  }
});
