<script lang="ts">
  let { label, checked, toggle }: { label: string; checked: boolean; toggle: () => void } = $props();
</script>

<button role="switch" aria-label={label} aria-checked={checked} onclick={toggle}></button>

<style>
  button { width: 28px; height: 14px; border: 1px solid var(--ink); position: relative; flex: none; }
  button::after { content: ''; position: absolute; top: 1px; left: 1px; width: 10px; height: 10px; background: var(--rule); transition: transform .22s var(--spring), background .15s; }
  button[aria-checked='true'] { background: var(--ink); }
  button[aria-checked='true']::after { transform: translateX(14px); background: var(--hot); }
</style>
