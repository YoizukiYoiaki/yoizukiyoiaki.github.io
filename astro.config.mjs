import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkNotes from './scripts/remark-notes.mjs';
import references from './scripts/rehype-references.mjs';
import { writeSearchFiles } from './scripts/search-files.mjs';

// 行内公式与紧随的中文标点一起换行，避免句号单独出现在行首。
function keepMathPunctuation() {
  function visit({ children = [] }) {
    children.forEach((node, index) => {
      if (node.type !== 'element') return;
      const classes = node.properties?.className ?? [];
      if (classes.includes('katex-display')) return;
      if (!classes.includes('katex')) return visit(node);
      const next = children[index + 1];
      const mark = next?.type === 'text' && next.value.match(/^[，。！？、；：]/)?.[0];
      if (!mark) return;
      children[index] = {
        type: 'element', tagName: 'span', properties: { className: ['math-phrase'] },
        children: [node, { type: 'text', value: mark }]
      };
      next.value = next.value.slice(mark.length);
    });
  }
  return visit;
}

export default defineConfig({
  site: process.env.SITE_URL,
  integrations: [{
    name: 'yoizuki-search-files',
    hooks: { 'astro:build:done': writeSearchFiles }
  }],
  output: 'static',
  vite: { server: { strictPort: true } },
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkNotes],
      remarkRehype: {
        footnoteLabel: '脚注',
        footnoteBackLabel: (index, reuse) =>
          '返回正文第 ' + (index + 1) + ' 条脚注' + (reuse > 1 ? '的第 ' + reuse + ' 处引用' : '')
      },
      rehypePlugins: [references, rehypeKatex, keepMathPunctuation]
    })
  }
});
