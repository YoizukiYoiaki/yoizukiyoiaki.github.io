import type { CollectionEntry } from 'astro:content';
import type { getAfterwords } from './afterwords';
import type { getSeries } from './series';
import { sections } from './site.ts';
import { openedOn, timelineNotes } from './timeline-notes.ts';

export { openedOn };

type Entry = {
  date: string;
  kind: '重要事件' | '网站更新' | '作品刊登' | '馆藏更新' | '建站前史' | '宵明小史' | '创作逸事';
  context: string;
  title: string;
  href?: string;
  note?: string;
  reply?: string;
  links?: readonly { title: string; href: string }[];
  opening?: boolean;
};

type Sources = {
  posts: CollectionEntry<'posts'>[];
  series: Awaited<ReturnType<typeof getSeries>>;
  afterwords: Awaited<ReturnType<typeof getAfterwords>>;
};

function postContext(post: CollectionEntry<'posts'>['data']) {
  const areas = sections.filter(s => post.sections.includes(s.id));
  const { course, form, genre } = post;
  const detail = course ? `${course.title}第${course.order}讲`
    : form || genre || (areas.length === 1 ? areas[0].name : '');
  return [...areas.map(area => area.room), detail].filter(Boolean).join(' · ');
}

// 只读正式刊登日，不从写作日期、文件时间或 Git 提交日期推断。
export function collectTimeline(
  { posts, series, afterwords }: Sources,
  notes: readonly Entry[] = timelineNotes
) {
  const entries: Entry[] = [];
  const endings = new Map(afterwords.map(({ post, afterword }) => [post.data.uid, afterword.data]));
  // Astro 不保证文件枚举顺序，同日作品按稳定编号排列。
  for (const { data } of posts.toSorted((a, b) => b.data.uid.localeCompare(a.data.uid))) {
    const { publishedOn, title, slug, uid } = data;
    if (!publishedOn || title.endsWith('（示例）')) continue;
    const articleUrl = '/posts/' + slug + '/';
    const article: Entry = {
      date: publishedOn, kind: '作品刊登', context: postContext(data),
      title: '《' + title + '》', href: articleUrl
    };
    entries.push(article);

    const ending = endings.get(uid);
    if (!ending?.publishedOn || ending.sample) continue;
    if (ending.publishedOn < publishedOn) throw new Error('后记刊登日早于正文 ' + slug);
    const href = articleUrl + 'afterword/';
    if (ending.publishedOn === publishedOn) {
      article.links = [{ title: '作者后记', href }];
    } else {
      entries.push({
        date: ending.publishedOn, kind: '作品刊登', context: '藏书室 · 作者后记',
        title: article.title + '后记', href
      });
    }
  }

  // 章节名称、顺序与链接直接沿用藏书室目录。一天连发数章时只写一次书名。
  for (const { data, href, chapters } of series.toSorted((a, b) => a.data.uid.localeCompare(b.data.uid))) {
    if (data.title.endsWith('（示例）')) continue;
    const chaptersByDay = Map.groupBy(chapters, ({ entry }) =>
      entry.data.title.endsWith('（示例）') ? undefined : entry.data.publishedOn);
    for (const [date, list] of chaptersByDay) {
      if (!date) continue;
      entries.push({
        date, kind: '作品刊登', context: '藏书室 · 连载' + data.form, title: '《' + data.title + '》', href,
        links: list.map(({ entry, href }) => ({ title: entry.data.title, href }))
      });
    }
  }
  return [...entries, ...notes];
}

export function timelineMonths(records: Entry[], through?: string) {
  const visible = records.filter(({ date }) => {
    const day = new Date(date);
    if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date)
      throw new Error('日志日期无效 ' + date);
    return !through || date <= through;
  });
  const days = [...Map.groupBy(visible, record => record.date)]
    .sort(([a], [b]) => b.localeCompare(a));
  return Map.groupBy(days, ([date]) => date.slice(0, 7));
}
