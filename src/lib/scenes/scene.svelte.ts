import data from './presets.json';
import { effectNames, effective, hasEffects } from './effective.js';
import type { Effect, Parameters, Preset } from './types.js';
import { pitchForRate, playbackRate, rateForPitch, tapeSettings } from './units.js';

const defaults = data.defaults as Parameters;
export const presets = (data.presets as Preset[]).map((preset) => ({ ...defaults, ...preset }));
export const ambient = data.ambient;

export const effects = ['fOn', 'rOn', 'dOn', 'pOn', 'bOn'] as const;
const parameterEffects = {
  f: 'fOn', rev: 'rOn', dTime: 'dOn', dFb: 'dOn', pitch: 'pOn', speed: 'pOn', wow: 'pOn'
} as const;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function createScene() {
  let index = $state(0);
  let revision = $state(0);
  let params = $state<Parameters>({ ...defaults, bg: {} });
  let dirty = $state(false);
  let folded = $state<Record<Effect, boolean>>({ fOn: true, rOn: true, dOn: true, pOn: true, bOn: true });
  let previousLevels: Record<string, number> = {};
  const active = $derived(hasEffects(params));
  const allFolded = $derived(effects.every((effect) => folded[effect]));

  function select(next: number) {
    index = (next + presets.length) % presets.length;
    const preset = presets[index];
    params = { ...preset, bg: { ...preset.bg }, mix: hasEffects(preset) ? params.mix : defaults.mix };
    for (const effect of effects) folded[effect] = !params[effect];
    dirty = false;
    previousLevels = {};
    revision++;
  }

  function setLevel(sound: string, value: number) {
    params.bg[sound] = value;
    params.bOn = 1;
    dirty = true;
  }

  return {
    get index() { return index; },
    get preset() { return presets[index]; },
    get revision() { return revision; },
    get params() { return params; },
    get active() { return active; },
    get amountText() { return active ? String(Math.round(params.mix * 100)).padStart(2, '0') : '--'; },
    get dirty() { return dirty; },
    get description() { return dirty ? `Your version: ${effectNames(params)}.` : presets[index].description; },
    get folded() { return folded; },
    get allFolded() { return allFolded; },
    get raster() { return effective(params); },
    get thumbnail() { return effective(params, 1); },
    get rate() { return tapeSettings(params).rate; },
    select,
    step(direction: -1 | 1) { select(index + direction); },
    restore() { select(index); },
    toggleFold(effect: Effect) { folded[effect] = !folded[effect]; },
    toggleAll() {
      const collapse = !allFolded;
      for (const effect of effects) folded[effect] = collapse;
    },
    toggle(effect: Effect | 'pLink') {
      params[effect] = params[effect] ? 0 : 1;
      if (effect === 'pLink' && params.pLink) params.pitch = pitchForRate(playbackRate(params.speed));
      if (effect !== 'pLink' && params[effect]) folded[effect] = false;
      dirty = true;
    },
    setFilter(type: Parameters['fType']) {
      params.fType = type;
      params.fOn = 1;
      dirty = true;
    },
    setReverb(type: Parameters['rType']) {
      params.rType = type;
      params.rOn = 1;
      dirty = true;
    },
    adjust(key: keyof typeof parameterEffects | 'mix', value: number) {
      params[key] = value;
      if (key !== 'mix') params[parameterEffects[key]] = 1;
      if (params.pLink && key === 'speed') params.pitch = clamp(pitchForRate(playbackRate(value)));
      if (params.pLink && key === 'pitch') {
        params.speed = clamp(rateForPitch(value) - .5);
        params.pitch = pitchForRate(playbackRate(params.speed));
      }
      dirty = true;
    },
    setLevel,
    toggleSound(sound: string) {
      const level = params.bg[sound] ?? 0;
      if (level > 0) {
        previousLevels[sound] = level;
        params.bg[sound] = 0;
        dirty = true;
      } else {
        setLevel(sound, previousLevels[sound] ?? .5);
      }
    }
  };
}

export type Scene = ReturnType<typeof createScene>;
