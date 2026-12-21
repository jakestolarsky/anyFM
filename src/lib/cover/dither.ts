import type { effective } from '#lib/scenes/effective.js';
import { luminance, mix, type Color } from '#lib/theme/palettes.js';

export type Raster = ReturnType<typeof effective>;

const bayer = [
   0, 32,  8, 40,  2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44,  4, 36, 14, 46,  6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
   3, 35, 11, 43,  1, 33,  9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47,  7, 39, 13, 45,  5, 37,
  63, 31, 55, 23, 61, 29, 53, 21
];
const brightness = [.1, .38, .68, .97];
const clamp = (number: number, max: number) => Math.min(max, Math.max(0, number));
const thresholdAt = (x: number, y: number) => (bayer[(y & 7) * 8 + (x & 7)] + .5) / 64;
const smooth = (fraction: number) => fraction * fraction * (3 - 2 * fraction);

export function pixelNoise(x: number, y: number) {
  const number = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return number - Math.floor(number);
}

function valueNoise(x: number, y: number) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const across = smooth(x - left);
  const down = smooth(y - top);
  return mix(
    mix(pixelNoise(left, top), pixelNoise(left + 1, top), across),
    mix(pixelNoise(left, top + 1), pixelNoise(left + 1, top + 1), across), down
  );
}

function layeredNoise(x: number, y: number) {
  let total = 0;
  let amplitude = .5;
  for (let layer = 0; layer < 4; layer++) {
    total += amplitude * valueNoise(x, y);
    x *= 2.03;
    y *= 2.03;
    amplitude *= .5;
  }
  return total;
}

type Sample = (x: number, y: number) => number;

function shade(effects: Raster, sample: Sample, x: number, y: number, size: number, time: number) {
  const scale = size / 128;
  const center = size / 2;
  let u = x;
  let v = y;
  let threshold = thresholdAt(x, y);

  if (effects.wow) {
    const angle = effects.wow * .06 * Math.sin(time * 2.2 + Math.PI / 4);
    const dx = x - center + .5;
    const dy = y - center + .5;
    u = center + dx * Math.cos(angle) - dy * Math.sin(angle);
    v = center + dx * Math.sin(angle) + dy * Math.cos(angle);
  }
  if (effects.pitch) v = center + (v - center) / (1 + effects.pitch * .45);
  if (effects.speed) u = center + (u - center) / (1 - effects.speed * .45);
  if (effects.wave) u += Math.sin(y * .2 / scale + time * 1.5) * 3.2 * scale * effects.wave;

  const block = effects.fType === 'lp' ? Math.max(1, Math.round((1 + effects.f * 4) * scale)) : 1;
  const blockCenter = (position: number) => Math.floor(position / block) * block + Math.floor(block / 2);
  const get: Sample = block > 1 ? (px, py) => sample(blockCenter(px), blockCenter(py)) : sample;
  let light = get(u, v);
  const sourceX = block > 1 ? blockCenter(u) : u;
  const sourceY = block > 1 ? blockCenter(v) : v;

  if (block > 1) {
    threshold = thresholdAt(Math.floor(u / block), Math.floor(v / block));
    light = mix(light, .55, .2 * effects.f);
  }
  if (effects.f && effects.fType === 'hp') {
    const radius = Math.max(1, Math.round(3 * scale));
    const average = (get(u - radius, v) + get(u + radius, v) + get(u, v - radius) + get(u, v + radius)) / 4;
    light = mix(light, .78 - Math.abs(light - average) * (4 + 6 * effects.f), Math.min(1, effects.f * 1.4));
  }
  if (effects.delayMix) {
    const distance = Math.max(2, Math.round((5 + effects.dl * 26) * scale));
    const first = .28 * effects.delayMix + .67 * effects.fb;
    const second = first * effects.fb * .76;
    const third = second * effects.fb * .71;
    light = (light + first * get(u - distance, v) + second * get(u - 2 * distance, v) + third * get(u - 3 * distance, v))
      / (1 + first + second + third);
  }
  if (effects.reverbMix) {
    const strength = Math.min(1, 2 * effects.reverbMix);
    const radius = Math.max(1, Math.round(effects.rev * 5 * scale));
    const blur = (get(u - radius, v) + get(u + radius, v) + get(u, v - radius) + get(u, v + radius)
      + get(u - 2 * radius, v + radius) + get(u + 2 * radius, v - radius)) / 6;
    light = mix(light, blur, .75 * Math.min(1, .35 + effects.rev) * strength);

    if (effects.rType === 'outdoor') light = mix(light, .5, .3 * effects.rev);
    if (effects.rType === 'space') {
      const wide = radius * 3;
      light = mix(light, (get(u - wide, v) + get(u + wide, v) + get(u, v - wide) + get(u, v + wide)) / 4, .6 * strength)
        * (1 - .45 * effects.rev);
      if (pixelNoise(x * 3.1, y * 1.7) > 1 - .012 * (.4 * effects.reverbMix + effects.rev)) {
        light = mix(light, 1.3, strength);
      }
    }
    if (effects.rType === 'tiles') {
      const tile = Math.max(3, Math.round(16 * scale));
      if (x % tile === 0 || y % tile === 0) light -= Math.min(.45, .22 + effects.rev) * strength;
    }
  }
  if (effects.grain) {
    const speck = pixelNoise(x + Math.floor(time * 6) * 13, y + 7);
    if (speck < .012 * effects.grain) light = speck < .006 * effects.grain ? 1.3 : -.3;
  }
  if (effects.groove) {
    const radius = Math.hypot(x - center + .5, y - center + .5);
    light += .16 * effects.groove * Math.sin(radius * 1.5 / scale);
    threshold = mix(threshold, (radius * .33 / scale) % 1, .6 * effects.groove);
  }
  if (effects.fog) {
    light = mix(light, .22 + .62 * layeredNoise(x * .045 / scale + time * .12, y * .07 / scale), .5 * effects.fog);
    threshold = mix(threshold, pixelNoise(x, y), .8 * effects.fog);
  }
  if (effects.crowd) threshold = mix(threshold, valueNoise(x * .17 / scale + Math.sin(time * 1.3) * 2, y * .17 / scale + time * .8), .75 * effects.crowd);
  if (effects.rain) {
    const streak = pixelNoise(x, Math.floor((y / scale + time * 46) / 9));
    threshold = mix(threshold, streak, .7 * effects.rain);
    if (streak > .975 - .06 * effects.rain) light += .3 * effects.rain;
  }

  return { tone: clamp(Math.floor(light * 3 + threshold), 3), sourceX, sourceY };
}

export function paintRaster(
  output: ImageData, sample: Sample, effects: Raster, ramp: Color[], size: number, time: number
) {
  const { data, width } = output;
  for (let offset = 0; offset < data.length; offset += 4) {
    const pixel = offset / 4;
    const { tone } = shade(effects, sample, pixel % width, Math.floor(pixel / width), size, time);
    data.set(ramp[tone], offset);
    data[offset + 3] = 255;
  }
}

export function coverSource(image: ImageData) {
  const { data } = image;
  const light = new Float32Array(data.length / 4);
  for (let i = 0; i < light.length; i++) {
    light[i] = luminance(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  }
  return { data, light };
}

export function paintCover(
  output: ImageData, input: ReturnType<typeof coverSource>, effects: Raster | undefined, ramp: Color[], color: number, time: number
) {
  const { data, width } = output;
  const { data: original, light } = input;
  const pixelAt = (x: number, y: number) => Math.floor(clamp(y, width - 1)) * width + Math.floor(clamp(x, width - 1));
  const sample: Sample = (x, y) => light[pixelAt(x, y)] / 255;

  for (let offset = 0; offset < data.length; offset += 4) {
    const pixel = offset / 4;
    if (effects) {
      const { tone, sourceX, sourceY } = shade(effects, sample, pixel % width, Math.floor(pixel / width), width, time);
      const source = pixelAt(sourceX, sourceY);
      if (color) {
        const gain = brightness[tone] * 255 / Math.max(18, light[source]);
        for (let channel = 0; channel < 3; channel++) {
          data[offset + channel] = mix(ramp[tone][channel], Math.min(255, original[source * 4 + channel] * gain), color);
        }
      } else {
        data.set(ramp[tone], offset);
      }
    } else {
      const level = light[pixel] / 255 * 3;
      const tone = Math.min(2, Math.floor(level));
      for (let channel = 0; channel < 3; channel++) {
        const smoothColor = mix(ramp[tone][channel], ramp[tone + 1][channel], level - tone);
        data[offset + channel] = mix(smoothColor, original[offset + channel], color);
      }
    }
    data[offset + 3] = 255;
  }
}
