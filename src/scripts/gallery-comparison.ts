type Pair = [number, number];

export function initComparison(
  viewer: HTMLDialogElement,
  faces: HTMLAnchorElement[],
  choose: (pair: Pair) => void
) {
  const stages = [...viewer.querySelectorAll<HTMLElement>('.stage')];
  const sides = [...viewer.querySelectorAll<HTMLElement>('.comparison .side')];
  const presets = [...viewer.querySelectorAll<HTMLButtonElement>('.presets button')].map(button => ({
    button, left: Number(button.dataset.left), right: Number(button.dataset.right)
  }));
  const entry = document.querySelector<HTMLButtonElement>('[data-compare-list]')!;
  let pair: Pair = [presets[0].left, presets[0].right];

  function valid(value: unknown): value is Pair {
    return Array.isArray(value) && value.length === 2 && value[0] !== value[1] &&
      value.every(i => Number.isInteger(i) && faces[i]);
  }
  function render(next: Pair) {
    pair = next;
    sides.forEach((side, i) => {
      const face = faces[pair[i]];
      const img = stages[i].querySelector('img')!;
      if (img.src !== face.href) img.src = face.href;
      img.alt = face.querySelector('img')?.alt ?? face.dataset.photo!;
      stages[i].setAttribute('aria-description', (i === 0 ? '左侧' : '右侧') + img.alt);
      const select = side.querySelector('select')!;
      select.value = String(pair[i]);
      for (const option of select.options) option.disabled = Number(option.value) === pair[1 - i];
      side.querySelector('p')!.textContent = face.dataset.line!;
    });
    for (const {button, left, right} of presets) {
      button.setAttribute('aria-pressed', String(pair.includes(left) && pair.includes(right)));
    }
  }
  function step(side: number, delta: number) {
    const next: Pair = [...pair];
    do {
      next[side] = (next[side] + delta + faces.length) % faces.length;
    } while (next[side] === pair[1 - side]);
    choose(next);
  }
  function fromPhoto(index: number) {
    // 有推荐搭档时优先配对，其他表情默认与无表情对照。
    const match = presets.find(p => p.left === index || p.right === index);
    const neutral = faces.findIndex(face => face.dataset.photo === '无表情');
    const other = match ? (match.left === index ? match.right : match.left)
      : neutral >= 0 && index !== neutral ? neutral : presets[0].left;
    choose([index, other]);
  }

  entry.hidden = false;
  entry.onclick = () => choose(pair);
  viewer.querySelector<HTMLButtonElement>('[data-swap]')!.onclick = () => choose([pair[1], pair[0]]);
  sides.forEach((side, i) => {
    const select = side.querySelector('select')!;
    select.onchange = () => {
      const next: Pair = [...pair];
      next[i] = Number(select.value);
      if (valid(next)) choose(next);
    };
    for (const button of side.querySelectorAll<HTMLButtonElement>('[data-shift]')) {
      button.onclick = () => step(i, Number(button.dataset.shift));
    }
  });
  for (const {button, left, right} of presets) button.onclick = () => choose([left, right]);

  return { entry, valid, render, step, fromPhoto };
}
