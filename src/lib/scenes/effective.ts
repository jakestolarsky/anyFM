import type { Parameters } from './types.js';
import { pitchForRate, tapeSettings } from './units.js';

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
  const tape = tapeSettings(params, mix);
  const level = (...sounds: string[]) => {
    const levels = sounds.map((sound) => background[sound] ?? 0);
    const strongest = Math.max(...levels);
    // Keep the dominant texture while letting quieter layers contribute.
    return (strongest + .1 * (levels.reduce((sum, value) => sum + value, 0) - strongest)) * mix;
  };
  return {
    f: params.fOn ? params.f * mix : 0,
    fType: params.fType,
    rev: params.rOn ? params.rev * mix : 0,
    reverbMix: params.rOn ? mix : 0,
    rType: params.rType,
    dl: params.dTime,
    delayMix: params.dOn ? mix : 0,
    fb: params.dOn ? params.dFb * mix : 0,
    pitch: (pitchForRate(tape.pitch) - .5) * 2,
    speed: (tape.rate - 1) * 2,
    wow: params.pOn ? params.wow * mix : 0,
    groove: level('crackle'),
    grain: level('crackle', 'noise', 'fire'),
    fog: level('wind', 'birds', 'night'),
    crowd: level('crowd', 'train'),
    rain: level('rain', 'storm'),
    wave: level('waves', 'stream')
  };
}
