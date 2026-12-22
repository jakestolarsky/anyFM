<script lang="ts">
  import type { Player } from '#lib/player/player.svelte.js';
  import { ambient } from '#lib/scenes/presets.json';
  import soundCredits from '../../../static/ambient/credits.json';
  import { palettes } from '#lib/theme/palettes.js';
  import type { Theme } from '#lib/theme/theme.svelte.js';
  import Icon from '#lib/ui/Icon.svelte';
  import Segmented from '#lib/ui/Segmented.svelte';
  import Slider from '#lib/ui/Slider.svelte';
  import Switch from '#lib/ui/Switch.svelte';
  import { createConnectionSettings, createDemoSettings } from './settings.svelte.js';
  import type { Shell } from './shell.svelte.js';

  let { shell, theme, player }: { shell: Shell; theme: Theme; player: Player } = $props();
  const credits = ambient.map(({ id, name }) => ({
    name, recording: soundCredits[id as keyof typeof soundCredits]
  }));
  const library = $derived(player.library);
  const connection = createConnectionSettings(() => shell.settingsOpen, () => player.selectPlaylist());
  const settings = createDemoSettings();
  const modes = [
    { label: 'Light', value: 'light' }, { label: 'Dark', value: 'dark' }, { label: 'System', value: 'auto' }
  ] as const;
  const schemes = ['light', 'dark'] as const;
  let close: HTMLButtonElement;
  let heading: HTMLElement;

  $effect(() => {
    if (shell.settingsOpen) {
      if (close.getClientRects().length) close.focus();
      else heading.focus();
    }
  });
</script>

<section class="settings" aria-label="Settings" hidden={!shell.settingsOpen}>
  <header bind:this={heading} tabindex="-1">
    <span>Settings</span>
    <button bind:this={close} onclick={() => { shell.settingsOpen = false; }} title="Close (Esc)" aria-label="Close settings">
      <Icon name="close" />
    </button>
  </header>
  <div class="body scroll">
    <div>
      <h2>Appearance</h2>
      <div class="field theme">
        <span class="label">Theme</span>
        <Segmented label="Theme" options={modes} value={theme.mode} change={theme.setMode} />
      </div>
      {#each schemes as scheme (scheme)}
        {const label = (scheme === 'light' ? 'Light' : 'Dark') + ' theme palette'}
        <div class="field">
          <span class="label">{label}</span>
          <div class="palettes" role="group" aria-label={label}>
            {#each palettes[scheme] as palette, index (palette.name)}
              <button aria-pressed={theme.selection[scheme] === index} onclick={() => theme.setPalette(scheme, index)}>
                <span aria-hidden="true" style:--swatch-paper={palette.paper} style:--swatch-ink={palette.ink} style:--swatch-hot={palette.hot}><i></i><i></i><i></i></span>
                {palette.name}
              </button>
            {/each}
          </div>
        </div>
      {/each}
      <div class="field">
        <span class="label">Cover color</span>
        <div class="range">
          <span>palette</span>
          <Slider label="Cover color: from palette to original" value={shell.coverColor} step={5}
            change={(value) => { shell.coverColor = value; }} />
          <span>original</span>
          <b>{shell.coverColor} %</b>
        </div>
      </div>
      <div class="dithering">
        <Switch label="Cover dithering" checked={shell.dither} toggle={() => { shell.dither = !shell.dither; }} />
        <div><b>Cover dithering</b><p>When off, the cover is a smooth image and scenes stop changing it.</p></div>
      </div>
    </div>

    <div>
      <h2>Music</h2>
      <form class="group" method="post" onsubmit={connection.connect} autocomplete="off" novalidate>
        <h3>Navidrome</h3>
        <label>Address <input type="url" disabled={connection.busy} bind:value={connection.form.address} placeholder="http://192.168.1.20:4533" /></label>
        <label>Username <input type="text" disabled={connection.busy} bind:value={connection.form.username} placeholder="your login" /></label>
        <label>Password <input type="password" disabled={connection.busy} bind:value={connection.form.password}
          placeholder={connection.hasPassword ? 'Password is set' : 'password'} autocomplete="new-password" /></label>
        <div class="line">
          <button class="action" disabled={connection.busy}>Connect</button>
          <span aria-live="polite" class={{ connecting: connection.busy, connected: !connection.busy && !connection.error && !library.demo && !library.error }}>
            {connection.progress || connection.error ||
              (library.loading ? 'Loading library…' : library.error ||
                (connection.saved ? 'Connected. Settings saved.' : library.demo ? 'Not connected.' : 'Connected to Navidrome.'))}
          </span>
        </div>
      </form>
      <div class="group">
        <h3>Local files</h3>
        <ul>
          {#each settings.folders as folder (folder.id)}
            <li>
              <span>{folder.path}</span><em>{folder.files} files</em>
              <button onclick={() => settings.removeFolder(folder.id)} aria-label={'Remove folder ' + folder.path}>remove</button>
            </li>
          {/each}
        </ul>
        <div class="line"><button class="action ghost" onclick={settings.addFolder}>Add folder</button></div>
        <p class="note">You pick a folder on your disk and the app reads files from it without uploading them to the server.</p>
      </div>
      <details class="group sound-credits">
        <summary>Sound credits</summary>
        <dl>
          {#each credits as { name, recording } (name)}
            <dt>{name}</dt>
            {#if recording}
              <dd>
                <a href={recording.source}>{recording.title}</a> by {recording.author}
                {#if 'editor' in recording} · Edited by {recording.editor}{/if}
                · {#if 'licenseUrl' in recording}<a href={recording.licenseUrl}>{recording.license}</a>{:else}{recording.license}{/if}
              </dd>
            {:else}
              <dd>Generated by anyFM</dd>
            {/if}
          {/each}
        </dl>
        <p class="note">Recordings adapted from <a href="https://github.com/rafaelmardojai/blanket/blob/89a0c289efc2fb3a6c0f302166011fb90798211e/SOUNDS_LICENSING.md">Blanket</a>. Trimmed, downmixed to mono, level-matched, peak-limited where needed and crossfaded for looping.</p>
      </details>
    </div>
  </div>
</section>

<style>
  .settings { grid-row: 2; grid-column: 1/4; z-index: 5; display: flex; flex-direction: column; animation: wipe .4s cubic-bezier(.3, 1.1, .4, 1); }
  .settings[hidden] { display: none; }
  @keyframes wipe { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0); } }
  header { display: flex; align-items: stretch; justify-content: space-between; background: var(--ink); color: var(--onink); font-weight: 500; flex: none; }
  header span { padding: 8px 12px; }
  header button { width: 34px; display: grid; place-items: center; font-size: 14px; transition: transform .15s var(--spring); }
  header button:active { transform: scale(.8); }
  header button:focus-visible { outline-offset: -2px; }
  .body { flex: 1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 48px; padding: 22px 28px 28px; align-content: start; }
  h2 { font: 800 22px/1.1 var(--display-font); font-stretch: 112%; color: var(--ink); padding-bottom: 10px; border-bottom: 3px solid var(--text); margin-bottom: 16px; }
  h3 { font: 700 15px/1.2 var(--display-font); margin: 0 0 10px; }
  .field { margin-bottom: 20px; }
  .label { display: block; color: var(--soft); margin-bottom: 6px; }
  .theme { --segmented-width: 360px; --segmented-padding: 8px 4px; --segmented-font: 12px; }
  .palettes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; max-width: 520px; }
  .palettes button { display: flex; flex-direction: column; gap: 5px; font-size: 11px; color: var(--soft); transition: transform .18s var(--spring); min-width: 0; }
  .palettes span { display: flex; height: 38px; width: 100%; border: 1px solid var(--text); }
  .palettes i { flex: 1; background: var(--swatch-paper); }
  .palettes i:nth-child(2) { flex: 1.4; background: var(--swatch-ink); }
  .palettes i:nth-child(3) { background: var(--swatch-hot); }
  .palettes button:hover { transform: translateY(-4px); }
  .palettes button:active { transform: translateY(1px); }
  .palettes button[aria-pressed='true'] { color: var(--text); }
  .palettes button[aria-pressed='true'] span { outline: 2px solid var(--hot); outline-offset: 2px; }
  .range { display: flex; align-items: center; gap: 10px; max-width: 420px; color: var(--soft); --slider-fill: var(--hot); --slider-width: auto; --slider-flex: 1; }
  .range b { font: 700 16px var(--display-font); color: var(--ink); min-width: 4ch; text-align: right; }
  .dithering { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 20px; }
  .dithering :global(button) { margin-top: 2px; }
  .dithering b { display: block; font: 700 14px/1.2 var(--display-font); }
  .dithering p { color: var(--soft); max-width: 44ch; margin-top: 3px; }
  .group { border: 1px solid var(--text); padding: 14px; margin-bottom: 18px; }
  .group label { display: grid; grid-template-columns: 96px 1fr; align-items: center; gap: 10px; margin-bottom: 8px; color: var(--soft); }
  .group input { font: inherit; color: var(--text); background: transparent; border: 0; border-bottom: 1px solid var(--ink); padding: 6px 2px; border-radius: 0; min-width: 0; }
  .group input::placeholder { color: var(--soft); opacity: .7; }
  .group input:focus { outline: 0; border-bottom: 2px solid var(--hot); padding-bottom: 5px; }
  .action { border: 1px solid var(--ink); background: var(--ink); color: var(--onink); padding: 8px 14px; font-weight: 500; transition: transform .15s var(--spring); }
  .action:hover { filter: brightness(1.12); }
  .action:active { transform: scale(.93); }
  .ghost { background: none; color: var(--ink); }
  .line { display: flex; align-items: center; gap: 12px; margin-top: 12px; color: var(--soft); }
  .connected { color: var(--text); }
  .connected::before { content: ''; display: inline-block; width: 8px; height: 8px; background: var(--hot); margin-right: 8px; }
  .connecting { animation: blink .5s steps(2) infinite; }
  @keyframes blink { 50% { opacity: .3; } }
  ul { list-style: none; padding: 0; margin: 0 0 4px; }
  li { display: flex; align-items: baseline; gap: 10px; padding: 7px 0; border-bottom: 1px dotted var(--rule); animation: fall .35s var(--spring); }
  @keyframes fall { from { transform: translateY(-14px); opacity: 0; } }
  li span { flex: 1; }
  em { font-style: normal; color: var(--soft); }
  li button { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
  .sound-credits summary { cursor: pointer; font: 700 15px/1.2 var(--display-font); }
  .sound-credits dl { margin: 12px 0 0; }
  .sound-credits dt { font-weight: 500; margin-top: 8px; }
  .sound-credits dd { margin: 2px 0 0; color: var(--soft); overflow-wrap: anywhere; }
  .sound-credits a { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
  .note { color: var(--soft); max-width: 48ch; margin-top: 10px; }
  @media (max-width: 900px) {
    .settings { grid-row: 2/-1; grid-column: 1; }
    header button { display: none; }
    header:focus-visible { outline-offset: -2px; }
    .body { grid-template-columns: minmax(0, 1fr); padding: 16px 14px 24px; }
    .body > div + div { margin-top: 10px; }
    .palettes { gap: 8px; }
    .group label { grid-template-columns: 84px 1fr; }
  }
</style>
