<script lang="ts">
  import Icon from '#lib/ui/Icon.svelte';
  import type { Shell } from './shell.svelte.js';
  import Mark from '#lib/ui/Mark.svelte';

  let { source, playing, toggleTheme, shell }: {
    source: string;
    playing: boolean;
    toggleTheme: () => void;
    shell: Shell;
  } = $props();
  let gear: HTMLButtonElement;
  let wasOpen = false;
  $effect(() => {
    if (wasOpen && !shell.settingsOpen) gear.focus();
    wasOpen = shell.settingsOpen;
  });
</script>

<header>
  <Mark {playing} />
  <b>anyFM</b>
  <span>playing from: <em>{source}</em></span>
  <button class="theme" onclick={toggleTheme} aria-label="Toggle light and dark theme" title="Light / dark"><i></i></button>
  <button class="gear" bind:this={gear} onclick={() => { shell.settingsOpen = !shell.settingsOpen; }}
    aria-label="Settings" aria-expanded={shell.settingsOpen} title="Settings"><Icon name="gear" /></button>
</header>

<style>
  header { grid-area: top; display: flex; align-items: center; gap: 12px; padding: 0 12px; }
  b { font: 800 21px/1 var(--display-font); font-stretch: 125%; color: var(--ink); letter-spacing: -.02em; margin-left: -2px; }
  span { color: var(--soft); flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-left: 8px; }
  em { font-style: normal; color: var(--text); }
  button { width: 30px; height: 30px; border: 1px solid var(--ink); display: grid; place-items: center; transition: transform .2s var(--spring); }
  .theme:active { transform: rotate(180deg); }
  .gear { color: var(--ink); font-size: 18px; }
  .gear :global(svg) { transition: transform .45s var(--spring); }
  .gear:hover :global(svg) { transform: rotate(45deg); }
  .gear[aria-expanded='true'] { background: var(--ink); color: var(--onink); }
  .gear[aria-expanded='true'] :global(svg) { transform: rotate(180deg); }
  i { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--ink); background: linear-gradient(90deg, var(--ink) 50%, transparent 0); }

  @media (max-width: 900px) {
    b { flex: 1; }
    span { display: none; }
  }
  @media (max-width: 460px) and (max-height: 600px) {
    header { display: none; }
  }
</style>
