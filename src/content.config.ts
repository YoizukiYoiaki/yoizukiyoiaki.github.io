import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { literaryGenres, sections } from './data/site';
const description = z.string().trim().min(1).optional();
// 北京时间的首次正式刊登日。保留日历字符串，避免被读者所在的时区改变。
const publishedOn = z.iso.date().optional();

const posts = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/posts' }),
  schema: z.object({
    uid: z.string().regex(/^post-[0-9]+$/),
    description,
    showDescription: z.boolean().optional(),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string().min(1),
    titleBreak: z.number().int().positive().optional(),
    date: z.coerce.date(),
    publishedOn,
    sections: z.array(z.enum(sections.map(s => s.id))).min(1),
    magazine: z.object({
      defaultReader: z.boolean().optional(),
      featured: z.boolean().optional(),
      column: z.string().trim().min(1).optional(),
      lead: z.string().trim().min(1).optional()
    }).optional(),
    genre: z.enum(literaryGenres).optional(),
    author: z.string().trim().min(1).optional(),
    form: z.string().trim().min(1).optional(),
    status: z.enum(['已完结', '连载中', '暂停更新', '独立作品']).optional(),
    colophon: z.string().optional(),
    painting: z.string().regex(/^\/[\w/-]+\.(webp|png|jpe?g|avif)$/).optional(),
    subjects: z.array(z.string()).default([]),
    course: z.object({
      uid: z.string().regex(/^course-[0-9]+$/),
      title: z.string().trim().min(1),
      order: z.number().int().positive(),
      unit: z.string().trim().min(1).optional()
    }).optional(),
    tags: z.array(z.string()).default([])
  }).refine(data => !data.course || data.sections.includes('academic'), {
    path: ['course'], message: '系列讲义需要收录在学术区'
  }).refine(data => !data.sections.includes('literature') || !!data.genre, {
    path: ['genre'], message: '文学作品需要填写分类'
  })
});
const afterwords = defineCollection({
  loader: glob({ pattern: '**/afterword.md', base: './src/content/posts' }),
  schema: z.object({ description, publishedOn, sample: z.boolean().default(false), colophon: z.string().optional() })
});

const seriesUid = z.string().regex(/^series-[0-9]+$/);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const series = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/series' }),
  schema: z.object({
    uid: seriesUid,
    description,
    slug,
    epigraph: z.string().trim().min(1).optional(),
    title: z.string().min(1),
    titleBreak: z.number().int().positive().optional(),
    author: z.string().min(1),
    genre: z.literal('小说'),
    form: z.string().min(1),
    status: z.enum(['连载中', '暂停更新', '已完结'])
  })
});
const chapters = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/chapters' }),
  schema: z.object({
    seriesUid,
    publishedOn,
    description,
    slug,
    order: z.number().int(),
    title: z.string().min(1)
  })
});

export const collections = { posts, afterwords, series, chapters };
