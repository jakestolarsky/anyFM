import { asset } from '$app/paths';
import type { AssetPath } from '$app/types';
import type { Parameters } from '#lib/scenes/types.js';
import { ambient } from '#lib/scenes/presets.json';
import credits from '../../../static/ambient/credits.json';

function generate(context: AudioContext, crackle: boolean) {
  const rate = context.sampleRate;
  const overlap = Math.round(rate * .06);
  const buffer = context.createBuffer(1, rate * 8, rate);
  const samples = buffer.getChannelData(0);
  let pulse = 0;
  let previous = 0;
  function sample() {
    const noise = Math.random() * 2 - 1;
    if (!crackle) return noise * .083;
    if (Math.random() < 45 / rate) pulse += noise * .6;
    pulse *= .88;
    previous += .35 * (pulse + .016 * noise - previous);
    return previous;
  }
  for (let i = 0; i < samples.length; i++) samples[i] = sample();
  // Blend a continuation of the tail into the head so it wraps at full level.
  for (let i = 0; i < overlap; i++) {
    const blend = .5 - .5 * Math.cos(Math.PI * i / overlap);
    samples[i] = sample() * (1 - blend) + samples[i] * blend;
  }
  return buffer;
}

type Layer = {
  gain: GainNode;
  level: number;
  fade: number;
  pending?: Promise<void>;
  buffer?: AudioBuffer;
  source?: AudioBufferSourceNode;
  stop?: ReturnType<typeof setTimeout>;
};

export function createAmbience(context: AudioContext, master: AudioNode) {
  const layers = new Map<string, Layer>();
  const controller = new AbortController();
  let revision: number | undefined;

  async function load(id: string) {
    if (id === 'noise' || id === 'crackle') return generate(context, id === 'crackle');
    const file = credits[id as keyof typeof credits].file;
    const response = await fetch(asset(`ambient/${file}` as AssetPath), { signal: controller.signal });
    if (!response.ok) throw new Error('Ambient recording unavailable');
    return context.decodeAudioData(await response.arrayBuffer());
  }

  function start(layer: Layer) {
    if (controller.signal.aborted || !layer.level || layer.source || !layer.buffer) return;
    const source = context.createBufferSource();
    source.buffer = layer.buffer;
    source.loop = true;
    source.connect(layer.gain);
    const now = context.currentTime;
    layer.gain.gain.cancelScheduledValues(now);
    layer.gain.gain.setValueAtTime(0, now);
    layer.gain.gain.setTargetAtTime(layer.level * .6, now, layer.fade);
    source.start();
    layer.source = source;
  }

  function stop(layer: Layer) {
    layer.source?.stop();
    layer.source?.disconnect();
    layer.source = undefined;
  }

  return {
    update(params: Parameters, next: number, playing: boolean) {
      const amount = playing && params.bOn ? params.mix : 0;
      const time = next === revision ? .02 : .09;
      revision = next;
      for (const { id } of ambient) {
        const level = amount * (params.bg[id] ?? 0);
        let layer = layers.get(id);
        if (!layer) {
          if (!level) continue;
          const gain = context.createGain();
          gain.gain.value = 0;
          gain.connect(master);
          layer = { gain, level: 0, fade: time };
          layers.set(id, layer);
        }
        if (layer.level === level) continue;
        layer.level = level;
        layer.fade = time;
        clearTimeout(layer.stop);
        if (layer.source) layer.gain.gain.setTargetAtTime(level * .6, context.currentTime, time);
        if (level && layer.buffer) {
          start(layer);
        } else if (level && !layer.pending) {
          const active = layer;
          active.pending = load(id).then((buffer) => {
            active.buffer = buffer;
            start(active);
          }).catch(() => {
            if (!controller.signal.aborted) console.warn('Cannot load ambience: ' + id);
          }).finally(() => { active.pending = undefined; });
        } else if (!level && layer.source) {
          const inactive = layer;
          layer.stop = setTimeout(() => stop(inactive), time * 6000);
        }
      }
    },
    dispose() {
      controller.abort();
      for (const layer of layers.values()) {
        clearTimeout(layer.stop);
        stop(layer);
        layer.gain.disconnect();
      }
      layers.clear();
    }
  };
}
