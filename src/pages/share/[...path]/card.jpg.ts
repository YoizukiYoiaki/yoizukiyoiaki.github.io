import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { sections } from '../../../data/site';
import { getSeries } from '../../../data/series';
import { getAfterwords } from '../../../data/afterwords';
import { renderCard, type Card } from '../../../data/share';

export async function getStaticPaths() {
  const cards = new Map<string, Card>();
  cards.set('', { scene: 'home', title: '宵月观测所' });
  cards.set('about', { scene: 'about', title: '关于本站' });
  cards.set('about/timeline', { scene: 'about', title: '观测所日志', subtitle: '宵月观测所 · 更新与刊登记录' });
  for (const {id, name} of sections) cards.set(id, { scene: id, title: name });
  cards.set('gallery/pixel', { scene: 'pixel', title: '宵明的像素相簿', subtitle: '宵明画廊' });
  for (const {data} of await getCollection('posts')) {
    const {slug, title, titleBreak, sections, magazine} = data;
    const scene = sections.includes('miscellany') && (magazine?.defaultReader || !sections.includes('academic'))
      ? 'miscellany' : sections.includes('academic') ? 'academic' : 'literature';
    cards.set('posts/' + slug, { scene, title, titleBreak,
      subtitle: title.endsWith('（示例）') ? '临时替代稿' : undefined });
  }
  for (const {post, afterword} of await getAfterwords()) {
    const {slug, title, titleBreak} = post.data;
    cards.set('posts/' + slug + '/afterword', {scene: 'literature', title, titleBreak,
      subtitle: afterword.data.sample ? '后记 · 临时替代稿' : '后记'});
  }
  for (const {data, chapters} of await getSeries()) {
    const work = { scene: 'literature', title: data.title, titleBreak: data.titleBreak } as const;
    const path = 'series/' + data.slug;
    cards.set(path, work);
    for (const {entry} of chapters) {
      cards.set(path + '/' + entry.data.slug, {...work, subtitle: entry.data.title});
    }
  }
  return Array.from(cards, ([path, card]) => ({params: {path: path || undefined}, props: {card}}));
}

export const GET: APIRoute = async ({props}) => new Response(
  new Uint8Array(await renderCard(props.card)), { headers: { 'Content-Type': 'image/jpeg' } }
);
