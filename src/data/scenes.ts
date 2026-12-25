export const scenes = {
  'coast.title': {
    src: '/coast.webp',
    alt: '新月映在海上，宵月宵明在通往观测塔的石阶旁回望。'
  },
  'study.empty': {
    src: '/study-empty.webp',
    alt: '弧形落地窗外是月光下的海面，书桌上的台灯照着摊开的数学草稿。'
  },
  'study.writing': {
    src: '/study-writing.webp',
    alt: '星海映在书房的落地窗外，宵明坐在灯下，握着笔从数学草稿前回头望来。'
  },
  'study.reading': {
    src: '/study-reading.webp',
    alt: '宵明站在月光照进来的落地窗边，低头读着一本书。'
  },
  'study.sleeping': {
    src: '/study-sleeping.webp',
    alt: '台灯还亮着，宵明趴在铺满草稿的书桌上睡着了。'
  }
} as const;

export const studyScenes = {
  empty: scenes['study.empty'],
  writing: scenes['study.writing'],
  reading: scenes['study.reading'],
  sleeping: scenes['study.sleeping']
};

export const domeScenes = {
  empty: { src: '/dome-empty.webp', alt: '银河横过敞开的穹顶，台灯照亮无人观测室的星图。' },
  observe: { src: '/dome-observe.webp', alt: '观测室熄了灯，宵明正俯身透过望远镜观测远星。' },
  gaze: { src: '/dome-gaze.webp', alt: '宵明双手交握在身后，站在望远镜左侧仰望银河。' },
  research: { src: '/dome-research.webp', alt: '宵明戴着细框眼镜，在台灯下单手托腮研究电脑上的曲线。' }
};
