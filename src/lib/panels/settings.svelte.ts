const examples = [
  { path: 'Music/FLAC', files: 1204 },
  { path: 'Music/Vinyl rips', files: 318 },
  { path: 'Downloads/Bandcamp', files: 96 }
];

export function createDemoSettings() {
  let folders = $state<{ id: number; path: string; files: number }[]>([]);
  let nextId = 0;

  return {
    get folders() { return folders; },
    addFolder() {
      folders.push({ id: nextId++, ...examples[folders.length % examples.length] });
    },
    removeFolder(id: number) {
      folders = folders.filter((folder) => folder.id !== id);
    }
  };
}
