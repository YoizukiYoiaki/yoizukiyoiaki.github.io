import type { APIRoute } from 'astro';
import { formats, lockup } from '../../data/brand';

export function getStaticPaths() {
  return formats.map(style => ({ params: { style }, props: { style } }));
}
export const GET: APIRoute = ({ props }) => new Response(lockup(props.style), {
  headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' }
});
