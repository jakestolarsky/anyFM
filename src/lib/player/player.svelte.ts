import { createEngine } from '#lib/audio/engine.js';
import type { Scene } from '#lib/scenes/scene.svelte.js';
import { stations, tracks as samples } from './demo.js';
import { bindMediaKeys } from './media-session.js';
import { createLibrary, type Track } from './library.svelte.js';

export function createPlayer(scene: Scene) {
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

  let audio: HTMLAudioElement;
  let engine = $state.raw<ReturnType<typeof createEngine>>();

  $effect(() => {
    engine?.update(scene.params, scene.revision);
  });

  $effect(() => {
    engine?.volume(playing && track.id ? volume / 100 : 0);
  });

  $effect(() => {
    engine?.ambience(scene.params, scene.revision, playing && Boolean(track.id));
  });

  let loadedId: string | undefined;
  let measured = $state(0);
  let failure = $state('');
  let pitchUnavailable = $state(false);
  const duration = $derived(measured || track.duration);

  function reset() {
    playing = false;
    position = measured = 0;
    failure = '';
    if (loadedId) {
      loadedId = undefined;
      navigator.mediaSession?.setPositionState?.();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
  }

  function prepare() {
    if (!track.id || (loadedId === track.id && !audio.error)) return;
    loadedId = track.id;
    audio.src = '/api/stream/' + encodeURIComponent(track.id);
  }

  function play() {
    if (!tracks.length) return;
    failure = '';
    playing = true;
    if (!track.id) return;
    prepare();
    try {
      engine ??= createEngine(audio, (failed) => { pitchUnavailable = failed; });
    } catch {
      playing = false;
      failure = 'Cannot start audio. Try again.';
      return;
    }
    void engine.resume().catch(() => {
      pause();
      failure = 'Cannot start audio. Try again.';
    });
    const id = loadedId;
    void audio.play().catch((reason) => {
      if (id !== loadedId || reason.name === 'AbortError') return;
      playing = false;
      failure = 'Cannot play this track. Try again.';
    });
  }

  function pause() {
    playing = false;
    if (loadedId) audio.pause();
  }

  function seek(seconds: number) {
    if (!tracks.length || !Number.isFinite(seconds)) return;
    position = Math.min(Math.max(seconds, 0), duration);
    if (track.id) {
      prepare();
      audio.currentTime = position;
    }
  }

  function select(index: number, start: boolean) {
    reset();
    trackIndex = index;
    if (start) play();
  }

  function advance(direction: -1 | 1, start = playing) {
    if (tracks.length) select((trackIndex + direction + tracks.length) % tracks.length, start);
  }

  $effect(() => {
    audio = new Audio();
    audio.onplay = () => { if (loadedId && !audio.paused) playing = true; };
    audio.onpause = () => { if (loadedId && audio.paused) playing = false; };
    audio.onended = () => { if (loadedId && audio.ended) advance(1, true); };
    audio.ondurationchange = () => {
      if (loadedId && Number.isFinite(audio.duration)) measured = audio.duration;
    };
    audio.ontimeupdate = () => { if (loadedId) position = audio.currentTime; };
    audio.onseeked = () => {
      if (loadedId && Number.isFinite(audio.duration) && audio.duration > 0) {
        navigator.mediaSession?.setPositionState?.({
          duration: audio.duration, position: Math.min(audio.currentTime, audio.duration),
          playbackRate: audio.playbackRate
        });
      }
    };
    audio.onerror = () => {
      if (loadedId && audio.error) {
        playing = false;
        failure = 'Cannot play this track. Try again.';
      }
    };
    const cleanup = bindMediaKeys({
      play, pause, stop: () => { pause(); seek(0); },
      nexttrack: () => advance(1), previoustrack: () => advance(-1),
      seekto: ({ seekTime }) => seek(seekTime ?? position),
      seekforward: ({ seekOffset }) => seek(position + (seekOffset ?? 10)),
      seekbackward: ({ seekOffset }) => seek(position - (seekOffset ?? 10))
    });
    return () => { reset(); cleanup?.(); engine?.close(); };
  });

  $effect(() => {
    const session = navigator.mediaSession;
    if (!session) return;
    session.metadata = track.id ? new MediaMetadata({
      title: track.title, artist: track.artist,
      artwork: track.coverArt ? [{ src: '/api/cover/' + encodeURIComponent(track.coverArt) }] : []
    }) : null;
  });

  $effect(() => {
    const session = navigator.mediaSession;
    if (!session) return;
    session.playbackState = !track.id ? 'none' : playing ? 'playing' : 'paused';
  });

  $effect(() => {
    if (!playing) return;
    const real = Boolean(track.id);
    let frame: number;
    let previous = performance.now();
    function tick(now: number) {
      if (real) position = audio.currentTime;
      else {
        position += Math.min((now - previous) / 1000, 0.1) * scene.rate;
        previous = now;
        if (position >= duration) advance(1);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });

  return {
    get track() { return track; },
    get duration() { return duration; },
    get failure() { return failure || (pitchUnavailable && track.id ? 'Pitch correction unavailable. Use HTTPS or localhost.' : ''); },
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
      stationIndex = null;
      select(0, false);
      void library.load(index);
    },
    tune(index: number) {
      stationIndex = index;
      select((index * 3 + 2) % tracks.length, false);
      position = Math.round(track.duration * (.25 + .12 * index));
      playing = true;
    },
    playTrack(index: number) {
      stationIndex = null;
      select(index, true);
    },
    toggle() {
      if (playing) pause();
      else play();
    },
    step(direction: -1 | 1) {
      advance(direction);
    },
    seek,
    setVolume(value: number) {
      volume = value;
    }
  };
}

export type Player = ReturnType<typeof createPlayer>;
