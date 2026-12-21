import { json, error } from '@sveltejs/kit';
import { metadata, tracks } from '#lib/server/navidrome.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const { playlist } = await metadata('getPlaylist', params.id);
  const entries = playlist?.entry ?? [];
  if (!playlist) error(502, 'Invalid playlist.');
  return json(tracks(entries));
};
