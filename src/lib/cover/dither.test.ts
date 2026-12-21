import { coverSource, paintCover } from './dither.js';
import { effective } from '#lib/scenes/effective.js';
import { defaults, ambient } from '#lib/scenes/presets.json';
import type { Parameters } from '#lib/scenes/types.js';
import type { Color } from '#lib/theme/palettes.js';

const size = 128;
const image = new ImageData(size, size);
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const offset = (y * size + x) * 4;
    image.data.set([x * 2, y * 2, (x ^ y) * 2, 255], offset);
  }
}
const source = coverSource(image);
const palette: Color[] = [[18, 30, 55], [47, 78, 123], [129, 160, 181], [224, 240, 253]];
const neutral = { ...defaults, mix: 1 } as Parameters;

function render(change: Partial<Parameters>, time = 0, color = 0, dither = true) {
  const output = new ImageData(size, size);
  paintCover(output, source, dither ? effective({ ...neutral, ...change }) : undefined, palette, color, time);
  return output.data;
}

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const different = (a: Uint8ClampedArray, b: Uint8ClampedArray) => a.some((value, i) => value !== b[i]);
function moves(name: string, from: Partial<Parameters>, to: Partial<Parameters>) {
  check(different(render(from), render({ ...from, ...to })), name + ' did not change the cover');
}

moves('Low-pass amount', { fOn: 1, f: .15 }, { f: .9 });
moves('High-pass amount', { fOn: 1, fType: 'hp', f: .15 }, { f: .9 });
moves('Reverb length', { rOn: 1, rev: 0 }, { rev: .9 });
moves('Shortest reverb', {}, { rOn: 1, rev: 0 });
for (const rType of ['tiles', 'outdoor', 'space'] as const) {
  moves(rType, { rOn: 1, rev: .4 }, { rType });
}
moves('Delay time without feedback', { dOn: 1, dFb: 0, dTime: 0 }, { dTime: 1 });
moves('Delay feedback', { dOn: 1, dFb: 0 }, { dFb: .9 });
moves('Unlinked pitch', { pOn: 1, pLink: 0 }, { pitch: .85 });
moves('Tempo', { pOn: 1, pLink: 0 }, { speed: .85 });
moves('Wobble while paused', { pOn: 1 }, { wow: 1 });
const linked = { ...neutral, pOn: 1, speed: .2, pitch: .05 };
check(effective(linked).pitch === effective({ ...linked, pitch: .95 }).pitch, 'Linked pitch must follow playback rate');
const moving = { pOn: 1, wow: 1 };
check(different(render(moving, 0), render(moving, .32)), 'Wobble did not animate');
for (const { id } of ambient) {
  moves(id, { bOn: 1 }, { bg: { [id]: 1 } });
}
moves('Quieter ambience', { bOn: 1, bg: { rain: 1 } }, { bg: { rain: 1, storm: .6 } });

const scene = { fOn: 1, dOn: 1, rOn: 1, pOn: 1, wow: 1, bOn: 1, bg: { rain: 1 } };
check(!different(render({}), render({ ...scene, mix: 0 })), 'Zero scene amount must bypass the raster');
check(!different(render({}, 0, .4, false), render(scene, 1, .4, false)), 'Dithering off must bypass the raster');
check(!different(render(scene, 1, 1, false), image.data), 'Full smooth cover color must preserve original RGB');
console.log('Cover raster checks passed.');
