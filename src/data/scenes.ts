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
