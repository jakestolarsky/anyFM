import type { Shell } from './shell.svelte.js';
import type { Theme } from '#lib/theme/theme.svelte.js';
import { palettes } from '#lib/theme/palettes.js';

const key = 'anyfm.preferences';

export function persistPreferences(shell: Shell, theme: Theme) {
  let restored = $state(false);

  $effect.pre(() => {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (value) {
        if (value.mode === 'light' || value.mode === 'dark' || value.mode === 'auto') theme.setMode(value.mode);
        for (const scheme of ['light', 'dark'] as const) {
          const index = value.palettes?.[scheme];
          if (Number.isInteger(index) && index >= 0 && index < palettes[scheme].length) theme.setPalette(scheme, index);
        }
        if (typeof value.dither === 'boolean') shell.dither = value.dither;
        if (Number.isFinite(value.coverColor)) shell.coverColor = Math.min(100, Math.max(0, value.coverColor));
        if (typeof value.libraryCollapsed === 'boolean') shell.libraryCollapsed = value.libraryCollapsed;
        if (typeof value.sceneCollapsed === 'boolean') shell.sceneCollapsed = value.sceneCollapsed;
      }
    } catch {
      // Keep defaults when storage is disabled or the saved value cannot be read.
    }
    restored = true;
  });

  $effect(() => {
    if (!restored) return;
    const value = {
      mode: theme.mode,
      palettes: { light: theme.selection.light, dark: theme.selection.dark },
      dither: shell.dither,
      coverColor: shell.coverColor,
      libraryCollapsed: shell.libraryCollapsed,
      sceneCollapsed: shell.sceneCollapsed
    };
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Settings still apply for the current page when storage is unavailable.
    }
  });
}
