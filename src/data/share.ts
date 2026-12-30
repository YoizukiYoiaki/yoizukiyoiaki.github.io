import sharp, { type OverlayOptions } from 'sharp';
import { english, serif, symbol } from './brand';

const backgrounds = {
  home: 'coast', academic: 'study-writing', literature: 'library/room',
  miscellany: 'dome-observe', gallery: 'lounge-welcome', about: 'coast-dawn',
  pixel: 'pixel-album/56'
};
export interface Card {
  scene: keyof typeof backgrounds;
  title: string;
  titleBreak?: number;
  subtitle?: string;
}

const escape = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function shorten(s: string, limit: number) {
  const chars = Array.from(s);
  return chars.length <= limit ? s : chars.slice(0, limit - 1).join('') + '…';
}

function lettering({scene, title, titleBreak, subtitle}: Card) {
  const home = scene === 'home';
  const chars = Array.from(shorten(title.replace(/（示例）$/, ''), 26));
  const split = titleBreak && titleBreak < chars.length && Math.max(titleBreak, chars.length-titleBreak) <= 13
    ? titleBreak : chars.length > 9 ? Math.ceil(chars.length / 2) : 0;
  const lines = split ? [chars.slice(0,split), chars.slice(split)] : [chars];
  // 书房人物和藏书室画框左侧都要留出空隙。
  const width = scene === 'academic' ? 480 : 550;
  const size = home ? 92 : Math.min(78, Math.floor(width / Math.max(...lines.map(row => row.length))) - 3);
  const baseline = home ? 373 : lines.length === 2 ? 301 : 367;
  const accent = scene === 'literature' ? '#ffdaaa' : '#c4dafa';
  const shade = scene === 'literature' ? '#160d18' : '#050e24';
  return new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <linearGradient id="shade">
        <stop stop-color="${shade}" stop-opacity=".93"/>
        <stop offset=".42" stop-color="${shade}" stop-opacity=".7"/>
        <stop offset=".78" stop-color="${shade}" stop-opacity=".07"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#shade)"/>
    <g fill="#f7f6ff" font-family="${serif}">
      ${home ? symbol(72,126,131) : `${symbol(74,61,68)}
        <text x="161" y="107" font-size="30" letter-spacing="5">宵月观测所</text>`}
      ${lines.map((row,i) => `<text x="78" y="${baseline+i*(size+23)}" font-size="${size}"
        letter-spacing="${home ? 14 : 3}">${escape(row.join(''))}</text>`).join('')}
      ${subtitle ? `<text x="82" y="493" fill="${accent}" font-size="36" letter-spacing="3">${escape(shorten(subtitle, 17))}</text>` : ''}
    </g>
    <g fill="${accent}" transform="translate(83 ${home ? 438 : 554})">
      <path d="M0 0H53V1H0ZM70-6Q70 0 76 0Q70 0 70 6Q70 0 64 0Q70 0 70-6"/>
      <text x="94" y="7" font-family="Georgia,serif" font-size="20" letter-spacing="5">${english}</text>
    </g>
  </svg>`);
}

export async function renderCard(card: Card) {
  const layers: OverlayOptions[] = [];
  // 按藏书室原图比例先嵌入画作，再居中裁切为分享图。
  if (card.scene === 'literature') {
    const painting = await sharp('public/library/summer.webp').resize(219,119)
      .modulate({brightness:0.87}).png().toBuffer();
    layers.push({input: painting, left: 663, top: 231});
  }
  const scene = await sharp('public/' + backgrounds[card.scene] + '.webp')
    .resize(1200,676).composite(layers).png().toBuffer();
  return sharp(scene).extract({left:0, top:23, width:1200, height:630})
    .composite([{input:lettering(card)}]).jpeg({quality: 89, chromaSubsampling:'4:4:4'}).toBuffer();
}
