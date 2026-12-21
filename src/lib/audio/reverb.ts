import type { ReverbType } from '#lib/scenes/types.js';
import { reverbSeconds } from '#lib/scenes/units.js';

function impulse(context: BaseAudioContext, type: ReverbType, amount: number) {
  const rate = context.sampleRate;
  const length = Math.ceil(rate * reverbSeconds(amount, type));
  const buffer = context.createBuffer(2, length, rate);
  const outdoor = type === 'outdoor';
  const space = type === 'space';
  const brightness = space ? .12 : outdoor ? .25 : type === 'hall' ? .65 : 1;
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let sample = 0;
    for (let i = 0; i < length; i++) {
      const noise = outdoor && Math.random() > .015 ? 0 : Math.random() * 2 - 1;
      sample += brightness * (noise - sample);
      const attack = space ? Math.min(1, i / (.3 * rate)) : 1;
      data[i] = sample * attack * Math.exp(-6.9 * i / length);
    }
    if (type === 'tiles') {
      for (const ms of [6, 13, 21, 32]) data[Math.round((ms + channel) * rate / 1000)] += 70 / ms;
    }
  }
  return buffer;
}

export function createReverb(context: BaseAudioContext, input: AudioNode, output: AudioNode) {
  let current: { delay: DelayNode; convolver: ConvolverNode; level: GainNode } | undefined;
  let cleanup: ReturnType<typeof setTimeout>;
  let pending: ReturnType<typeof setTimeout>;
  let fading = false;
  let queued: (() => void) | undefined;
  let key = '';

  function change(type: ReverbType, amount: number) {
    // Keep at most two responses alive, even when scrolling through presets.
    if (fading) {
      queued = () => change(type, amount);
      return;
    }
    const buffer = impulse(context, type, amount);
    const delay = context.createDelay();
    delay.delayTime.value = type === 'outdoor' ? .06 + .06 * amount : .012;
    const convolver = context.createConvolver();
    convolver.buffer = buffer;
    const level = context.createGain();
    const previous = current;
    level.gain.value = previous ? 0 : 1;
    input.connect(delay).connect(convolver).connect(level).connect(output);
    current = { delay, convolver, level };
    if (!previous) return;

    const now = context.currentTime;
    level.gain.setValueAtTime(0, now).linearRampToValueAtTime(1, now + .5);
    previous.level.gain.setValueAtTime(1, now).linearRampToValueAtTime(0, now + .5);
    fading = true;
    cleanup = setTimeout(() => {
      input.disconnect(previous.delay);
      previous.delay.disconnect();
      previous.convolver.disconnect();
      previous.level.disconnect();
      fading = false;
      const next = queued;
      queued = undefined;
      next?.();
    }, 520);
  }

  return {
    update(type: ReverbType, amount: number, preset: boolean) {
      const next = type + amount;
      if (next === key) return;
      key = next;
      queued = undefined;
      clearTimeout(pending);
      if (preset || !current) change(type, amount);
      else pending = setTimeout(() => change(type, amount), 150);
    },
    dispose() {
      clearTimeout(pending);
      clearTimeout(cleanup);
    }
  };
}
