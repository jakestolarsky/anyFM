import { stations, tracks as samples } from './demo.js';
import { createLibrary, type Track } from './library.svelte.js';

export function createPlayer(rate: () => number) {
  const library = createLibrary();
  let stationIndex = $state<number | null>(null);
  const station = $derived(stationIndex === null ? null : stations[stationIndex]);
  const source = $derived(station ? station.name + ' ' + station.frequency : library.playlists[library.selected]?.name ?? 'Navidrome');
  let trackIndex = $state(0);
  let position = $state(0);
  let volume = $state(80);
  let playing = $state(false);
  const tracks = $derived<Track[]>(station ? samples : library.tracks);
  const track = $derived(tracks[trackIndex] ?? { title: library.status, artist: '', duration: 0 });

  function select(index: number) {
    trackIndex = index;
    position = 0;
  }

  function advance(direction: -1 | 1) {
    if (!tracks.length) return;
    select((trackIndex + direction + tracks.length) % tracks.length);
  }

  $effect(() => {
    if (!playing) return;

    let frame: number;
    let previous = performance.now();

    function tick(now: number) {
      position += Math.min((now - previous) / 1000, 0.1) * rate();
      previous = now;
      if (position >= track.duration) advance(1);
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });

  return {
    get track() { return track; },
    get trackIndex() { return trackIndex; },
    get position() { return position; },
    get volume() { return volume; },
    get playing() { return playing; },
    library,
    get tracks() { return tracks; },
    get station() { return station; },
    get stationIndex() { return stationIndex; },
    get source() { return source; },
    selectPlaylist(index?: number) {
      playing = false;
      stationIndex = null;
      select(0);
      void library.load(index);
    },
    tune(index: number) {
      stationIndex = index;
      select((index * 3 + 2) % tracks.length);
      position = Math.round(track.duration * (.25 + .12 * index));
      playing = true;
    },
    playTrack(index: number) {
      stationIndex = null;
      select(index);
      playing = true;
    },
    toggle() {
      if (tracks.length) playing = !playing;
    },
    step(direction: -1 | 1) {
      advance(direction);
    },
    seek(seconds: number) {
      position = Math.min(Math.max(seconds, 0), track.duration);
    },
    setVolume(value: number) {
      volume = value;
    }
  };
}

export type Player = ReturnType<typeof createPlayer>;
