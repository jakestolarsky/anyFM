import type { Parameters, ReverbType } from './types.js';

export function filterHz(amount: number, type: Parameters['fType']) {
  return type === 'lp' ? 20000 * 2 ** (-6.5 * amount) : 20 * 2 ** (7 * amount);
}

export function formatHz(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(value < 9500 ? 1 : 0).replace(/\.0$/, '')} kHz`;
  return `${Math.round(value / 10) * 10} Hz`;
}

export function reverbSeconds(amount: number, type: ReverbType) {
  return type === 'space' ? 2 + 10 * amount : .2 + 3.3 * amount;
}

export const delaySeconds = (amount: number) => .06 + .74 * amount;
export const playbackRate = (amount: number) => .5 + amount;
export const semitones = (amount: number) => (amount - .5) * 24;
export const pitchForRate = (rate: number) => .5 + Math.log2(rate) / 2;
export const rateForPitch = (amount: number) => 2 ** (semitones(amount) / 12);

export function tapeSettings(p: Parameters, mix = p.mix) {
  const amount = p.pOn ? mix : 0;
  const rate = 1 + (playbackRate(p.speed) - 1) * amount;
  const pitch = p.pLink ? rate : rateForPitch(.5 + (p.pitch - .5) * amount);
  return { rate, pitch, depth: .003 * p.wow * amount };
}
