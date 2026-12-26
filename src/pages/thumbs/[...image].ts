import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { album, faces } from '../../data/gallery';

// 仅生成已收录图片的预览。相册灯箱与场景继续使用 public 下的原图。
export function getStaticPaths() {
  const widths = new Map(album.map(item => [item.src, 512]));
  for (const face of faces) widths.set(face.src, 240);
  widths.set('/library/summer.webp', 768);
  return [...widths].map(([src, width]) => ({
    params: { image: src.slice(1) },
    props: { src, width }
  }));
}

export const GET: APIRoute = async ({props}) => {
  const data = await sharp('public' + props.src)
    .resize({width: props.width, withoutEnlargement: true})
    .webp({quality: 84}).toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/webp' } });
};
