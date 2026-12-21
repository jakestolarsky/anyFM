import { createAmbience } from './ambience.js';
import { createTape } from './tape.js';
import type { Parameters } from '#lib/scenes/types.js';
import { delaySeconds, filterHz } from '#lib/scenes/units.js';
import { createReverb } from './reverb.js';

export function createChain(context: BaseAudioContext, input: AudioNode) {
  function gain(from: AudioNode, to: AudioNode) {
    const node = context.createGain();
    node.gain.value = 0;
    from.connect(node).connect(to);
    return node.gain;
  }

  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  const dry = gain(input, master);
  const filtered = context.createGain();
  const bypass = gain(input, filtered);
  const low = context.createBiquadFilter();
  const high = context.createBiquadFilter();
  high.type = 'highpass';
  const lowLevel = gain(input.connect(low), filtered);
  const highLevel = gain(input.connect(high), filtered);

  const wet = context.createGain();
  const mix = gain(wet, master);
  const direct = gain(filtered, wet);
  const delay = context.createDelay();
  const darken = context.createBiquadFilter();
  darken.frequency.value = 4500;
  const feedback = gain(delay.connect(darken), delay);
  const echoSend = gain(filtered, delay);
  const echo = gain(delay, wet);
  const room = context.createGain();
  const roomSend = gain(filtered, room);
  const tail = context.createGain();
  const reverb = createReverb(context, room, tail);
  const reflected = gain(tail, wet);

  let revision: number | undefined;
  function update(p: Parameters, next: number) {
    const first = revision === undefined;
    const preset = next !== revision;
    revision = next;
    const now = context.currentTime;
    function set(param: AudioParam, value: number) {
      if (first) param.value = value;
      else param.setTargetAtTime(value, now, preset ? .09 : .015);
    }

    const angle = p.fOn || p.rOn || p.dOn ? p.mix * Math.PI / 2 : 0;
    // The direct signal is also present in the dry path. Compensate for their sum.
    const directLevel = 1 - .32 * p.rOn - .22 * p.dOn;
    const headroom = Math.sqrt(1 + directLevel * Math.sin(2 * angle));
    set(dry, Math.cos(angle) / headroom);
    set(mix, Math.sin(angle) / headroom);
    set(low.frequency, filterHz(p.f, 'lp'));
    set(high.frequency, filterHz(p.f, 'hp'));
    set(lowLevel, p.fOn && p.fType === 'lp' ? 1 : 0);
    set(highLevel, p.fOn && p.fType === 'hp' ? 1 : 0);
    set(bypass, p.fOn ? 0 : 1);

    set(direct, directLevel);
    set(delay.delayTime, delaySeconds(p.dTime));
    set(feedback, p.dOn ? .9 * p.dFb : 0);
    set(echoSend, p.dOn);
    set(echo, p.dOn ? .45 * (1 - .6 * p.dFb) : 0);
    set(roomSend, p.rOn);
    set(reflected, p.rOn ? .62 : 0);
    if (p.rOn) reverb.update(p.rType, p.rev, preset);
  }

  return {
    master,
    update,
    volume(level: number) {
      master.gain.setTargetAtTime(level, context.currentTime, .008);
    },
    dispose: reverb.dispose
  };
}

export function createEngine(audio: HTMLAudioElement, pitchUnavailable: (failed: boolean) => void) {
  const context = new AudioContext();
  const tape = createTape(context, context.createMediaElementSource(audio), audio, pitchUnavailable);
  const chain = createChain(context, tape.output);
  const ambience = createAmbience(context, chain.master);
  return {
    volume: chain.volume,
    ambience: ambience.update,
    update(params: Parameters, revision: number) {
      tape.update(params, revision);
      chain.update(params, revision);
    },
    resume: () => context.resume(),
    close() {
      ambience.dispose();
      tape.dispose();
      chain.dispose();
      void context.close();
    }
  };
}
