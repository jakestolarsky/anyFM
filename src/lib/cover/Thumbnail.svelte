<script lang="ts">
  import { paintRaster, type Raster } from './dither.js';
  import type { Color } from '#lib/theme/palettes.js';

  let { raster, ramp }: { raster: Raster; ramp: Color[] } = $props();
  const size = 26;
  let canvas: HTMLCanvasElement;
  const sample = (x: number, y: number) => Math.hypot(x - 15, y - 10) < 6.5 ? .95 : .12 + .5 * y / size;

  $effect(() => {
    const context = canvas.getContext('2d');
    if (!context) return;
    const image = context.createImageData(size, size);
    paintRaster(image, sample, raster, ramp, size * 2.2, 0);
    context.putImageData(image, 0, 0);
  });
</script>

<canvas bind:this={canvas} width={size} height={size} aria-hidden="true"></canvas>

<style>
  canvas { display: block; width: var(--thumbnail-size, 30px); height: var(--thumbnail-size, 30px); border: 1px solid var(--thumbnail-border, var(--ink)); image-rendering: pixelated; flex: none; }
</style>
