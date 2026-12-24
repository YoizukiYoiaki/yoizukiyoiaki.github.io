// 编号与原始差分文件一致，Markdown 里只需填写表情名。
const expressions = [
  '无表情', '困倦', '疑惑', '闹别扭', '憋笑', '微笑',
  '认真思考', '得意', '震惊', '害羞', '生气', '失落',
  'ジト目', '呆れ顔', '正面嫌弃', '歪头嫌弃', '睡眼惺忪', '眼睛一亮',
  '心虚', '虚无', '猫嘴', '营业假笑', '坏笑', '死鱼眼流泪'
];

function element(hName, children, hProperties = {}) {
  return { type: 'blockquote', data: { hName, hProperties }, children };
}

function label(tag, value) {
  return element(tag, [{ type: 'text', value }]);
}

// 从段首移除标记，保留后面的强调、公式和其他 Markdown 节点。
function takeMarker(paragraph, pattern) {
  const text = paragraph?.type === 'paragraph' && paragraph.children[0];
  if (text?.type !== 'text') return;
  const match = pattern.exec(text.value);
  if (!match) return;
  text.value = text.value.slice(match[0].length);
  if (!text.value) paragraph.children.shift();
  return match;
}

function dialogue(block, file) {
  const turns = [];
  let title = '宵明的吐槽';
  for (const paragraph of block.children) {
    const marker = takeMarker(paragraph, /^\[!宵明(?:[:：]([^|\]\n]+))?(?:\|([^\]\n]+))?\]\s*/);
    if (marker) {
      const expression = marker[1]?.trim() || '无表情';
      const number = expressions.indexOf(expression) + 1;
      if (!number) file.fail('未知的宵明表情「' + expression + '」', paragraph);
      if (marker[2]) {
        if (turns.length) file.fail('请只在首句填写折叠标题', paragraph);
        title = marker[2].trim() || title;
      }
      turns.push({ expression, number, lines: [] });
    }
    if (!turns.length) return;
    if (!marker || paragraph.children.length) turns.at(-1).lines.push(paragraph);
  }

  const frames = turns.map(({expression, number, lines}) => {
    if (!lines.length) file.fail('宵明的对白缺少台词', block);
    const src = '/expressions/' + String(number).padStart(2, '0') + '.webp';
    return element('div', [
      element('img', [], { src, alt: '宵明 · ' + expression, width: 384, height: 384, loading: 'lazy' }),
      element('div', [label('strong', '宵月宵明'), ...lines], { className: ['speech'] })
    ], { className: ['turn'] });
  });
  return element('details', [
    label('summary', title),
    element('div', frames, { className: ['dialogue'] })
  ], { className: ['annotation', 'xiaoming'] });
}

export default function remarkNotes() {
  return (tree, file) => {
    const blocks = [];
    for (const block of tree.children) {
      if (block.type !== 'blockquote') {
        blocks.push(block);
        continue;
      }
      const first = block.children[0];
      if (!takeMarker(first, /^\[!旁注\]\s*/)) {
        blocks.push(dialogue(block, file) ?? block);
        continue;
      }
      if (!first.children.length) block.children.shift();
      const note = element('details', [label('summary', '作者旁注'), ...block.children],
        { className: ['annotation', 'sidenote'] });
      // 同一行的高度由较长的一侧决定，连续旁注不会互相遮挡。
      if (blocks.at(-1)?.type === 'paragraph') {
        const paragraph = blocks.pop();
        blocks.push(element('div', [paragraph, note], { className: ['annotated'] }));
      } else {
        blocks.push(note);
      }
    }
    tree.children = blocks;
  };
}
