import type { Parameters } from './types.js';

export function ambientCount(params: Parameters) {
  return Object.values(params.bg).filter((value) => value > 0).length;
}

export function hasEffects(params: Parameters) {
  return Boolean(params.fOn || params.rOn || params.dOn || params.pOn || (params.bOn && ambientCount(params)));
}

export function effectNames(params: Parameters) {
  const effects = [
    params.fOn && (params.fType === 'lp' ? 'low-pass' : 'high-pass'),
    params.rOn && 'reverb',
    params.dOn && 'delay',
    params.pOn && 'pitch',
    params.bOn && ambientCount(params) && 'ambience'
  ];
  return effects.filter(Boolean).join(', ') || 'no effects';
}

export function effective(params: Parameters, mix = params.mix) {
  const background = params.bOn ? params.bg : {};
  const level = (...sounds: string[]) => Math.max(...sounds.map((sound) => background[sound] ?? 0)) * mix;
  return {
    f: params.fOn ? params.f * mix : 0,
    fType: params.fType,
    rev: params.rOn ? params.rev * mix : 0,
    rType: params.rType,
    dl: params.dTime,
    fb: params.dOn ? params.dFb * mix : 0,
    pitch: params.pOn ? (params.pitch - .5) * 2 * mix : 0,
    speed: params.pOn ? (params.speed - .5) * 2 * mix : 0,
    wow: params.pOn ? params.wow * mix : 0,
    groove: level('crackle'),
    grain: level('crackle', 'noise', 'fire'),
    fog: level('wind', 'birds', 'night'),
    crowd: level('crowd', 'train'),
    rain: level('rain', 'storm'),
    wave: level('waves', 'stream')
  };
}
