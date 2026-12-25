import { getCollection, type CollectionEntry } from 'astro:content';

export interface ReaderChapter {
  seriesUid: string;
  slug: string;
  title: string;
  catalogue: { slug: string; title: string; href: string }[];
  directory: string;
  previous?: string;
  next?: string;
}

export async function getSeries() {
  const [works, chapters] = await Promise.all([getCollection('series'), getCollection('chapters')]);
  const byId = new Map<string, CollectionEntry<'chapters'>[]>();
  const slugs = new Set<string>();
  for (const { data: { uid, slug } } of works) {
    if (byId.has(uid) || slugs.has(slug)) throw new Error('连载编号或网址重复：' + uid + ' / ' + slug);
    byId.set(uid, []);
    slugs.add(slug);
  }
  for (const chapter of chapters) {
    const { seriesUid, order, slug } = chapter.data;
    const list = byId.get(seriesUid);
    if (!list) throw new Error('未找到所属连载：' + chapter.id);
    if (list.some(({ data }) => data.slug === slug || data.order === order)) {
      throw new Error('同一连载的章节网址或顺序重复：' + chapter.id);
    }
    list.push(chapter);
  }
  return works.map(({ data }) => {
    const list = byId.get(data.uid)!;
    if (!list.length) throw new Error('连载缺少章节：' + data.title);
    list.sort((a, b) => a.data.order - b.data.order);
    const href = '/series/' + data.slug + '/';
    return { data, href, chapters: list.map(entry => ({
      entry, href: href + entry.data.slug + '/'
    })) };
  });
}
