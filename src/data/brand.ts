import original from '../../public/yoizuki.svg?raw';

const mark = original
  .replace('<svg ', '<svg width="440" height="440" ');
export const serif = 'Noto Serif SC, Noto Serif CJK SC, Songti SC, SimSun, serif';
export const english = 'YOIZUKI OBSERVATORY';

export function symbol(x: number, y: number, size: number) {
  return `<g transform="translate(${x} ${y}) scale(${size / 440})">${mark}</g>`;
}

export const formats = ['horizontal', 'vertical', 'bilingual'] as const;
export function lockup(format: typeof formats[number]) {
  const vertical = format === 'vertical';
  const both = format === 'bilingual';
  const [width, height] = vertical ? [490, 370] : [660, 190];
  const x = vertical ? 245 : 417;
  const y = vertical ? 329 : both ? 103 : 125;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"
    width="${width}" height="${height}" fill="#edf1ff" text-anchor="middle">
    ${symbol(vertical ? 128 : 0, 0, vertical ? 234 : 190)}
    <text x="${x + 6}" y="${y}" font-family="${serif}" font-size="76" letter-spacing="12">宵月观测所</text>
    ${both ? `<text x="${x+3}" y="150" font-family="Georgia,serif" font-size="23" letter-spacing="6">${english}</text>` : ''}
  </svg>`;
}
