import { createHash, randomBytes } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { NAVIDROME_URL, NAVIDROME_USER, NAVIDROME_PASSWORD } from '$app/env/private';

export const configured = Boolean(NAVIDROME_URL || NAVIDROME_USER || NAVIDROME_PASSWORD);

export async function request(method: 'getPlaylists' | 'getPlaylist' | 'getCoverArt' | 'search3', id?: string, offset = 0) {
  if (!NAVIDROME_URL || !NAVIDROME_USER || !NAVIDROME_PASSWORD || !URL.canParse(NAVIDROME_URL)) {
    error(503, 'Check the Navidrome configuration.');
  }
  const url = new URL(NAVIDROME_URL);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    error(503, 'Check the Navidrome address.');
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/rest/' + method + '.view';
  const s = randomBytes(16).toString('hex');
  const t = createHash('md5').update(NAVIDROME_PASSWORD + s).digest('hex');
  url.search = new URLSearchParams({ u: NAVIDROME_USER, s, t, v: '1.16.1', c: 'anyFM', f: 'json' }).toString();
  if (id) url.searchParams.set('id', id);
  if (method === 'search3') {
    url.searchParams.set('query', '');
    url.searchParams.set('artistCount', '0');
    url.searchParams.set('albumCount', '0');
    url.searchParams.set('songCount', '500');
    url.searchParams.set('songOffset', String(offset));
  }
  if (method === 'getCoverArt') url.searchParams.set('size', '256');

  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) })
    .catch(() => error(502, 'Cannot reach Navidrome.'));
  if (!response.ok) error(502, 'Navidrome request failed.');
  return response;
}

export async function metadata(method: 'getPlaylists' | 'getPlaylist' | 'search3', id?: string, offset = 0) {
  const response = await request(method, id, offset);
  const body = await response.json().catch(() => null);
  const data = body?.['subsonic-response'];
  if (data?.status !== 'ok') {
    if (data?.error?.code === 40) error(502, 'Check the Navidrome login.');
    if (data?.error?.code === 70) error(404, 'Playlist unavailable.');
    error(502, 'Invalid Navidrome response.');
  }
  return data;
}

export function tracks(entries: unknown) {
  if (!Array.isArray(entries)) error(502, 'Invalid track list.');
  return entries.map((song) => {
    if (!song?.id || typeof song.title !== 'string') error(502, 'Invalid track.');
    return {
      id: String(song.id), title: song.title, artist: String(song.artist || 'Unknown artist'),
      duration: Math.max(0, Number(song.duration) || 0),
      coverArt: song.coverArt ? String(song.coverArt) : undefined
    };
  });
}
