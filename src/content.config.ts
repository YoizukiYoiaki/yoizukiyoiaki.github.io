import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { sections } from './data/site';

const posts = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/posts' }),
  schema: z.object({
    uid: z.string().regex(/^post-[0-9]+$/),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string().min(1),
    date: z.coerce.date(),
    sections: z.array(z.enum(sections.map(s => s.id))).min(1),
    genre: z.string().trim().min(1).optional(),
    painting: z.string().regex(/^\/[\w/-]+\.(webp|png|jpe?g|avif)$/).optional(),
    subjects: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([])
  })
});
export const collections = { posts };
