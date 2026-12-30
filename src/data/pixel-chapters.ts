import catalogue from './pixel-album.json';

export interface Picture {
  id: number;
  title: string;
  src: string;
  thumb: string;
  caption?: string;
  tag?: string;
  pair?: number;
  pairNote?: string;
  alt?: string;
}

export const works: Record<number, Picture> = catalogue;
const range = (start: number, end: number) => Array.from({length: end-start+1}, (_, i) => i + start);
const part = (title: string, thumb: number, ids: number[]) => ({title, thumb, ids});

export const chapters = [
  {
    title: '千禧上海', en: 'SHANGHAI  /  SUMMER 2000', cover: 56,
    intro: '天台上，收音机唱到第二段，\n远处的云又高了一截。',
    spot: 56, link: '天台上的收音机',
    parts: [
      part('弄堂出发', 43, range(43,48)), part('夏日乘风凉', 52, range(49,54)),
      part('夏夜', 55, range(55,60)), part('天台', 61, range(61,66)), part('梦游', 70, range(67,72))
    ]
  },
  {
    title: '千禧漫游', en: 'DIAL-UP  /  STARDUST MAIL', cover: 38,
    intro: '计数器刚好跳到一千。\n是谁在那边点开了我的主页？',
    spot: 37, link: '访问个人主页',
    parts: [part('千禧漫游', 31, range(31,36)), part('星屑通信', 37, range(37,42))]
  },
  {
    title: '异境手帖', en: 'SUMMER  /  STRANGE TALES', cover: 25,
    intro: '正午十二点，泳池里却是银河。\n今晚没有月亮，因为还没洗好。',
    spot: 20, link: '放学后的第零层',
    parts: [part('夏日异闻', 27, [25,29,21,26,28,20,27,30,22]), part('异境五景', 17, [17,18,19,23,24])]
  },
  {
    title: '观测十六景', en: 'YOIZUKI  /  SIXTEEN VIEWS', cover: 1,
    intro: '如果把观测所搬到世界的另一端，\n推开窗，能看见哪一片星空？',
    spot: 2, link: '去云上终点站',
    parts: [part('海岸与星空', 1, range(1,8)), part('四季与远方', 12, range(9,16))]
  }
].map((chapter, index) => ({
  ...chapter, index, ids: chapter.parts.flatMap(p => p.ids)
}));

export const order = chapters.flatMap(c => c.ids);
export const number = (value: number) => String(value).padStart(2, '0');
