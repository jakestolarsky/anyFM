<script lang="ts">
  import { formatTime, playlists as examples, stations } from '#lib/player/demo.js';
  import type { Player } from '#lib/player/player.svelte.js';
  import Icon from '#lib/ui/Icon.svelte';
  import SlideTabs from '#lib/ui/SlideTabs.svelte';
  import type { Shell } from './shell.svelte.js';

  let { player, shell }: { player: Player; shell: Shell } = $props();
  const library = $derived(player.library);
  const sources = [{ label: 'Playlists', value: 'playlists' }, { label: 'Radio', value: 'radio' }] as const;
</script>

<aside class={['library scroll', { collapsed: shell.libraryCollapsed }]} aria-label="Library" inert={shell.settingsOpen}>
  <button class="rail" onclick={() => { shell.libraryCollapsed = false; }} aria-label="Show library">
    <Icon name="right" />
    <span>Library <em>{player.source}</em></span>
  </button>
  <div class="heading">
    <span>Library</span>
    <button onclick={() => { shell.libraryCollapsed = true; }} aria-label="Hide library" title="Hide ( [ )"><Icon name="left" /></button>
  </div>
  <SlideTabs label="Source" options={sources} value={shell.libraryMode} bordered
    change={(mode) => { shell.libraryMode = mode; }} />
  <div class={['sources', { radio: shell.libraryMode === 'radio' }]}>
    <div class="source-track">
      <div class="rows playlists scroll" aria-label="Playlists" inert={shell.libraryMode !== 'playlists'}>
        {#each library.playlists as item, index (item.id)}
          <button onclick={() => player.selectPlaylist(index)} aria-pressed={!player.station && library.selected === index}>
            <span>{item.name}</span><i>{item.count}</i>
          </button>
        {/each}
      </div>
      <div class="stations" role="group" aria-label="Stations" inert={shell.libraryMode !== 'radio'}>
        {#each stations as station, index (station.name)}
          <button onclick={() => player.tune(index)} aria-pressed={player.stationIndex === index} style:--index={index}>
            <b>{station.frequency}</b><span>{station.name}</span>
          </button>
        {/each}
      </div>
    </div>
  </div>
  <div class="caption">
    <b>{player.station ? 'On air' : 'Tracks'}</b>
    <span>{player.station?.name ?? library.playlists[library.selected]?.name ?? ''}</span>
  </div>
  {#if player.station}
    <div class="on-air scroll">
      <b>{player.station.frequency}</b>
      <p>This station plays non-stop from the playlist <em>{examples[player.station.playlist].name}</em>. You tune in mid-track, like real radio.</p>
      <p>Pick a playlist to get back to the track list.</p>
    </div>
  {:else}
    <div class="rows tracks scroll" aria-label="Tracks">
      {#each library.tracks as track, index}
        <button onclick={() => player.playTrack(index)} aria-pressed={player.trackIndex === index}>
          <i>{String(index + 1).padStart(2, '0')}</i>
          <span>{track.title}<small>{track.artist}</small></span>
          <time datetime={`PT${track.duration}S`}>{formatTime(track.duration)}</time>
        </button>
      {:else}
        <p role="status">{library.status}</p>
      {/each}
    </div>
  {/if}
</aside>

<style>
  .library { grid-area: lib; display: flex; flex-direction: column; gap: 12px; padding: 0 12px 12px; overflow: hidden; }
  .heading { display: flex; align-items: stretch; justify-content: space-between; background: var(--ink); color: var(--onink); font-weight: 500; margin: 0 -12px; flex: none; }
  .heading span { padding: 8px 12px; }
  .heading button { width: 34px; display: grid; place-items: center; font-size: 14px; transition: transform .15s var(--spring); }
  .heading button:hover { background: color-mix(in srgb, var(--onink) 15%, transparent); }
  .heading button:active { transform: scale(.8); }
  .library { --tab-padding: 8px 12px; }
  .sources, .tracks, .on-air { min-height: 0; border: 1px solid var(--text); }
  .sources { height: 180px; flex: none; overflow: clip; }
  .source-track { display: flex; width: 200%; height: 100%; transition: transform .42s cubic-bezier(.25, 1, .35, 1); }
  .source-track > * { width: 50%; visibility: hidden; transition: visibility 0s .4s; }
  .source-track .playlists, .radio .source-track .stations { visibility: visible; transition-delay: 0s; }
  .radio .source-track { transform: translateX(-50%); }
  .radio .source-track .playlists { visibility: hidden; transition-delay: .4s; }
  .tracks, .on-air { flex: 1; }
  .stations { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 1fr; gap: 8px; padding: 10px; }
  .stations button { border: 1px solid var(--ink); padding: 4px; display: flex; flex-direction: column; justify-content: center; align-items: center; color: var(--ink); transition: transform .15s var(--spring), background .12s; }
  .stations b { display: block; font: 700 24px/1 var(--display-font); }
  .stations span { font-size: 10.5px; }
  .stations button:hover { transform: translateY(-3px); }
  .stations button:active { transform: translateY(2px); }
  .stations button[aria-pressed='true'] { background: var(--hot); border-color: var(--hot); color: var(--onhot); }
  .radio .stations button { animation: fall .45s var(--spring) both; animation-delay: calc(var(--index) * 50ms); }
  @keyframes fall { from { translate: 0 -14px; opacity: 0; } }
  .on-air { padding: 14px 12px; animation: rise .45s cubic-bezier(.2, 1.3, .4, 1); }
  @keyframes rise { from { transform: translateY(10px); opacity: 0; } }
  .on-air b { display: block; font: 800 46px/1 var(--display-font); color: var(--ink); }
  .on-air p { margin-top: 10px; color: var(--soft); max-width: 30ch; }
  .on-air em { font-style: normal; color: var(--text); }
  .tracks p { padding: 6px 12px; color: var(--soft); }
  .rows button { display: grid; width: 100%; gap: 8px; align-items: baseline; padding: 6px 12px; border-top: 1px dotted var(--rule); }
  .rows button:first-child { border-top: 0; }
  .rows button:hover { background: color-mix(in srgb, var(--ink) 10%, transparent); }
  .rows button[aria-pressed='true'] { background: var(--ink); color: var(--onink); }
  .playlists button { grid-template-columns: minmax(0, 1fr) auto; }
  .tracks button { grid-template-columns: 22px minmax(0, 1fr) auto; }
  .rows i { font-style: normal; color: var(--soft); }
  .rows small { display: block; font-size: 10.5px; color: var(--soft); }
  .rows [aria-pressed='true'] :is(i, small) { color: inherit; opacity: .75; }
  .rows span, .caption span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .caption { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin: 2px 0 -6px; flex: none; }
  .caption b { font: 700 14px/1.2 var(--display-font); }
  .caption span { color: var(--soft); }
  .rail { display: none; width: 100%; height: 100%; flex-direction: column; align-items: center; gap: 12px; padding: 12px 0; color: var(--ink); }
  .rail span { writing-mode: vertical-rl; transform: rotate(180deg); font-weight: 500; white-space: nowrap; }
  .rail em { font-style: normal; color: var(--soft); }

  @media (min-width: 901px) {
    .library.collapsed { padding: 0; }
    .collapsed > :not(.rail) { display: none; }
    .collapsed .rail { display: flex; }
  }
  @media (max-width: 900px) {
    .library { overflow: auto; padding-top: 12px; }
    .heading { display: none; }
    .sources { height: 232px; }
    .tracks, .on-air { flex: none; }
    .tracks p { padding: 6px 12px; color: var(--soft); }
  .rows button { padding: 10px 12px; }
    .caption { margin-top: 6px; }
  }
</style>
