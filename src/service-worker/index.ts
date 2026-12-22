import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { resolve } from '$app/paths';
import { self } from '$app/service-worker';

const prefix = 'anyfm-shell:' + self.registration.scope + ':';
const cacheName = prefix + version;
const home = resolve('/');
const inScope = (path: string) => new URL(path.replace(/^\//, ''), self.registration.scope).pathname;
const files = [
  home,
  ...immutable.filter(({ path }) => /\.(?:js|css|woff2?)$/.test(path) && !path.includes('/soundtouch-processor.'))
    .map(({ path }) => inScope(path)),
  ...assets.filter(({ path }) => path === 'manifest.webmanifest' || path.startsWith('icons/'))
    .map(({ path }) => inScope(path))
];
const precached = new Set<string>(files);

// Development bundles are served directly by Vite.
if (immutable.length) {
  self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(cacheName).then(cache =>
      cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))
    ));
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      }
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin ||
        request.headers.has('range') || !precached.has(url.pathname)) return;
    if (url.pathname === home && request.mode !== 'navigate') return;

    // Keep HTML and its bundles together until this worker is replaced.
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(url.pathname) ?? fetch(request);
    })());
  });
}
