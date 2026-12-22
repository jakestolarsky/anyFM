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

export function createConnectionSettings(isOpen: () => boolean, refreshLibrary: () => void) {
  const form = $state({ address: '', username: '', password: '' });
  let hasPassword = $state(false);
  let reading = $state(true);
  let saving = $state(false);
  let saved = $state(false);
  let error = $state('');
  const busy = $derived(reading || saving);

  async function load(options?: RequestInit) {
    const response = await fetch('/api/settings', options);
    const value = await response.json();
    if (!response.ok) throw new Error(value.message || 'Navidrome settings are unavailable.');
    if (options?.signal?.aborted) return;
    form.address = value.address;
    form.username = value.username;
    hasPassword = value.hasPassword;
  }

  $effect(() => {
    if (!isOpen()) return;
    const controller = new AbortController();
    reading = true;
    error = '';
    saved = false;
    void load({ signal: controller.signal }).catch((reason) => {
      if (!controller.signal.aborted) error = reason.message;
    }).finally(() => {
      if (!controller.signal.aborted) reading = false;
    });
    return () => {
      form.password = '';
      controller.abort();
    };
  });

  return {
    form,
    get hasPassword() { return hasPassword; },
    get busy() { return busy; },
    get saved() { return saved; },
    get error() { return error; },
    get progress() { return saving ? 'Connecting…' : reading ? 'Loading settings…' : ''; },
    async connect(event: SubmitEvent) {
      event.preventDefault();
      if (busy) return;
      saving = true;
      saved = false;
      error = '';
      const body = JSON.stringify(form);
      form.password = '';
      try {
        await load({ method: 'PUT', headers: { 'content-type': 'application/json' }, body });
        saved = true;
        refreshLibrary();
      } catch (reason) {
        error = reason instanceof Error ? reason.message : 'Cannot save Navidrome settings.';
      } finally {
        saving = false;
      }
    }
  };
}
