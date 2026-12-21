import { request } from '#lib/server/navidrome.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request: client }) => {
  const response = await request('stream', params.id, {
    range: client.headers.get('range'), signal: client.signal
  });
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  for (const name of ['Content-Range', 'Accept-Ranges', 'Content-Length', 'Content-Type']) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (response.status === 416) {
    await response.body?.cancel();
    headers.delete('Content-Length');
    return new Response(null, { status: 416, headers });
  }
  return new Response(response.body, { status: response.status, headers });
};
