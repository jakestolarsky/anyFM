<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Scene } from '#lib/scenes/scene.svelte.js';
  import type { Effect } from '#lib/scenes/types.js';
  import Switch from '#lib/ui/Switch.svelte';
  import Icon from '#lib/ui/Icon.svelte';

  let { scene, effect, name, readout, children }: {
    scene: Scene;
    effect: Effect;
    name: string;
    readout: string;
    children: Snippet;
  } = $props();
  const id = $props.id();
</script>

<section class={{ off: !scene.params[effect], folded: scene.folded[effect] }}>
  <header>
    <Switch label={'Enable ' + name.toLowerCase()} checked={Boolean(scene.params[effect])} toggle={() => scene.toggle(effect)} />
    <h3>
      <button onclick={() => scene.toggleFold(effect)} aria-expanded={!scene.folded[effect]} aria-controls={id}>
        <span>{name}</span><output>{readout}</output><Icon name="down" />
      </button>
    </h3>
  </header>
  <div class="wrap" {id} inert={scene.folded[effect]}>
    <div>{@render children()}</div>
  </div>
</section>

<style>
  section { border-bottom: 1px solid var(--rule); }
  header { display: flex; align-items: center; gap: 10px; padding-left: 12px; }
  h3 { flex: 1; min-width: 0; }
  button { width: 100%; display: flex; align-items: center; gap: 8px; padding: 10px 12px 10px 0; }
  span { font: 700 14px/1 var(--display-font); flex: 1; }
  output { color: var(--ink); font: 500 12px/1.35 'DM Mono', monospace; white-space: nowrap; }
  .off output { color: var(--soft); }
  .off .wrap { opacity: .38; }
  header :global(svg) { font-size: 10px; color: var(--soft); transition: transform .3s var(--spring); }
  button:hover :global(svg) { color: var(--hot); }
  .folded header :global(svg) { transform: rotate(-90deg); }
  .wrap { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .32s cubic-bezier(.3, 1.2, .4, 1), opacity .2s; }
  .folded .wrap { grid-template-rows: 0fr; }
  .wrap > div { overflow: hidden; min-height: 0; }
</style>
