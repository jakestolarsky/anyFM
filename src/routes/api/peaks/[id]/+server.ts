import { error, json } from '@sveltejs/kit';
import { peaks } from '#lib/server/peaks.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const values = await peaks(params.id).catch(() => error(502, 'Waveform unavailable.'));
  return json(values, { headers: { 'Cache-Control': 'private, max-age=86400' } });
};
