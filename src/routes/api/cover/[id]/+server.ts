import { error } from '@sveltejs/kit';
import { request } from '#lib/server/navidrome.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const response = await request('getCoverArt', params.id);
  const type = response.headers.get('content-type')?.split(';')[0];
  if (!type || !/^image\/(jpeg|png|webp|gif|avif)$/i.test(type)) error(404, 'Cover unavailable.');
  return new Response(response.body, { headers: {
    'Content-Type': type, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff'
  } });
};
