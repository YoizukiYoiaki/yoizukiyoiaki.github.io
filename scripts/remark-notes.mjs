// 只识别顶层引用块的首行标记，正文仍沿用 Markdown 的公式和链接处理。
export default function remarkNotes() {
  return (tree) => {
    const blocks = [];
    for (const block of tree.children) {
      const first = block.type === 'blockquote' && block.children[0];
      const text = first?.type === 'paragraph' && first.children[0];
      const marker = text?.type === 'text' && /^\[!(旁注|宵明)\]\s*/.exec(text.value);
      if (!marker) {
        blocks.push(block);
        continue;
      }

      const aside = marker[1] === '旁注';
      text.value = text.value.slice(marker[0].length);
      if (!text.value) first.children.shift();
      if (!first.children.length) block.children.shift();
      block.data = {
        hName: 'details',
        hProperties: { className: ['annotation', aside ? 'sidenote' : 'xiaoming'] }
      };
      block.children.unshift({
        type: 'paragraph',
        data: { hName: 'summary' },
        children: [{ type: 'text', value: aside ? '作者旁注' : '宵明的吐槽' }]
      });

      // 同一行的高度由较长的一侧决定，连续旁注不会互相遮挡。
      if (aside && blocks.at(-1)?.type === 'paragraph') {
        blocks.push({
          type: 'blockquote',
          data: { hName: 'div', hProperties: { className: ['annotated'] } },
          children: [blocks.pop(), block]
        });
      } else {
        blocks.push(block);
      }
    }
    tree.children = blocks;
  };
}
