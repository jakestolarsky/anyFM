import processorUrl from '@soundtouchjs/audio-worklet/processor?url';
import type { SoundTouchNode } from '@soundtouchjs/audio-worklet';
import type { Parameters } from '#lib/scenes/types.js';
import { tapeSettings } from '#lib/scenes/units.js';

export function createTape(context: AudioContext, source: AudioNode, audio: HTMLAudioElement, unavailable: (failed: boolean) => void) {
  audio.preservesPitch = false;
  const direct = context.createGain();
  const shifted = context.createGain();
  shifted.gain.value = 0;
  const output = context.createDelay(.01);
  const oscillator = context.createOscillator();
  oscillator.frequency.value = .5;
  const depth = context.createGain();
  depth.gain.value = 0;
  oscillator.connect(depth).connect(output.delayTime);
  oscillator.start();
  source.connect(direct).connect(output);
  shifted.connect(output);

  let node: SoundTouchNode | undefined;
  let loading = false;
  let closed = false;
  let target = { rate: 1, pitch: 1, depth: 0 };
  let revision: number | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let release: ReturnType<typeof setTimeout>;

  function blend(enabled: boolean, time: number) {
    clearTimeout(release);
    direct.gain.setTargetAtTime(enabled ? 0 : 1, context.currentTime, time);
    shifted.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, time);
    if (!enabled && node) {
      release = setTimeout(() => {
        if (!node) return;
        source.disconnect(node);
        node.disconnect();
        node = undefined;
      }, time * 8000);
    }
  }

  let registration: Promise<typeof SoundTouchNode> | undefined;
  async function connect() {
    loading = true;
    try {
      registration ??= import('@soundtouchjs/audio-worklet').then(async ({ SoundTouchNode }) => {
        await SoundTouchNode.register(context, processorUrl);
        return SoundTouchNode;
      });
      const Processor = await registration;
      if (closed || target.rate === target.pitch) return;
      node = new Processor({ context });
      node.playbackRate.value = audio.playbackRate;
      node.pitch.value = target.pitch;
      source.connect(node).connect(shifted);
      blend(true, .025);
    } catch {
      registration = undefined;
      if (closed || target.rate === target.pitch) return;
      audio.preservesPitch = true;
      unavailable(true);
    } finally {
      loading = false;
    }
  }

  function update(p: Parameters, next: number) {
    const settings = tapeSettings(p);
    const duration = revision === undefined ? 0 : revision === next ? 65 : 500;
    revision = next;
    if (settings.depth !== target.depth) {
      const time = duration === 500 ? .09 : .015;
      depth.gain.setTargetAtTime(settings.depth, context.currentTime, time);
      output.delayTime.setTargetAtTime(settings.depth, context.currentTime, time);
    }
    if (target.rate === settings.rate && target.pitch === settings.pitch) {
      target = settings;
      return;
    }
    target = settings;
    unavailable(false);
    audio.preservesPitch = false;
    const correct = target.rate !== target.pitch;
    if (node) {
      node.pitch.setTargetAtTime(target.pitch, context.currentTime, duration === 500 ? .09 : .015);
      blend(correct, duration === 500 ? .09 : .015);
    } else if (correct && !loading) void connect();

    // HTMLMediaElement.playbackRate is not an AudioParam.
    clearTimeout(timer);
    const from = audio.playbackRate;
    const start = performance.now();
    function ramp() {
      const t = duration ? Math.min(1, (performance.now() - start) / duration) : 1;
      const rate = from + (target.rate - from) * t;
      if (audio.playbackRate !== rate) audio.playbackRate = rate;
      if (t === 1) audio.defaultPlaybackRate = rate;
      node?.playbackRate.setTargetAtTime(rate, context.currentTime, .005);
      if (t < 1 && from !== target.rate) timer = setTimeout(ramp, 16);
    }
    ramp();
  }

  return {
    output, update,
    dispose() {
      closed = true;
      clearTimeout(timer);
      clearTimeout(release);
      oscillator.stop();
    }
  };
}
