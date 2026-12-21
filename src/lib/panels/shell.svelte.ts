export type View = 'player' | 'scenes' | 'library';

export function createShell() {
  const shell = $state({
    view: 'player' as View,
    libraryMode: 'playlists' as 'playlists' | 'radio',
    libraryCollapsed: false,
    sceneCollapsed: false,
    settingsOpen: false,
    presetsOpen: false,
    dither: true,
    coverColor: 0
  });
  return shell;
}

export type Shell = ReturnType<typeof createShell>;
