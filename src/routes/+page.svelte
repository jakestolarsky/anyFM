<script lang="ts">
  import '@fontsource-variable/archivo/wdth.css';
  import '@fontsource/dm-mono/400.css';
  import '@fontsource/dm-mono/500.css';
  import '../app.css';
  import Deck from '#lib/panels/Deck.svelte';
  import Library from '#lib/panels/Library.svelte';
  import ScenePanel from '#lib/panels/ScenePanel.svelte';
  import Settings from '#lib/panels/Settings.svelte';
  import TopBar from '#lib/panels/TopBar.svelte';
  import { persistPreferences } from '#lib/panels/preferences.svelte.js';
  import { createShell, type View } from '#lib/panels/shell.svelte.js';
  import { createPlayer } from '#lib/player/player.svelte.js';
  import { createScene } from '#lib/scenes/scene.svelte.js';
  import { createTheme } from '#lib/theme/theme.svelte.js';
  import Icon from '#lib/ui/Icon.svelte';
  import SlideTabs from '#lib/ui/SlideTabs.svelte';

  const shell = createShell();
  const scene = createScene();
  const player = createPlayer(scene);
  const theme = createTheme();
  persistPreferences(shell, theme);
  const views = [
    { label: 'Player', value: 'player' },
    { label: 'Scenes', value: 'scenes' },
    { label: 'Library', value: 'library' }
  ] as const;

  function show(view: View) {
    shell.view = view;
    shell.presetsOpen = false;
    if (view === 'scenes' && matchMedia('(min-width: 901px)').matches) shell.sceneCollapsed = false;
  }

  $effect(() => {
    const mini = matchMedia('(max-width: 460px) and (max-height: 600px)');
    const sync = () => {
      if (mini.matches) {
        shell.settingsOpen = false;
        shell.presetsOpen = false;
      }
    };
    mini.addEventListener('change', sync);
    return () => mini.removeEventListener('change', sync);
  });

  function onKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (event.key === 'Escape') {
      shell.presetsOpen = false;
      shell.settingsOpen = false;
      return;
    }
    if (shell.settingsOpen) return;
    if (event.target instanceof HTMLElement && event.target.closest('button, input, select, textarea, a, [contenteditable]')) return;
    if (event.code === 'Space') {
      event.preventDefault();
      player.toggle();
    }
    if (matchMedia('(min-width: 901px)').matches) {
      if (event.key === '[') shell.libraryCollapsed = !shell.libraryCollapsed;
      if (event.key === ']') shell.sceneCollapsed = !shell.sceneCollapsed;
    }
  }

  function dismissPresets(event: MouseEvent) {
    if (shell.presetsOpen && event.target instanceof Element && !event.target.closest('.preset, .presets')) {
      shell.presetsOpen = false;
    }
  }
</script>

<svelte:head>
  <title>anyFM</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} onclick={dismissPresets} />

<div class="shell" data-theme={theme.current} style={theme.colors.style}>
  <main class={{ libraryCollapsed: shell.libraryCollapsed, sceneCollapsed: shell.sceneCollapsed }} data-view={shell.view}>
    <TopBar source={player.source} playing={player.playing} toggleTheme={theme.toggle} {shell} />
    <nav aria-label="Views" inert={shell.settingsOpen}>
      <SlideTabs label="View" options={views} value={shell.view} change={show} />
    </nav>
    <Library {player} {shell} />
    <Deck {player} {scene} {shell} ramp={theme.colors.ramp} showScenes={() => show('scenes')} />
    <ScenePanel {scene} {shell} ramp={theme.colors.ramp} />
    <Settings {shell} {theme} {player} />
    <div class="dock" inert={shell.settingsOpen}>
      <span><b>{player.track.title}</b>{player.track.artist}</span>
      <button disabled={!player.tracks.length} onclick={player.toggle} aria-label={player.playing ? 'Pause' : 'Play'}>
        <Icon name={player.playing ? 'pause' : 'play'} />
      </button>
    </div>
  </main>
</div>

<style>
  .shell { display: grid; place-items: center; min-height: 100dvh; padding: 24px; transition: background .25s; }
  main { --library-width: 284px; --scene-width: 320px; width: min(100%, 1240px); height: min(100dvh - 48px, 780px); display: grid; gap: 1px; border: 1px solid var(--text); background: var(--rule); box-shadow: 6px 6px 0 var(--shadow);
    grid-template: 'top top top' 50px 'lib deck scene' minmax(0, 1fr) / var(--library-width) minmax(0, 1fr) var(--scene-width);
    transition: grid-template-columns .38s cubic-bezier(.3, 1.25, .4, 1);
  }
  main.libraryCollapsed { --library-width: 36px; }
  main.sceneCollapsed { --scene-width: 36px; }
  main > :global(*) { background: var(--paper); min-width: 0; min-height: 0; }
  nav, .dock { display: none; }

  @media (max-width: 900px) {
    .shell { padding: 0; }
    main { width: 100%; height: 100dvh; border: 0; box-shadow: none; overflow: hidden;
      grid-template: 'top' 50px 'tabs' auto 'main' minmax(0, 1fr) 'dock' auto / minmax(0, 1fr);
    }
    nav { grid-area: tabs; display: block; }
    main :global(.deck), main :global(.library), main :global(.scene) { grid-area: main; transform: translateX(calc((var(--panel) - var(--view)) * 100%)); visibility: hidden; transition: transform .42s cubic-bezier(.25, 1, .35, 1), visibility 0s .42s; }
    main :global(.deck) { --panel: 0; }
    main :global(.scene) { --panel: 1; }
    main :global(.library) { --panel: 2; }
    [data-view='player'] { --view: 0; }
    [data-view='scenes'] { --view: 1; }
    [data-view='library'] { --view: 2; }
    [data-view='player'] :global(.deck), [data-view='scenes'] :global(.scene), [data-view='library'] :global(.library) { visibility: visible; transition-delay: 0s; }
    main:not([data-view='player']) .dock { grid-area: dock; display: flex; align-items: center; gap: 12px; padding: 8px 14px; border-top: 1px solid var(--text); }
    .dock span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dock b { display: block; font: 700 14px var(--display-font); }
    .dock button { width: 44px; height: 44px; display: grid; place-items: center; background: var(--ink); color: var(--onink); font-size: 18px; }
  }

  @media (max-width: 460px) and (max-height: 600px) {
    main { width: min(100vw, 340px); height: min(100dvh, 440px); border: 1px solid var(--text); grid-template: 'main' minmax(0, 1fr) / minmax(0, 1fr); }
    nav, main :global(.library), main :global(.scene), main :global(.settings), main:not([data-view='player']) .dock { display: none; }
    main :global(.deck) { transform: none; visibility: visible; transition: none; }
  }
</style>
