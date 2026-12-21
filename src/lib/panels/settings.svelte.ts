const examples = [
  { path: 'Music/FLAC', files: 1204 },
  { path: 'Music/Vinyl rips', files: 318 },
  { path: 'Downloads/Bandcamp', files: 96 }
];

export function createDemoSettings() {
  let connection = $state<'idle' | 'connecting' | 'connected'>('idle');
  let folders = $state<{ id: number; path: string; files: number }[]>([]);
  let nextId = 0;

  $effect(() => {
    if (connection !== 'connecting') return;
    const timeout = setTimeout(() => { connection = 'connected'; }, 900);
    return () => clearTimeout(timeout);
  });

  return {
    get connection() { return connection; },
    get folders() { return folders; },
    connect() { connection = 'connecting'; },
    addFolder() {
      folders.push({ id: nextId++, ...examples[folders.length % examples.length] });
    },
    removeFolder(id: number) {
      folders = folders.filter((folder) => folder.id !== id);
    }
  };
}
