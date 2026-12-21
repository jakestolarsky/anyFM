<script lang="ts" generics="Value extends string">
  let { label, options, value, change }: {
    label: string;
    options: readonly { label: string; value: Value }[];
    value: Value;
    change: (value: Value) => void;
  } = $props();
</script>

<div role="group" aria-label={label}>
  {#each options as option (option.value)}
    <button aria-pressed={option.value === value} onclick={() => change(option.value)}>{option.label}</button>
  {/each}
</div>

<style>
  div { display: flex; flex: 1; min-width: 0; max-width: var(--segmented-width, none); }
  button { flex: 1; border: 1px solid var(--ink); margin-left: -1px; padding: var(--segmented-padding, 6px 2px); text-align: center; color: var(--ink); font-size: var(--segmented-font, 11px); transition: transform .15s var(--spring); }
  button:first-child { margin-left: 0; }
  button[aria-pressed='true'] { background: var(--ink); color: var(--onink); }
  button:active { transform: translateY(2px); }
  button:focus-visible { z-index: 1; }
</style>
