<script lang="ts" generics="Value extends string">
  import { untrack } from 'svelte';

  let { label, options, value, change, bordered = false }: {
    label: string;
    options: readonly { label: string; value: Value }[];
    value: Value;
    change: (value: Value) => void;
    bordered?: boolean;
  } = $props();

  const index = $derived(options.findIndex((option) => option.value === value));
  let previous = $state(0);
  let forward = $state(true);

  $effect.pre(() => {
    forward = index >= untrack(() => previous);
    previous = index;
  });
</script>

<div role="group" aria-label={label} class={{ bordered, forward }}
  style:--count={options.length} style:--index={index}>
  {#each options as option (option.value)}
    <button aria-pressed={option.value === value} onclick={() => change(option.value)}>{option.label}</button>
  {/each}
</div>

<style>
  div { display: grid; grid-template-columns: repeat(var(--count), minmax(0, 1fr)); position: relative; flex: none; }
  .bordered { border: 1px solid var(--text); }
  div::before {
    content: ''; position: absolute; top: 3px; bottom: 3px;
    left: calc(3px + (100% - 6px) * var(--index) / var(--count));
    right: calc(3px + (100% - 6px) * (var(--count) - var(--index) - 1) / var(--count));
    background: var(--ink);
    transition: left .2s cubic-bezier(.3, 0, .2, 1), right .42s cubic-bezier(.3, 1.5, .5, 1) .05s;
  }
  .forward::before { transition: right .2s cubic-bezier(.3, 0, .2, 1), left .42s cubic-bezier(.3, 1.5, .5, 1) .05s; }
  button { position: relative; padding: var(--tab-padding, 11px 4px); text-align: center; font-weight: 500; color: var(--ink); transition: color .2s; }
  button[aria-pressed='true'] { color: var(--onink); }
  button:focus-visible { outline-offset: -2px; }
</style>
