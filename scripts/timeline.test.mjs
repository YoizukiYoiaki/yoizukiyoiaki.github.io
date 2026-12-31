import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectTimeline, timelineMonths } from '../src/data/timeline.ts';

const publishedOn = '2026-12-28';
const collect = (input, notes = []) =>
  collectTimeline({ posts: [], series: [], afterwords: [], ...input }, notes);

function post(fields = {}) {
  return { data: {
    uid: 'post-001', slug: 'tide', title: '潮汐', date: new Date('2025-08-16'),
    sections: ['literature'], genre: '随笔', ...fields
  } };
}

test('刊登日期独立于原作日期，标题和链接来自正文', () => {
  const article = post({ publishedOn });
  const entries = collect({ posts: [article] });
  assert.equal(entries.length, 1);
  const [entry] = entries;
  assert.equal(entry.kind, '作品刊登');
  assert.equal(entry.date, publishedOn);
  assert.match(entry.title, /潮汐/);
  assert.match(entry.context, /藏书室/);
  assert.equal(entry.href, '/posts/tide/');
  assert.equal(article.data.date.toISOString().slice(0, 10), '2025-08-16');
});

test('没有刊登日期的作品与临时示例不进入日志', () => {
  const sample = post({ uid: 'post-002', slug: 'example', title: '演示（示例）', publishedOn });
  assert.deepEqual(collect({ posts: [post(), sample] }), []);
});

test('双区收录保留两个所属区域，只记一条作品', () => {
  const shared = post({ publishedOn, sections: ['academic', 'miscellany'], genre: undefined });
  const entries = collect({ posts: [shared] });
  assert.equal(entries.length, 1);
  assert.match(entries[0].context, /书房/);
  assert.match(entries[0].context, /天文台/);
});

test('系列讲义沿用课程名称与实际讲次', () => {
  const lesson = post({
    publishedOn, sections: ['academic'], genre: undefined,
    course: { uid: 'course-001', title: '高中物理', order: 7 }
  });
  const entries = collect({ posts: [lesson] });
  assert.equal(entries.length, 1);
  assert.match(entries[0].context, /书房/);
  assert.match(entries[0].context, /高中物理/);
  assert.match(entries[0].context, /第\s*7\s*讲/);
});

test('同日连载合并且保留原章名与直链，另一天独立展示', () => {
  const data = { uid: 'series-001', title: '沿岸', slug: 'coast', form: '轻小说' };
  const href = '/series/coast/';
  const chapter = (slug, title, order, date) => ({
    entry: { data: { seriesUid: data.uid, slug, title, order, publishedOn: date } },
    href: href + slug + '/'
  });
  const chapters = [
    chapter('opening', '序章', 10, publishedOn),
    chapter('first', '第一章', 20, publishedOn),
    chapter('second', '第二章', 30, '2026-12-30'),
    chapter('third', '第三章', 40)
  ];
  const entries = collect({ series: [{ data, href, chapters }] });
  assert.deepEqual(entries.map(e => e.date).sort(), [publishedOn, '2026-12-30']);
  const first = entries.find(e => e.date === publishedOn);
  assert.match(first.title, /沿岸/);
  assert.deepEqual(first.links.map(link => [link.title, link.href]), [
    ['序章', '/series/coast/opening/'], ['第一章', '/series/coast/first/']
  ]);
});

test('示例后记即使带有刊登日期也不改变正文记录', () => {
  const article = post({ publishedOn });
  const posts = [article];
  const afterwords = [{ post: article, afterword: { data: { sample: true, publishedOn } } }];
  assert.deepEqual(collect({ posts, afterwords }), collect({ posts }));
});

test('同日后记附在作品下，后补的后记单独按实际刊登日记录', () => {
  const article = post({ publishedOn });
  const withEnding = day => collect({
    posts: [article], afterwords: [{ post: article, afterword: { data: { publishedOn: day } } }]
  });
  const sameDay = withEnding(publishedOn);
  assert.equal(sameDay.length, 1);
  assert.deepEqual(sameDay[0].links, [{ title: '作者后记', href: '/posts/tide/afterword/' }]);
  const later = withEnding('2027-01-02');
  assert.deepEqual(later.map(item => [item.date, item.href]), [
    [publishedOn, '/posts/tide/'], ['2027-01-02', '/posts/tide/afterword/']
  ]);
  assert.equal(later[0].links, undefined);
  assert.throws(() => withEnding('2026-12-27'), /后记刊登日早于正文/);
});

test('构建日以后的内容不提前列出，手写日期也必须是有效日历日', () => {
  const records = collect({ posts: [post({ publishedOn })] });
  assert.equal(timelineMonths(records, '2026-12-27').size, 0);
  assert.equal(timelineMonths(records, publishedOn).size, 1);
  for (const date of ['2026-02-29', '2026-1-2', '2026-13-01']) {
    assert.throws(() => timelineMonths([{ date }]), /日志日期无效/);
  }
});

test('手写与自动记录合并，年月日倒序，同日保留输入顺序', () => {
  const note = { date: publishedOn, kind: '网站更新', title: '目录调整', context: '藏书室' };
  const merged = collect({ posts: [post({ publishedOn })] }, [note]);
  assert.equal(merged.length, 2);
  assert.ok(merged.some(entry => entry.title === note.title));
  assert.ok(merged.some(entry => entry.href === '/posts/tide/'));
  const months = timelineMonths([
    ...merged, { ...note, date: '2027-02-01' }, { ...note, date: '2026-12-31' },
    { ...note, date: '2027-01-01' }
  ]);
  assert.deepEqual([...months.keys()], ['2027-02', '2027-01', '2026-12']);
  const december = months.get('2026-12');
  assert.deepEqual(december.map(([date]) => date), ['2026-12-31', publishedOn]);
  assert.deepEqual(december[1][1], merged);
});
