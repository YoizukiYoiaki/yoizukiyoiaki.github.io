// 编号与原始差分文件一致，Markdown 里只需填写表情名。
import expressions from '../src/data/expressions.json' with { type: 'json' };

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

function magazineBlock(block, file) {
  const first = block.children[0];
  const marker = takeMarker(first, /^\[!(引文|研究结论|延伸阅读)(?:[:：]([^\]\n]+))?\]\s*/);
  if (!marker) return;
  if (!first.children.length) block.children.shift();
  const [, kind, title] = marker;
  if (!block.children.length) file.fail(kind + '需要填写正文', block);
  const caption = title?.trim();
  if (kind === '引文') {
    if (caption) block.children.push(label('figcaption', caption));
    return element('figure', block.children, { className: ['mag-pullquote'] });
  }
  if (kind === '研究结论') {
    return element('aside', [
      label('strong', caption || kind), ...block.children
    ], { className: ['mag-result'] });
  }
  return element('details', [
    element('summary', [label('span', kind), ...(caption ? [label('span', caption)] : [])]),
    ...block.children
  ], { className: ['mag-more'] });
}

// 正文和可选吐槽共用双人语法。只有显式标记的引用块会解析说话人。
function conversation(block, file) {
  const marker = takeMarker(block.children[0], /^\[!(对话|吐槽)\]\s*$/);
  if (!marker) return;
  const turns = [];
  for (const paragraph of block.children.slice(1)) {
    const role = takeMarker(paragraph, /^(宵明|我)(?:（([^）]+)）)?[：:]\s*/);
    if (!role || !paragraph.children.length)
      file.fail('每句对白请以「宵明：」或「我：」开头，填写台词并用空引用行分句', paragraph);
    const listening = role[1] === '我';
    const expression = role[2]?.trim() || turns.at(-1)?.expression || '无表情';
    const number = expressions.indexOf(expression) + 1;
    if (!number) file.fail('未知的宵明表情「' + expression + '」', paragraph);
    turns.push({ name: listening ? '我' : '宵月宵明', listening, expression, number, lines: [paragraph] });
  }
  if (!turns.length) file.fail('对白区块缺少台词', block);
  const box = dialogueBox(turns);
  return marker[1] === '对话'
    ? element('div', [box], { className: ['main-dialogue'] })
    : element('details', [label('summary', '宵明的吐槽'), box], { className: ['annotation', 'xiaoming'] });
}

function dialogue(block, file, track) {
  const turns = [];
  let title = '宵明的吐槽';
  for (const paragraph of block.children) {
    const role = track && takeMarker(paragraph, /^\[!角色[:：]([^\]\n]+)\]\s*/);
    if (role) {
      const name = role[1].trim();
      if (!name) file.fail('副音轨缺少角色名', paragraph);
      turns.push({ name, lines: paragraph.children.length ? [paragraph] : [] });
      continue;
    }
    const marker = takeMarker(paragraph, /^\[!宵明(?:[:：]([^|\]\n]+))?(?:\|([^\]\n]+))?\]\s*/);
    if (marker) {
      const expression = marker[1]?.trim() || '无表情';
      const number = expressions.indexOf(expression) + 1;
      if (!number) file.fail('未知的宵明表情「' + expression + '」', paragraph);
      if (marker[2]) {
        if (track || turns.length) file.fail('仅普通吐槽首句可以填写折叠标题', paragraph);
        title = marker[2].trim() || title;
      }
      turns.push({ name: '宵月宵明', expression, number, lines: [] });
    }
    if (!turns.length) return;
    if (!marker || paragraph.children.length) turns.at(-1).lines.push(paragraph);
  }

  for (const turn of turns) if (!turn.lines.length) file.fail(turn.name + '的对白缺少台词', block);
  const box = dialogueBox(turns, track);
  if (track) {
    const content = track[2] ? element('details', [
      label('summary', '涉及后文，点击查看'), box
    ], { className: ['spoiler'] }) : box;
    return element('details', [label('summary', '段落副音轨'), content,
      ...(track[1] ? [label('small', '本段副音轨为临时替代稿，非站长撰写')] : [])
    ], {
      className: ['xiaoming', 'commentary', ...(track[1] ? ['sample'] : [])], hidden: true
    });
  }
  return element('details', [
    label('summary', title),
    box
  ], { className: ['annotation', 'xiaoming'] });
}

function dialogueBox(turns, track) {
  const frames = turns.map(({name, expression, number, lines, listening}) => {
    const portrait = number ? [element('img', [], {
      [track ? 'dataPortrait' : 'src']: '/expressions/' + String(number).padStart(2, '0') + '.webp',
      alt: '宵明 · ' + expression, width: 384, height: 384, loading: 'lazy'
    })] : [];
    return element('div', [
      ...portrait,
      element('div', [label('strong', name), ...lines], { className: ['speech'] })
    ], { className: listening ? ['turn', 'listening'] : ['turn'] });
  });
  return element('div', frames, { className: ['dialogue'] });
}

// 列表内的对话仍然属于原列表项，不打断编号。
function listConversations(list, file) {
  for (const item of list.children) {
    item.children = item.children.map(child => {
      if (child.type === 'list') listConversations(child, file);
      return child.type === 'blockquote' ? conversation(child, file) ?? child : child;
    });
  }
}

export default function remarkNotes() {
  return (tree, file) => {
    const blocks = [];
    for (const block of tree.children) {
      // 只处理独占段落且显式选择杂志图注的图片，保留原始图片节点供 Astro 优化。
      const image = block.type === 'paragraph' && block.children.length === 1 && block.children[0];
      const figure = image?.type === 'image' && /^(宽幅|图注)[｜|](.*)$/.exec(image.title ?? '');
      if (figure) {
        const caption = figure[2].trim();
        image.title = null;
        const children = [image];
        if (caption) children.push(label('figcaption', caption));
        blocks.push(element('figure', children, {
          className: figure[1] === '宽幅' ? ['mag-photo', 'wide'] : ['mag-photo']
        }));
        continue;
      }
      if (block.type === 'list') listConversations(block, file);
      if (block.type !== 'blockquote') {
        blocks.push(block);
        continue;
      }
      const first = block.children[0];
      const magazine = conversation(block, file) ?? magazineBlock(block, file);
      if (magazine) {
        blocks.push(magazine);
        continue;
      }
      const track = takeMarker(first, /^\[!副音轨( 示例)?( 剧透)?\]\s*$/);
      if (track) {
        if (blocks.at(-1)?.type !== 'paragraph') file.fail('副音轨应紧跟正文段落', block);
        block.children.shift();
        const note = block.children.length && dialogue(block, file, track);
        if (!note) file.fail('副音轨需要用角色或宵明标记开始对白', block);
        blocks.push(note);
        continue;
      }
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
