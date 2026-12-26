import { readFile, writeFile } from 'node:fs/promises';

// 以最终 HTML 的 canonical 为准，避免重复维护文章、章节和跨区收录的路由。
export async function writeSearchFiles({ dir, pages }) {
  const urls = new Set();
  for (const { pathname } of pages) {
    const path = pathname.replace(/^\/+|\/+$/g, '');
    if (path === '404' || path === '404.html') continue;
    const file = path ? path + '/index.html' : 'index.html';
    const html = await readFile(new URL(file, dir), 'utf8');
    const href = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (!href) throw new Error('缺少规范网址：' + file);
    const url = new URL(href);
    if (url.pathname !== '/' + file.slice(0, -'index.html'.length) || url.search || url.hash) {
      throw new Error('规范网址与页面路径不符：' + file);
    }
    urls.add(url.href);
  }
  const root = [...urls].find(href => new URL(href).pathname === '/');
  if (!root) throw new Error('站点地图缺少首页');
  const entries = [...urls].sort().map(href =>
    '  <url><loc>' + href.replaceAll('&', '&amp;') + '</loc></url>');
  await writeFile(new URL('sitemap.xml', dir), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries, '</urlset>', ''
  ].join('\n'));
  await writeFile(new URL('robots.txt', dir),
    'User-agent: *\nAllow: /\n\nSitemap: ' + root + 'sitemap.xml\n');
}
