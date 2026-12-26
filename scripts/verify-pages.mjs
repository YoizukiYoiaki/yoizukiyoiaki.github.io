import assert from 'node:assert/strict';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { parse } from 'parse5';
import sharp from 'sharp';

const origin = 'https://yoizukiyoiaki.github.io';
assert.equal(new URL(process.env.SITE_URL || 'about:blank').href, origin + '/',
  '请将 SITE_URL 设为正式站点根网址');

// 即使本机不区分文件名大小写，也按 Linux 上的实际路径检查资源。
const files = new Set();
for (const name of readdirSync('dist', { recursive: true })) {
  const path = name.replaceAll('\\', '/');
  const stat = lstatSync('dist/' + path);
  assert(!stat.isSymbolicLink(), '发布目录含符号链接 ' + path);
  assert(!/(^|\/)\.|\.(?:map|log|pem|key|bak|md|ts|astro)$/i.test(path), '请复核意外文件 ' + path);
  if (stat.isFile()) files.add(path);
}
const read = path => readFileSync('dist/' + path, 'utf8');
function* elements(node) {
  if (node.tagName) yield [node.tagName, Object.fromEntries(node.attrs.map(a => [a.name, a.value]))];
  for (const child of node.childNodes ?? []) yield* elements(child);
  if (node.content) yield* elements(node.content);
}

const pages = [];
for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const page = origin + '/' + file.replace(/index\.html$/, '');
  const errorPage = file === '404.html';
  const meta = new Map();
  for (const [tag, attrs] of elements(parse(read(file)))) {
    if (tag === 'meta') meta.set(attrs.name ?? attrs.property, attrs.content);
    if (tag === 'link' && attrs.rel === 'canonical') meta.set('canonical', attrs.href);
    for (const ref of [attrs.src, attrs.href, attrs['data-portrait'], attrs['data-initial']]) {
      if (!ref || ref.startsWith('#') || ref.startsWith('data:')) continue;
      const url = new URL(ref, page);
      if (url.origin !== origin) {
        assert(tag === 'a' && ['https:', 'mailto:'].includes(url.protocol), '请复核外部资源 ' + file);
        continue;
      }
      if (errorPage) assert(ref.startsWith('/'), '404 页需要根路径 ' + ref);
      const target = decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith('/') ? 'index.html' : '');
      assert(files.has(target), file + ' 引用了不存在的文件 ' + target);
    }
  }
  if (errorPage) {
    assert.equal(meta.get('robots'), 'noindex');
    continue;
  }
  pages.push(page);
  assert.equal(meta.get('canonical'), page);
  assert.equal(meta.get('og:url'), page);
  assert(meta.get('description')?.trim(), '缺少摘要 ' + file);
  const card = 'share/' + file.replace(/index\.html$/, 'card.jpg');
  for (const key of ['og:image', 'twitter:image']) assert.equal(meta.get(key), origin + '/' + card);
  const { width, height, format } = await sharp('dist/' + card).metadata();
  assert.deepEqual([width, height, format], [1200, 630, 'jpeg']);
}
assert(files.has('index.html') && files.has('404.html'));
const locs = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
assert.deepEqual(locs.sort(), pages.sort());
assert(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
console.log('Pages 本地检查通过，共 %d 页、1 个错误页、%d 个发布文件。', pages.length, files.size);
