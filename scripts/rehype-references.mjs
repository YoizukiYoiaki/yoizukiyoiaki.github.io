const text = value => ({ type: 'text', value });
const element = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const isHeading = node => /^h[12]$/.test(node.tagName);
const isBibliography = node => node.tagName === 'h2' && node.children.length === 1 &&
  node.children[0].value?.trim() === '参考文献';

// 在 KaTeX 展开之前，公式仍在 code/pre 内。链接、脚注和标题有各自的锚点。
const skip = new Set(['a', 'code', 'pre', 'math', 'script', 'style', 'textarea', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

export default function references() {
  return (tree, file) => {
    const blocks = tree.children;
    const start = blocks.findIndex(isBibliography);
    if (start < 0) return;
    const entries = new Map();
    let end = start + 1;
    for (; end < blocks.length; end++) {
      const block = blocks[end];
      if (isHeading(block) || block.properties?.dataFootnotes != null) break;
      if (block.type === 'text' && !block.value.trim()) continue;
      const first = block.children?.[0];
      const match = block.tagName === 'p' && first?.type === 'text' && /^\[([1-9]\d*)\]\s+/.exec(first.value);
      if (!match) file.fail('参考文献请按「[1] 书目信息」逐段填写', block);
      if (block.children.some(child => child.type === 'text' && /\n\[\d+\]\s/.test(child.value))) {
        file.fail('两条参考文献之间需要空一行', block);
      }
      const number = match[1];
      if (entries.has(number)) file.fail('重复的参考文献 [' + number + ']', block);
      if (+number !== entries.size + 1) file.fail('参考文献编号应为 [' + (entries.size + 1) + ']', block);
      first.value = first.value.slice(match[0].length);
      if (!first.value && block.children.length === 1) file.fail('缺少书目信息', block);
      entries.set(number, { block, ids: [] });
    }
    if (!entries.size) file.fail('参考文献章节为空', blocks[start]);
    if (blocks.slice(end).some(isBibliography)) file.fail('文章只能有一个参考文献章节', blocks[start]);

    function linkCitations(node) {
      if (!node.children || skip.has(node.tagName) || node.properties?.dataFootnotes != null) return;
      node.children = node.children.flatMap(child => {
        if (child.type !== 'text') {
          linkCitations(child);
          return [child];
        }
        const parts = [];
        let offset = 0;
        for (const match of child.value.matchAll(/\[(\d+)\]/g)) {
          const number = match[1];
          const entry = entries.get(number);
          if (!entry) file.fail('正文引用 ' + match[0] + ' 没有对应的参考文献', child.position ?? node);
          const id = 'cite-' + number + '-' + (entry.ids.length + 1);
          entry.ids.push(id);
          if (match.index > offset) parts.push(text(child.value.slice(offset, match.index)));
          parts.push(element('a', {
            id, href: '#ref-' + number, className: ['citation'], ariaLabel: '参考文献 ' + number
          }, [text(match[0])]));
          offset = match.index + match[0].length;
        }
        if (!offset) return [child];
        if (offset < child.value.length) parts.push(text(child.value.slice(offset)));
        return parts;
      });
    }
    blocks.slice(0, start).forEach(linkCitations);
    blocks.slice(end).forEach(linkCitations);

    const items = [];
    for (const [number, { block, ids }] of entries) {
      if (!ids.length) file.fail('参考文献 [' + number + '] 未在正文引用', block);
      const returns = ids.map((id, index) => {
        const label = '返回文献 ' + number + ' 的第 ' + (index + 1) + ' 处引用';
        const children = [text('↩')];
        if (ids.length > 1) children.push(element('sup', {}, [text(String(index + 1))]));
        return element('a', { href: '#' + id, ariaLabel: label, title: label }, children);
      });
      items.push(element('li', { id: 'ref-' + number, tabIndex: -1 }, [
        element('span', { className: ['ref-number'] }, [text('[' + number + ']')]),
        element('div', { className: ['ref-source'] }, block.children),
        element('div', { className: ['ref-returns'] }, returns)
      ]));
    }
    blocks.splice(start + 1, end - start - 1, element('ol', { className: ['bibliography'] }, items));
  };
}
