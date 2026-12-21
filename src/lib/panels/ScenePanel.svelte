<script lang="ts">
  import Thumbnail from '#lib/cover/Thumbnail.svelte';
  import { ambientCount, effectNames, effective } from '#lib/scenes/effective.js';
  import { ambient, presets, type Scene } from '#lib/scenes/scene.svelte.js';
  import { delaySeconds, filterHz, formatHz, playbackRate, reverbSeconds, semitones } from '#lib/scenes/units.js';
  import type { Color } from '#lib/theme/palettes.js';
  import type { Shell } from './shell.svelte.js';
  import EffectModule from './EffectModule.svelte';
  import Icon from '#lib/ui/Icon.svelte';
  import Knob from '#lib/ui/Knob.svelte';
  import Segmented from '#lib/ui/Segmented.svelte';
  import Slider from '#lib/ui/Slider.svelte';
  import Switch from '#lib/ui/Switch.svelte';

  let { scene, shell, ramp }: { scene: Scene; shell: Shell; ramp: Color[] } = $props();

  const filters = [{ label: 'Low-pass', value: 'lp' }, { label: 'High-pass', value: 'hp' }] as const;
  const reverbs = [
    { label: 'Tiles', value: 'tiles' }, { label: 'Hall', value: 'hall' },
    { label: 'Outdoor', value: 'outdoor' }, { label: 'Space', value: 'space' }
  ] as const;
  const params = $derived(scene.params);
  const pitch = $derived(Math.round(semitones(params.pitch)));
  const pitchLabel = $derived(`${pitch < 0 ? '−' : pitch > 0 ? '+' : ''}${Math.abs(pitch)} st, ${playbackRate(params.speed).toFixed(2)}×`);
  const soundCount = $derived(ambientCount(params));
  const thumbnailRasters = presets.map((preset) => effective(preset, 1));
  let picker: HTMLButtonElement;

  function choose(index: number) {
    scene.select(index);
    shell.presetsOpen = false;
    picker.focus();
  }

  function step(direction: -1 | 1) {
    scene.step(direction);
    shell.presetsOpen = false;
  }
</script>

<aside class={['scene', { collapsed: shell.sceneCollapsed }]} aria-label="Scene" inert={shell.settingsOpen}>
  <button class="rail" onclick={() => { shell.sceneCollapsed = false; }} aria-label="Show scene panel">
    <Icon name="left" /><span>Scene <em>{scene.preset.name}</em></span>
  </button>
  <div class="heading">
    <span>Scene</span>
    <button onclick={() => { shell.sceneCollapsed = true; }} aria-label="Hide scene panel" title="Hide ( ] )"><Icon name="right" /></button>
  </div>
  <div class="preset">
    <button class="arrow" onclick={() => step(-1)} aria-label="Previous scene"><Icon name="left" /></button>
    <button class="current" bind:this={picker} aria-expanded={shell.presetsOpen} aria-controls="scene-presets"
      onclick={() => { shell.presetsOpen = !shell.presetsOpen; }}>
      {#key scene.revision}
        <span class={{ switching: scene.revision > 0 }}><Thumbnail raster={scene.thumbnail} {ramp} /><b>{scene.preset.name}</b></span>
      {/key}
      <Icon name="down" />
    </button>
    <button class="arrow" onclick={() => step(1)} aria-label="Next scene"><Icon name="right" /></button>
  </div>
  <div class="body">
    {#if shell.presetsOpen}
      <div class="presets scroll" id="scene-presets" role="group" aria-label="Scene presets">
        {#each presets as preset, index (preset.name)}
          <button aria-pressed={scene.index === index} style:--index={index} onclick={() => choose(index)}>
            <Thumbnail raster={thumbnailRasters[index]} {ramp} />
            <span><b>{preset.name}</b><small>{effectNames(preset)}</small></span>
          </button>
        {/each}
      </div>
    {/if}
    <div class={['master', { inactive: !scene.active }]} inert={shell.presetsOpen}>
      <Knob label="Scene amount" value={params.mix} change={(value) => scene.adjust('mix', value)} />
      {#key scene.revision}<p class={{ switching: scene.revision > 0 }}>{scene.description}</p>{/key}
      <div class="value">{scene.amountText}<small>{' % scene'}</small></div>
      {#if scene.dirty}
        <div class="modified"><span>modified</span><button onclick={scene.restore}>Restore preset</button></div>
      {/if}
    </div>

    <div class="effects" inert={shell.presetsOpen}>
      <span>Effects</span>
      <button onclick={scene.toggleAll} class={{ folded: scene.allFolded }}>
        {scene.allFolded ? 'Expand all' : 'Collapse all'} <Icon name="down" />
      </button>
    </div>
    <div class="modules scroll" inert={shell.presetsOpen}>
      <EffectModule {scene} effect="fOn" name="Filter" readout={params.fOn ? formatHz(filterHz(params.f, params.fType)) : 'off'}>
        <div class="row">
          <Segmented label="Filter type" options={filters} value={params.fType} change={scene.setFilter} />
          <Knob label="Filter amount" value={params.f} change={(value) => scene.adjust('f', value)} small />
        </div>
      </EffectModule>
      <EffectModule {scene} effect="rOn" name="Reverb" readout={params.rOn ? reverbSeconds(params.rev, params.rType).toFixed(1) + ' s' : 'off'}>
        <div class="row">
          <Segmented label="Reverb type" options={reverbs} value={params.rType} change={scene.setReverb} />
          <Knob label="Reverb length" value={params.rev} change={(value) => scene.adjust('rev', value)} small />
        </div>
      </EffectModule>
      <EffectModule {scene} effect="dOn" name="Delay" readout={params.dOn ? Math.round(delaySeconds(params.dTime) * 100) * 10 + ' ms' : 'off'}>
        <div class="row">
          <div class="control"><Knob label="Delay time" value={params.dTime} change={(value) => scene.adjust('dTime', value)} small />time</div>
          <div class="control"><Knob label="Delay feedback" value={params.dFb} change={(value) => scene.adjust('dFb', value)} small />feedback</div>
          <span class="control"></span>
        </div>
      </EffectModule>
      <EffectModule {scene} effect="pOn" name="Pitch and tempo" readout={params.pOn ? pitchLabel : 'off'}>
        <div class="row">
          <div class="control"><Knob label="Pitch" value={params.pitch} change={(value) => scene.adjust('pitch', value)} small bipolar />pitch</div>
          <div class="control"><Knob label="Playback tempo" value={params.speed} change={(value) => scene.adjust('speed', value)} small bipolar />tempo</div>
          <div class="control"><Knob label="Pitch wobble" value={params.wow} change={(value) => scene.adjust('wow', value)} small />wobble</div>
        </div>
        <div class="link"><Switch label="Link pitch to tempo" checked={Boolean(params.pLink)} toggle={() => scene.toggle('pLink')} />pitch follows tempo, like tape</div>
      </EffectModule>
      <EffectModule {scene} effect="bOn" name="Ambience" readout={params.bOn && soundCount ? soundCount + (soundCount === 1 ? ' sound' : ' sounds') : 'off'}>
        <div class="ambient" role="group" aria-label="Ambient sounds">
          {#each ambient as sound (sound.id)}
            {const level = $derived(params.bg[sound.id] ?? 0)}
            <div class={['sound', { active: level > 0 }]}>
              <button onclick={() => scene.toggleSound(sound.id)} aria-label={sound.name} aria-pressed={level > 0}>
                {#key level > 0}<Icon name={`ambient-${sound.id}`} />{/key}
              </button>
              <span>{sound.name}</span>
              <Slider label={'Volume: ' + sound.name} value={Math.round(level * 100)} change={(value) => scene.setLevel(sound.id, value / 100)} />
            </div>
          {/each}
        </div>
      </EffectModule>
    </div>
  </div>
</aside>

<style>
  .scene { grid-area: scene; display: flex; flex-direction: column; overflow: hidden; }
  .heading { display: flex; align-items: stretch; justify-content: space-between; background: var(--ink); color: var(--onink); font-weight: 500; flex: none; }
  .heading span { padding: 8px 12px; }
  .heading button { width: 34px; display: grid; place-items: center; font-size: 14px; transition: transform .15s var(--spring); }
  .heading button:hover { background: color-mix(in srgb, var(--onink) 15%, transparent); }
  .heading button:active { transform: scale(.8); }
  .rail { display: none; width: 100%; height: 100%; flex-direction: column; align-items: center; gap: 12px; padding: 12px 0; color: var(--ink); font-size: 12px; }
  .rail span { writing-mode: vertical-rl; transform: rotate(180deg); font-weight: 500; white-space: nowrap; }
  .rail em { font-style: normal; color: var(--soft); }
  .preset { display: flex; align-items: stretch; border-bottom: 1px solid var(--rule); flex: none; height: 50px; }
  .arrow { width: 34px; display: grid; place-items: center; color: var(--ink); font-size: 13px; transition: transform .15s var(--spring); }
  .arrow:active { transform: scale(.75); }
  .current { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 0 10px; border-inline: 1px solid var(--rule); overflow: hidden; }
  .current span { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
  .current b { font: 700 15px/1.15 var(--display-font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .current :global(svg) { font-size: 12px; color: var(--ink); transition: transform .3s var(--spring); flex: none; }
  .current[aria-expanded='true'], .presets [aria-pressed='true'] { background: var(--ink); color: var(--onink); --thumbnail-border: var(--onink); }
  .current[aria-expanded='true'] :global(svg) { transform: rotate(180deg); color: inherit; }
  .current .switching b, .master .switching { animation: rise .45s cubic-bezier(.2, 1.3, .4, 1); }
  .current .switching :global(canvas) { animation: pop .4s var(--spring); }
  .arrow:hover, .current:hover:not([aria-expanded='true']), .presets button:hover:not([aria-pressed='true']), .effects button:hover { background: color-mix(in srgb, var(--ink) 10%, transparent); }
  .body { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .presets { position: absolute; inset: 0; z-index: 2; background: var(--paper); overflow-x: hidden; }
  .presets button { width: 100%; display: flex; gap: 10px; align-items: center; padding: 8px 12px; border-bottom: 1px dotted var(--rule); animation: fall .34s var(--spring) both; animation-delay: calc(var(--index) * 24ms); }
  .presets button:focus-visible { outline-offset: -2px; }
  .presets b { display: block; font: 700 14px/1.2 var(--display-font); }
  .presets small { color: var(--soft); font-size: 10.5px; }
  .presets [aria-pressed='true'] small { color: inherit; opacity: .75; }
  .presets :global(canvas) { transition: transform .2s var(--spring); }
  .presets button:hover :global(canvas) { transform: translateY(-3px) rotate(-5deg); }
  .presets button:active :global(canvas) { transform: scale(.8); }
  @keyframes fall { from { transform: translateY(-14px); opacity: 0; } }
  @keyframes rise { from { transform: translateY(10px); opacity: 0; } }
  @keyframes pop { from { transform: scale(.4); } }
  .master { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; align-items: center; padding: 12px; border-bottom: 1px solid var(--rule); flex: none; }
  .master p { color: var(--soft); min-height: 2.7em; }
  .value { font: 700 26px/1 var(--display-font); color: var(--ink); }
  .value small { font: 400 11px 'DM Mono', monospace; color: var(--soft); }
  .inactive :global(.knob), .inactive .value { opacity: .3; }
  .modified { grid-column: 1/-1; display: flex; justify-content: space-between; align-items: center; color: var(--hot); margin-top: 6px; }
  .modified button { border: 1px solid var(--ink); color: var(--ink); padding: 3px 8px; transition: transform .15s var(--spring); }
  .modified button:active { transform: scale(.9); }
  .effects { display: flex; justify-content: space-between; align-items: center; padding-left: 12px; border-bottom: 1px solid var(--rule); color: var(--soft); flex: none; }
  .effects button { display: flex; align-items: center; gap: 8px; padding: 7px 12px; color: var(--ink); }
  .effects :global(svg) { font-size: 10px; transition: transform .3s var(--spring); }
  .effects .folded :global(svg) { transform: rotate(-90deg); }
  .effects button:active :global(svg) { scale: .6; }
  .modules { flex: 1; }
  .row { display: flex; align-items: center; gap: 10px; padding: 0 12px 12px; }
  .control { display: flex; flex-direction: column; align-items: center; gap: 5px; flex: 1; color: var(--soft); font-size: 11px; }
  .link { display: flex; align-items: center; gap: 8px; padding: 0 12px 12px; color: var(--soft); font-size: 11px; }
  .ambient { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 10px; padding: 2px 12px 14px; }
  .sound { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0; --slider-width: 100%; --slider-height: 16px; --thumb-width: 8px; --thumb-height: 14px; --slider-fill: var(--rule); --thumb: var(--rule); }
  .sound button { width: 52px; height: 52px; display: grid; place-items: center; border: 1px solid var(--ink); color: var(--ink); font-size: 28px; transition: transform .18s var(--spring), background .12s; }
  .sound :global(svg) { fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: square; stroke-linejoin: miter; }
  .sound button:hover { transform: translateY(-3px); }
  .sound button:active { transform: scale(.85); }
  .sound span { font-size: 11px; color: var(--soft); white-space: nowrap; }
  .sound.active { --slider-fill: var(--hot); --thumb: var(--ink); }
  .sound.active span { color: var(--text); }
  .sound.active button { background: var(--ink); color: var(--onink); }
  .sound.active button:focus :global(svg) { animation: pop .35s var(--spring); }
  @media (min-width: 901px) {
    .collapsed > :not(.rail) { display: none; }
    .collapsed .rail { display: flex; }
  }
  @media (max-width: 900px) {
    .heading { display: none; }
  }
</style>
