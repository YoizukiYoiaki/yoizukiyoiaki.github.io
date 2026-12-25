import { getCollection } from 'astro:content';

// 后记和正文按源文件目录配对，公开网址只跟随正文的 slug。
export async function getAfterwords() {
  const [posts, afterwords] = await Promise.all([
    getCollection('posts'), getCollection('afterwords')
  ]);
  const byPath = new Map(posts.map(post => [post.filePath, post]));
  return afterwords.map(afterword => {
    const post = afterword.filePath && byPath.get(afterword.filePath.replace(/afterword\.md$/, 'index.md'));
    if (!post || !post.data.sections.includes('literature') || post.data.sections.includes('academic')) {
      throw new Error('后记缺少同目录的文学正文：' + afterword.filePath);
    }
    return { post, afterword };
  });
}
