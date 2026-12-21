import { playlists, stations, tracks } from './demo.js';

export function createPlayer(rate: () => number) {
  let playlist = $state(0);
  let stationIndex = $state<number | null>(null);
  const station = $derived(stationIndex === null ? null : stations[stationIndex]);
  const source = $derived(station ? station.name + ' ' + station.frequency : playlists[playlist].name);
  let trackIndex = $state(0);
  let position = $state(47);
  let volume = $state(80);
  let playing = $state(false);
  const track = $derived(tracks[trackIndex]);

  function select(index: number) {
    trackIndex = index;
    position = 0;
  }

  function advance(direction: -1 | 1) {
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
    get playlist() { return playlist; },
    get station() { return station; },
    get stationIndex() { return stationIndex; },
    get source() { return source; },
    selectPlaylist(index: number) {
      playlist = index;
      stationIndex = null;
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
      playing = !playing;
    },
    step(direction: -1 | 1) {
      stationIndex = null;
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
