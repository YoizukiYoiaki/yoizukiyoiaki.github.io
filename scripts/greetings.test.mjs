import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extras, greetings } from '../src/data/site.ts';
import { createGreetings } from '../src/scripts/greetings.ts';

const first = () => 0;

test('连点彩蛋不占用常规对白，结尾后以首句开启下一轮', () => {
  const dialog = createGreetings(undefined, first);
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
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value))
  };
  // 倒序抽完一轮后再从头抽，让新旧两轮在首句上发生冲突。
  const open = () => createGreetings(storage, () => .999);
  const tab = open();
  const seen = [tab.start(), open().start(), tab.another()];
  while (seen.length < greetings.length) seen.push(open().start());
  assert.deepEqual(new Set(seen), new Set(greetings));
  const next = createGreetings(storage, first).start();
  assert.ok(greetings.includes(next));
  assert.notEqual(next, seen.at(-1));
});

test('结尾期间另一标签页已抽到首句时继续去重', () => {
  let value = JSON.stringify(greetings.slice(0, -1).map((_, i) => i));
  const storage = { getItem: () => value, setItem: (_, next) => { value = next; } };
  const tab = createGreetings(storage, first);
  assert.equal(tab.start(), greetings.at(-1));
  assert.equal(tab.another(), extras.ending[0]);
  assert.equal(createGreetings(storage, first).start(), greetings[0]);
  assert.equal(tab.another(), extras.ending[1]);
  assert.notEqual(tab.another(), greetings[0]);
});

test('存储损坏或不可用时在本页继续去重', () => {
  const denied = () => { throw new Error('存储不可用'); };
  for (const getItem of [denied, () => '{', () => 'null']) {
    const dialog = createGreetings({ getItem, setItem: denied }, first);
    const lines = [dialog.start(), dialog.another(), dialog.another()];
    assert.ok(lines.every(line => greetings.includes(line)));
    assert.equal(new Set(lines).size, 3);
  }
});

test('每次重新进入标题后重计换句次数，返回彩蛋只播放一轮', () => {
  const dialog = createGreetings(undefined, first);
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
  const open = ms => createGreetings(undefined, first).start(ms);
  assert.ok(greetings.includes(open(29_999)));
  for (const [index, ms] of [30_000, 60_000, 180_000, 600_000].entries()) {
    assert.equal(open(ms), extras.idle[index]);
    if (index > 0) assert.equal(open(ms - 1), extras.idle[index - 1]);
  }
});

test('仅近期流星命中概率时出现彩蛋，流星和停留优先于返回对白', () => {
  const dialog = createGreetings(undefined, () => .249);
  assert.ok(greetings.includes(dialog.start(0, false)));
  assert.ok(extras.meteor.includes(dialog.start(0, true)));
  assert.equal(dialog.start(60_000), extras.idle[1]);
  assert.ok(greetings.includes(createGreetings(undefined, () => .25).start(0, true)));
});
