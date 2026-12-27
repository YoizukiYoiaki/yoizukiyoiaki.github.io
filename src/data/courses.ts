import type { CollectionEntry } from 'astro:content';

export interface Lesson {
  uid: string;
  slug: string;
  title: string;
  order: number;
  unit?: string;
}

export function collectCourses(posts: CollectionEntry<'posts'>[]) {
  const courses = new Map<string, { lessons: Lesson[]; subjects: Set<string> }>();
  for (const { data } of posts) {
    const { course, title, slug } = data;
    if (!course) continue;
    const group = courses.get(course.title) ?? { lessons: [] as Lesson[], subjects: new Set<string>() };
    group.lessons.push({ uid: data.uid, title, slug, order: course.order, unit: course.unit });
    data.subjects.forEach(id => group.subjects.add(id));
    courses.set(course.title, group);
  }
  for (const [title, { lessons }] of courses) {
    lessons.sort((a, b) => a.order - b.order);
    lessons.forEach((lesson, index) => {
      if (lessons[index - 1]?.order === lesson.order)
        throw new Error(`《${title}》第 ${lesson.order} 讲重复：${lessons[index - 1].slug}、${lesson.slug}`);
    });
  }
  return courses;
}
