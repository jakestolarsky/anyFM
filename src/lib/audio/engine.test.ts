import { tapeSettings } from '../scenes/units.js';
import { createChain } from './engine.js';
import type { Parameters, Preset } from '../scenes/types.js';
import data from '../scenes/presets.json';

const defaults = data.defaults as Parameters;
const presets = data.presets as Preset[];
const rate = 44100;
function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

async function render(settings: Partial<Parameters>, frequency = 0, change?: Partial<Parameters>) {
  const context = new OfflineAudioContext(2, rate * 2, rate);
  const source = context.createBufferSource();
  source.buffer = context.createBuffer(1, context.length, rate);
  const data = source.buffer.getChannelData(0);
  if (frequency) {
    for (let i = 0; i < data.length; i++) data[i] = .25 * Math.sin(2 * Math.PI * frequency * i / rate);
  } else data[rate / 10] = .5;
  const chain = createChain(context, source);
  chain.update({ ...defaults, mix: 1, ...settings }, 0);
  chain.volume(1);
  source.start();
  if (change) {
    context.suspend(.4).then(() => {
      chain.update({ ...defaults, ...change }, 1);
      context.resume();
    });
  }
  const result = await context.startRendering();
  chain.dispose();
  return result.getChannelData(0);
}

function peak(data: Float32Array, start = 0, end = 2) {
  let value = 0;
  for (let i = Math.floor(start * rate); i < Math.floor(end * rate); i++) {
    value = Math.max(value, Math.abs(data[i]));
  }
  return value;
}

const tape = { ...defaults, pOn: 1, speed: .3, wow: 1, mix: 1 };
const linked = tapeSettings(tape);
check(linked.rate === .8 && linked.pitch === linked.rate, 'Tape pitch must follow tempo');
const independent = tapeSettings({ ...tape, pLink: 0, pitch: .5 + 4 / 24 });
check(independent.rate === .8 && Math.abs(independent.pitch - 2 ** (4 / 12)) < .00001, 'Independent pitch');
const half = tapeSettings({ ...tape, mix: .5 });
check(half.rate === .9 && half.depth === .0015, 'Scene amount must scale tempo and wobble');
for (const settings of [{ ...tape, pOn: 0 }, { ...tape, mix: 0 }]) {
  const clean = tapeSettings(settings);
  check(clean.rate === 1 && clean.pitch === 1 && clean.depth === 0, 'Tape bypass');
}

const dry = await render({});
check(Math.abs(peak(dry) - .5) < .005, 'Dry signal changed ' + peak(dry));
const muted = await render({ mix: 0, fOn: 1, rOn: 1, dOn: 1 });
check(dry.every((v, i) => v === muted[i]), 'Zero scene amount must bypass all effects');
check(peak(await render({ fOn: 1, f: 1 }, 5000), .1) < .005, 'Low-pass leaked highs');
check(peak(await render({ fOn: 1, f: 1, fType: 'hp' }, 100), .1) < .005, 'High-pass leaked bass');
const echoes = await render({ dOn: 1, dTime: 0, dFb: .7 });
const first = peak(echoes, .159, .165);
const second = peak(echoes, .219, .23);
check(first > second && second > .001, 'Missing or unstable delay repeats');
for (const rType of ['tiles', 'hall', 'outdoor', 'space'] as const) {
  const tail = await render({ rOn: 1, rType, rev: .6 });
  check(peak(tail, .2) > .00001, 'Missing reverb tail for ' + rType);
  if (rType === 'outdoor') check(peak(tail, .11, .16) === 0, 'Outdoor pre-delay missing');
}
const responses: Float32Array[] = [];
for (const preset of presets) {
  const signal = await render(preset);
  check(signal.every(Number.isFinite) && peak(signal) > .0001, preset.name + ' is silent or invalid');
  check(responses.every((prior) => signal.some((v, i) => Math.abs(v - prior[i]) > .00001)), preset.name + ' is a duplicate');
  responses.push(signal);
}
const transition = await render({ rOn: 1, rType: 'tiles' }, 110, { fOn: 1, f: .9, rOn: 1, rType: 'hall' });
for (let i = Math.floor(.35 * rate); i < rate; i++) {
  check(Math.abs(transition[i] - transition[i - 1]) < .05, 'Abrupt preset transition');
}
console.log('All audio checks passed.');
