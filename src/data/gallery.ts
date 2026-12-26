import { scenes, studyScenes, domeScenes } from './scenes';
import expressions from './expressions.json';

export const faces = expressions.map((name, i) => ({
  name, alt: '宵明 · ' + name, src: '/expressions/' + String(i + 1).padStart(2, '0') + '.webp'
}));

export const loungeScenes = {
  empty: { name: '静谧客厅', src: '/lounge-v6.webp', alt: '茶几上摊着相册。拱窗外，石桥斜跨海面，通往岩礁上的观星塔。' },
  album: { name: '翻阅相册', src: '/lounge-album.webp', alt: '宵明坐在沙发上，低头翻看膝上的海岸相册。' },
  nap: { name: '夏夜小憩', src: '/lounge-nap.webp', alt: '宵明膝上盖着薄毯，抱着月亮靠枕在沙发上睡着了。' },
  welcome: { name: '欢迎回来', src: '/lounge-welcome.webp', alt: '宵明坐在落地灯旁的沙发上，双手交叠在膝头，抬眼向你浅浅一笑。' }
};
export const album = [
  { name: '海岸初遇', ...scenes['coast.title'] },
  { name: '月窗书房', ...studyScenes.empty },
  { name: '灯下回眸', ...studyScenes.writing },
  { name: '窗边读书', ...studyScenes.reading },
  { name: '伏案入梦', ...studyScenes.sleeping },
  { name: '地下藏书室', src: '/library/room.webp', alt: '藏书室的书架、壁炉和画框。' },
  { name: '星海穹顶', ...domeScenes.empty },
  { name: '远星观测', ...domeScenes.observe },
  { name: '仰望星海', ...domeScenes.gaze },
  { name: '深夜研究', ...domeScenes.research },
  ...Object.values(loungeScenes)
];
