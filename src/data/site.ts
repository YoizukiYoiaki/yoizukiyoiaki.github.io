export const literaryGenres = ['小说', '随笔', '诗歌', '日志', '残页'] as const;
export const sections = [
  { id: 'academic', name: '学术笔记', room: '书房' },
  { id: 'literature', name: '文学创作', room: '藏书室' },
  { id: 'miscellany', name: '杂学研究', room: '天文台' },
  { id: 'gallery', name: '宵明画廊', room: '客厅' }
] as const;
export const greetings = [
  '欢迎来到宵月观测所。今天想看些什么？',
  '这里是宵月观测所。至于具体的地理位置……我也不太清楚。',
  '恭喜你，START 键现在可以点击了。'
];
