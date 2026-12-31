// 按北京时间记实际开放日。首个成功的 Pages 部署为 8857090776。
export const openedOn = '2026-12-26';

type Entry = {
  date: string;
  kind: '重要事件' | '网站更新' | '作品刊登' | '馆藏更新';
  context: string;
  title: string;
  href?: string;
  note?: string;
  opening?: boolean;
};

// 同一天的条目按书写顺序展示。作品的创作日期仍由正文自行标注。
const entries: Entry[] = [
  {
    date: '2026-12-30', kind: '作品刊登', context: '书房 · 线性代数第一讲',
    title: '《Rank–Nullity Theorem》', href: '/posts/rank-nullity/'
  },
  {
    date: '2026-12-30', kind: '网站更新', context: '书房 · 天文台',
    title: '系列讲义可以接着读了',
    note: '从书房或讲义目录就能回到上次读到的位置。书房与天文台的公式也换了配色。'
  },
  {
    date: '2026-12-28', kind: '作品刊登', context: '藏书室 · 随笔',
    title: '《世界线漂流者不会梦见无尽的八月》', href: '/posts/endless-august/'
  },
  {
    date: '2026-12-28', kind: '作品刊登', context: '天文台 · 杂学研究',
    title: '《诡辩哲学的数学原理》', href: '/posts/sophistry/'
  },
  {
    date: '2026-12-28', kind: '网站更新', context: '书房 · 天文台',
    title: '从参考文献跳回正文',
    note: '点引用编号查看出处，再点文献旁的回链，就能回到刚才读的那一段。'
  },
  {
    date: openedOn, kind: '馆藏更新', context: '客厅',
    title: '宵明画廊的第一批收藏', href: '/gallery/',
    note: '从海岸到观星塔，客厅里收录了 14 幅场景插画，还有宵明的 24 种表情。'
  },
  {
    date: openedOn, kind: '重要事件', context: '北京时间 14:09',
    title: '宵月观测所正式开放。', opening: true
  }
];

export function timelineMonths(records = entries) {
  const days = [...Map.groupBy(records, record => record.date)]
    .sort(([a], [b]) => b.localeCompare(a));
  return Map.groupBy(days, ([date]) => date.slice(0, 7));
}
