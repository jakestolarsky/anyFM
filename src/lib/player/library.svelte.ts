import { playlists as examples, tracks as samples } from './demo.js';

type Playlist = { id: string; name: string; count: number };
export type Track = { id?: string; title: string; artist: string; duration: number; coverArt?: string };

async function read(path: string, signal: AbortSignal) {
  const response = await fetch('/api/playlists' + path, { signal });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Navidrome unavailable.');
  return result;
}

export function createLibrary() {
  let playlists = $state.raw<Playlist[]>([]);
  let tracks = $state.raw<Track[]>([]);
  let songs: Track[] = [];
  let selected = $state(0);
  let demo = $state(false);
  let loading = $state(true);
  let error = $state('');
  let offline = false;
  let active: AbortController | undefined;

  async function load(index?: number) {
    active?.abort();
    active = new AbortController();
    const { signal } = active;
    selected = index ?? 0;
    loading = true;
    error = '';
    offline = false;
    tracks = [];
    try {
      if (index === undefined) {
        playlists = [];
        const data = await read('', signal);
        if (signal.aborted) return;
        demo = Boolean(data.demo);
        songs = data.songs ?? [];
        playlists = demo ? examples.map((item, i) => ({ ...item, id: String(i) })) : data.playlists;
        if (songs.length) playlists = [{ id: '', name: 'All tracks', count: songs.length }, ...playlists];
      }
      const playlist = playlists[selected];
      if (!playlist) return;
      const entries = demo ? samples : !playlist.id ? songs : await read('/' + encodeURIComponent(playlist.id), signal);
      if (signal.aborted) return;
      tracks = entries;
    } catch (reason) {
      if (!signal.aborted) {
        offline = !navigator.onLine;
        if (offline) error = 'Offline. Reconnect to play.';
        else if (reason instanceof Error && !(reason instanceof TypeError)) error = reason.message;
        else error = 'Navidrome unavailable.';
      }
    } finally {
      if (!signal.aborted) loading = false;
    }
  }

  $effect(() => {
    void load();
    const reconnect = () => { if (offline) void load(); };
    window.addEventListener('online', reconnect);
    return () => {
      active?.abort();
      window.removeEventListener('online', reconnect);
    };
  });

  return {
    get playlists() { return playlists; },
    get tracks() { return tracks; },
    get selected() { return selected; },
    get loading() { return loading; },
    get error() { return error; },
    get status() {
      if (loading) return 'Loading…';
      return error || (playlists.length ? 'Empty playlist.' : 'No playlists in Navidrome.');
    },
    get demo() { return demo; },
    load
  };
}
