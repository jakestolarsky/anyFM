<script lang="ts">
  import type { Scene } from '#lib/scenes/scene.svelte.js';
  import type { Color } from '#lib/theme/palettes.js';
  import type { Shell } from './shell.svelte.js';
  import Thumbnail from '#lib/cover/Thumbnail.svelte';
  import Slider from '#lib/ui/Slider.svelte';
  import Cover from '#lib/cover/Cover.svelte';
  import { formatTime } from '#lib/player/demo.js';
  import type { Player } from '#lib/player/player.svelte.js';
  import Icon from '#lib/ui/Icon.svelte';

  let { player, shell, scene, ramp, showScenes }: { player: Player; shell: Shell; scene: Scene; ramp: Color[]; showScenes: () => void } = $props();

  const demo = Array.from({ length: 120 }, (_, index) =>
    8 + Math.abs(Math.sin(index * .37) * Math.sin(index * .11 + 1) * .9 + Math.sin(index * 1.7) * .18) * 42
  );
  const flat = Array<number>(120).fill(2);
  let waveform = $state.raw<number[]>(flat);
  const bars = $derived(player.track.id ? waveform : player.tracks.length ? demo : flat);
  $effect(() => {
    const id = player.track.id;
    waveform = flat;
    if (!id) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/peaks/' + encodeURIComponent(id), { signal });
        if (!response.ok) return;
        const peaks: number[] = await response.json();
        if (signal.aborted || !peaks.length) return;
        const scale = 48 / Math.max(0.01, ...peaks);
        waveform = flat.map((_, i) => {
          const start = Math.floor(i * peaks.length / flat.length);
          const end = Math.floor((i + 1) * peaks.length / flat.length);
          return 2 + scale * Math.max(...peaks.slice(start, end));
        });
      } catch {
        // Seeking remains available if waveform generation fails.
      }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  });
  const progress = $derived(player.position / (player.duration || 1));
  const trackNumber = $derived(String(player.tracks.length ? player.trackIndex + 1 : 0).padStart(2, '0'));
</script>

{#snippet drawBars()}
  <svg viewBox="0 0 600 54" preserveAspectRatio="none" aria-hidden="true">
    {#each bars as height, index}
      <rect x={index * 5} y={(54 - height) / 2} width="3" {height} />
    {/each}
  </svg>
{/snippet}

<section class="deck" aria-label="Player" inert={shell.settingsOpen}>
  <div class="art"><Cover trackIndex={player.trackIndex} coverArt={player.track.coverArt} artist={player.track.artist} {scene} {ramp} dither={shell.dither} color={shell.coverColor} playing={player.playing} {showScenes} /></div>
  <div class="now">
    <div><h1>{player.track.title}</h1><p aria-live="polite">{player.failure || player.track.artist}</p></div>
    <span>{trackNumber} / {String(player.tracks.length).padStart(2, '0')}</span>
  </div>
  <div class="wave" style:--progress={progress}>
    <div class="bars">{@render drawBars()}</div>
    <div class="bars played">{@render drawBars()}</div>
    <i class="cursor" aria-hidden="true"></i>
    <input type="range" disabled={!player.duration} min="0" max={player.duration} step="any"
      value={player.position} aria-label="Track position" aria-valuetext={formatTime(player.position)}
      oninput={(event) => player.seek(event.currentTarget.valueAsNumber)} />
  </div>
  <div class="times">
    <time datetime={`PT${Math.floor(player.position)}S`}>{formatTime(player.position)}</time>
    <time datetime={`PT${player.duration}S`}>{formatTime(player.duration)}</time>
  </div>
  <div class="transport">
    <button disabled={!player.tracks.length} onclick={() => player.step(-1)} aria-label="Previous track"><Icon name="previous" /></button>
    <button disabled={!player.tracks.length} class="play" onclick={player.toggle} aria-label={player.playing ? 'Pause' : 'Play'}>
      {#key player.playing}<span><Icon name={player.playing ? 'pause' : 'play'} /></span>{/key}
    </button>
    <button disabled={!player.tracks.length} onclick={() => player.step(1)} aria-label="Next track"><Icon name="next" /></button>
    <label class="volume">volume
      <Slider label="Volume" value={player.volume} change={player.setVolume} />
      <span>{String(player.volume).padStart(2, '0')}</span>
    </label>
  </div>
  <div class="mini-preset">
    <button onclick={() => scene.step(-1)} aria-label="Previous scene"><Icon name="left" /></button>
    <div><Thumbnail raster={scene.thumbnail} {ramp} /><b>{scene.preset.name}</b></div>
    <button onclick={() => scene.step(1)} aria-label="Next scene"><Icon name="right" /></button>
  </div>
  <div class={['mini-amount', { inactive: !scene.active }]}>
    <span>scene amount</span>
    <Slider label="Scene amount" value={Math.round(scene.params.mix * 100)} change={(value) => scene.adjust('mix', value / 100)} />
    <b>{scene.amountText}</b>
  </div>
</section>

<style>
  .deck { grid-area: deck; display: flex; flex-direction: column; padding: 16px 22px 18px; gap: 12px; }
  .art { flex: 1; min-height: 0; container-type: size; display: grid; place-items: center; }
  .now { display: flex; align-items: flex-end; gap: 12px; }
  .now div { flex: 1; min-width: 0; }
  h1 { font: 700 24px/1.1 var(--display-font); letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .now p, .now > span, .times, .volume { color: var(--soft); }
  .now p { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 3px; }
  .wave { position: relative; height: 52px; overflow: clip; overflow-clip-margin: 8px; }
  .bars { position: absolute; inset: 0; color: var(--rule); }
  .bars svg { height: 100%; width: 100%; }
  .played { color: var(--ink); clip-path: inset(0 calc((1 - var(--progress)) * 100%) 0 0); }
  .cursor { position: absolute; top: -4px; bottom: -4px; left: -1px; width: 100%; transform: translateX(calc(var(--progress) * 100%)); pointer-events: none; }
  .cursor::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 2px; background: var(--hot); }
  .cursor::after { content: ''; position: absolute; top: 0; left: -3px; width: 8px; height: 8px; background: var(--hot); }
  .wave input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; margin: 0; }
  .wave:has(input:focus-visible) { outline: 2px solid var(--hot); outline-offset: 2px; }
  .times { display: flex; justify-content: space-between; margin-top: -6px; }
  .transport { display: flex; gap: 8px; align-items: center; }
  .transport button { width: 46px; height: 46px; display: grid; place-items: center; border: 1px solid var(--ink); color: var(--ink); font-size: 18px; transition: transform .15s var(--spring), background .12s; }
  .transport button:hover { background: color-mix(in srgb, var(--ink) 10%, transparent); }
  .transport button:active { transform: scale(.88); }
  .transport .play { width: 78px; background: var(--ink); color: var(--onink); font-size: 22px; }
  .transport .play:hover { background: var(--ink); filter: brightness(1.12); }
  .play:focus span { animation: pop .3s var(--spring); }
  @keyframes pop { from { transform: scale(.4); } }
  .volume { margin-left: auto; display: flex; align-items: center; gap: 10px; }
  .mini-preset, .mini-amount { display: none; }

  @media (max-width: 900px) {
    .deck { padding: 14px 16px; }
    .volume { display: none; }
    .transport { justify-content: center; }
    .transport button { width: 54px; height: 54px; }
    .transport .play { width: 104px; }
  }
  @media (max-width: 460px) and (max-height: 600px) {
    .deck {
      display: grid;
      padding: 10px;
      gap: 9px 12px;
      grid-template: 'art now' 120px 'wave wave' 30px 'transport transport' 40px 'preset preset' 38px 'amount amount' 26px / 120px minmax(0, 1fr);
      align-content: space-between;
    }
    .art { grid-area: art; }
    .now { grid-area: now; align-self: center; }
    .wave { grid-area: wave; height: 30px; }
    .transport { grid-area: transport; }
    h1 { font-size: 18px; white-space: normal; display: -webkit-box; line-clamp: 3; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
    .transport button { height: 40px; }
    .times, .now > span { display: none; }
    .mini-preset { grid-area: preset; display: flex; border: 1px solid var(--ink); --thumbnail-size: 24px; }
    .mini-preset button { width: 34px; display: grid; place-items: center; color: var(--ink); transition: transform .15s var(--spring); }
    .mini-preset button:active { transform: scale(.75); }
    .mini-preset div { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 0 8px; border-inline: 1px solid var(--rule); }
    .mini-preset b { font: 700 13px var(--display-font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-amount { grid-area: amount; display: flex; align-items: center; gap: 10px; color: var(--soft); --slider-fill: var(--hot); --slider-flex: 1; --slider-width: auto; }
    .mini-amount b { color: var(--ink); font: 700 15px var(--display-font); min-width: 2ch; }
    .mini-amount.inactive { opacity: .3; }
  }
</style>
