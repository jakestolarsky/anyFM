import { createHash, randomBytes } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { baseAddress, readConfig, type NavidromeConfig } from './config.js';

type Method = 'ping' | 'getPlaylists' | 'getPlaylist' | 'getCoverArt' | 'search3' | 'stream';
type Options = { offset?: number; range?: string | null; signal?: AbortSignal; config?: NavidromeConfig };

export async function request(method: Method, id?: string, options: Options = {}) {
  const config = options.config ?? await readConfig();
  const address = baseAddress(config.address);
  if (!address || !config.username || !config.password) error(503, 'Check the Navidrome configuration.');
  const url = new URL(address + '/rest/' + method + '.view');
  const s = randomBytes(16).toString('hex');
  const t = createHash('md5').update(config.password + s).digest('hex');
  url.search = new URLSearchParams({ u: config.username, s, t, v: '1.16.1', c: 'anyFM', f: 'json' }).toString();
  if (id) url.searchParams.set('id', id);
  if (method === 'search3') {
    url.searchParams.set('query', '');
    url.searchParams.set('artistCount', '0');
    url.searchParams.set('albumCount', '0');
    url.searchParams.set('songCount', '500');
    url.searchParams.set('songOffset', String(options.offset ?? 0));
  }
  if (method === 'getCoverArt') url.searchParams.set('size', '256');

  const headers = new Headers();
  if (method === 'stream') {
    url.searchParams.set('format', 'raw');
    headers.set('Accept-Encoding', 'identity');
    if (options.range) headers.set('Range', options.range);
  }
  // Limit time to the first response without cutting off a playing track.
  const timeout = new AbortController();
  const timer = method === 'stream' ? setTimeout(() => timeout.abort(), 12000) : undefined;
  const signal = method === 'stream'
    ? options.signal ? AbortSignal.any([timeout.signal, options.signal]) : timeout.signal
    : AbortSignal.timeout(12000);
  const response = await fetch(url, { redirect: 'error', headers, signal })
    .catch(() => error(502, 'Cannot reach Navidrome.'))
    .finally(() => clearTimeout(timer));
  if (method === 'stream') {
    if (response.status === 416) return response;
    const type = response.headers.get('content-type') ?? '';
    if (!/^(audio\/|application\/(ogg|octet-stream)|video\/mp4)/i.test(type)) {
      await response.body?.cancel();
      error(502, 'Track unavailable.');
    }
  }
  if (!response.ok) error(502, 'Navidrome request failed.');
  return response;
}

export async function metadata(method: Exclude<Method, 'getCoverArt' | 'stream'>, id?: string, options?: Options) {
  const response = await request(method, id, options);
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
