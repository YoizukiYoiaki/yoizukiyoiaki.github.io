import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { literaryGenres, sections } from './data/site';

const posts = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/posts' }),
  schema: z.object({
    uid: z.string().regex(/^post-[0-9]+$/),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string().min(1),
    titleBreak: z.number().int().positive().optional(),
    date: z.coerce.date(),
    sections: z.array(z.enum(sections.map(s => s.id))).min(1),
    genre: z.enum(literaryGenres).optional(),
    author: z.string().trim().min(1).optional(),
    form: z.string().trim().min(1).optional(),
    status: z.enum(['已完结', '连载中', '暂停更新', '独立作品']).optional(),
    colophon: z.string().optional(),
    painting: z.string().regex(/^\/[\w/-]+\.(webp|png|jpe?g|avif)$/).optional(),
    subjects: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([])
  }).refine(data => !data.sections.includes('literature') || !!data.genre, {
    path: ['genre'], message: '文学作品需要填写分类'
  })
});
const afterwords = defineCollection({
  loader: glob({ pattern: '**/afterword.md', base: './src/content/posts' }),
  schema: z.object({ sample: z.boolean().default(false) })
});

export const collections = { posts, afterwords };
