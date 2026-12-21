import { paletteColors, type Scheme } from './palettes.js';

type Mode = Scheme | 'auto';

export function createTheme() {
  let mode = $state<Mode>('auto');
  let systemDark = $state(false);
  const selection = $state({ light: 0, dark: 0 });
  const current = $derived(mode === 'auto' ? (systemDark ? 'dark' : 'light') : mode);
  const colors = $derived(paletteColors(current, selection[current]));

  $effect(() => {
    const preference = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => { systemDark = preference.matches; };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  });

  return {
    get current() { return current; },
    get mode() { return mode; },
    get selection() { return selection; },
    get colors() { return colors; },
    setMode(value: Mode) { mode = value; },
    setPalette(scheme: Scheme, index: number) { selection[scheme] = index; },
    toggle() { mode = current === 'dark' ? 'light' : 'dark'; }
  };
}

export type Theme = ReturnType<typeof createTheme>;
