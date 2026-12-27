import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import references from './rehype-references.mjs';

const md = await createMarkdownProcessor({ remarkPlugins: [remarkMath], rehypePlugins: [references] });
const render = async (body, sources) => (await md.render(
  sources == null ? body : body + '\n\n## 参考文献\n\n' + sources
)).code;

test('连续引用和重复引用都有独立锚点，保留书目格式', async () => {
  const html = await render('甲[1][2]，乙[1]。', '[1] *书名* [DOI](https://doi.org/)\n\n[2] 另一项');
  for (const id of ['cite-1-1', 'cite-2-1', 'cite-1-2']) {
    assert.ok(html.includes('id="' + id + '" href="#ref-' + id.split('-')[1] + '"'));
    assert.ok(html.includes('href="#' + id + '"'));
  }
  assert.match(html, /<em>书名<\/em> <a href="https:\/\/doi.org\/">DOI<\/a>/);
});

test('不处理无书目文章、数学公式、代码、链接或脚注', async () => {
  assert.equal((await render('数组[1]。')).trim(), '<p>数组[1]。</p>');
  const html = await render('甲[1] $[2]$ $[0,1]$ `[3]` [[4]](/) [^a]\n\n[^a]: [5]', '[1] 来源');
  assert.equal(html.match(/class="citation"/g).length, 1);
  assert.match(html, /data-footnote-ref/);
  assert.match(html, /<a href="\/">\[4\]<\/a>/);
});

test('构建拒绝缺项、重号、漏号、未引用项和错误分段', async t => {
  // Astro 在抛出解析错误前也会打印堆栈。
  t.mock.method(console, 'error', () => {});
  await assert.rejects(render('甲[2]', '[1] 来源'), /没有对应/);
  await assert.rejects(render('甲[1]', '[1] 甲\n\n[1] 乙'), /重复/);
  await assert.rejects(render('甲[1]', '[1] 甲\n\n[3] 乙'), /编号应为/);
  await assert.rejects(render('甲[1]', '[1] 甲\n\n[2] 乙'), /未在正文引用/);
  await assert.rejects(render('甲[1]', '[1] 甲\n[2] 乙'), /空一行/);
});
