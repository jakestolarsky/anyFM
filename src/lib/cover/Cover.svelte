<script lang="ts">
  import { coverSize, demoCover } from './demo.js';
  import { paintCover, pixelNoise } from './dither.js';
  import type { Scene } from '#lib/scenes/scene.svelte.js';
  import type { Color } from '#lib/theme/palettes.js';

  let { trackIndex, scene, ramp, dither, color, playing, showScenes }: {
    trackIndex: number;
    scene: Scene;
    ramp: Color[];
    dither: boolean;
    color: number;
    playing: boolean;
    showScenes: () => void;
  } = $props();

  let canvas: HTMLCanvasElement;
  let fontsReady = $state(false);
  let reducedMotion = $state(false);
  let cached: { index: number; fonts: boolean; image: ImageData } | undefined;
  let displayed: ImageData | undefined;
  let previous: ImageData | undefined;
  let previousKey = '';
  let transitionStart = 0;
  let motionTime = 0;

  $effect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { reducedMotion = preference.matches; };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  });

  $effect(() => {
    let active = true;
    void document.fonts.load('900 92px "Archivo Variable"').then(() => {
      if (active) fontsReady = true;
    }).catch(() => {});
    return () => { active = false; };
  });

  $effect(() => {
    const context = canvas.getContext('2d');
    if (!context) return;

    const index = trackIndex;
    const fonts = fontsReady;
    const effects = scene.raster;
    const colors = ramp;
    const useDither = dither;
    const colorAmount = color / 100;
    const reduced = reducedMotion;
    const moving = playing && useDither && !reduced && Boolean(
      effects.wow || effects.grain || effects.fog || effects.crowd || effects.rain || effects.wave
    );
    const key = `${index}:${scene.revision}`;

    if (!cached || cached.index !== index || cached.fonts !== fonts) {
      const source = document.createElement('canvas');
      source.width = source.height = coverSize;
      const sourceContext = source.getContext('2d', { willReadFrequently: true });
      if (!sourceContext) return;
      cached = { index, fonts, image: demoCover(sourceContext, index) };
    }
    const input = cached.image;
    if (key !== previousKey) {
      previous = displayed;
      previousKey = key;
      transitionStart = performance.now();
    }
    if (reduced) previous = undefined;

    const output = context.createImageData(coverSize, coverSize);
    const blended = context.createImageData(coverSize, coverSize);
    let frame = 0;
    let lastMotion = performance.now();
    let paint = true;

    function animate(now: number) {
      if (!context) return;
      if (moving && now - lastMotion >= 160) {
        motionTime += .16;
        lastMotion = now;
        paint = true;
      }
      if (paint) {
        paintCover(output, input, effects, colors, useDither, colorAmount, motionTime);
        paint = false;
      }
      const progress = (now - transitionStart) / 500;
      if (previous && progress < 1) {
        for (let offset = 0; offset < output.data.length; offset += 4) {
          const pixel = offset / 4;
          const source = pixelNoise(pixel % coverSize, Math.floor(pixel / coverSize)) > progress ? previous.data : output.data;
          blended.data[offset] = source[offset];
          blended.data[offset + 1] = source[offset + 1];
          blended.data[offset + 2] = source[offset + 2];
          blended.data[offset + 3] = 255;
        }
        displayed = blended;
      } else {
        previous = undefined;
        displayed = output;
      }
      context.putImageData(displayed, 0, 0);
      if (previous) frame = requestAnimationFrame(animate);
    }

    animate(performance.now());
    const interval = moving ? window.setInterval(() => {
      if (!previous) animate(performance.now());
    }, 160) : undefined;
    return () => {
      cancelAnimationFrame(frame);
      if (interval !== undefined) clearInterval(interval);
    };
  });
</script>

<figure>
  <canvas bind:this={canvas} width={coverSize} height={coverSize} class={{ pixelated: dither }} aria-label="Cover art"></canvas>
  <figcaption>
    <button onclick={showScenes} aria-label="Show scenes">
      {#key scene.revision}
        <span class={{ switching: scene.revision > 0 }}>
          <b>{scene.preset.name}</b>
          {#if scene.active}<span>{scene.amountText}%</span>{/if}
        </span>
      {/key}
    </button>
  </figcaption>
</figure>

<style>
  figure { position: relative; width: min(100cqw, 100cqh); aspect-ratio: 1; border: 1px solid var(--text); overflow: hidden; }
  canvas { display: block; width: 100%; height: 100%; }
  .pixelated { image-rendering: pixelated; }
  figcaption { position: absolute; bottom: 0; left: 0; overflow: hidden; }
  button { background: var(--paper); border-top: 1px solid var(--text); border-right: 1px solid var(--text); padding: 6px 10px; }
  button:focus-visible { outline-offset: -2px; }
  button > span { display: flex; gap: 10px; align-items: baseline; }
  b { font: 700 14px/1.2 var(--display-font); }
  span span { color: var(--soft); }
  .switching { animation: slip .5s var(--spring); }
  @keyframes slip { from { transform: translateY(100%); } }
  @media (max-width: 460px) and (max-height: 600px) {
    figcaption { display: none; }
  }
</style>
