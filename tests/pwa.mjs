import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://localhost:3000';

async function get(path) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200, path);
  return response;
}

const html = await (await get('/')).text();
assert.match(html, /rel="manifest"[^>]+manifest\.webmanifest/);
assert.match(html, /rel="apple-touch-icon"[^>]+apple-touch-icon\.png/);
const manifestResponse = await get('/manifest.webmanifest');
assert.match(manifestResponse.headers.get('content-type'), /application\/manifest\+json/);
const manifest = await manifestResponse.json();
assert.equal(manifest.name, 'anyFM');
assert.equal(manifest.display, 'standalone');
assert.equal(new URL(manifest.start_url, manifestResponse.url).pathname, '/');
assert.equal(new URL(manifest.scope, manifestResponse.url).pathname, '/');

const icons = manifest.icons.map(({ src, sizes, purpose }) => ({ src, size: Number(sizes.split('x')[0]), purpose }));
assert.ok(icons.some(icon => icon.size === 192 && icon.purpose === 'any'));
assert.ok(icons.some(icon => icon.size === 512 && icon.purpose === 'any'));
assert.ok(icons.some(icon => icon.size === 512 && icon.purpose === 'maskable'));
icons.push({ src: 'icons/apple-touch-icon.png', size: 180 });
for (const { src, size } of icons) {
  const image = Buffer.from(await (await get('/' + src)).arrayBuffer());
  assert.equal(image.readUInt32BE(0), 0x89504e47);
  assert.equal(image.readUInt32BE(16), size);
  assert.equal(image.readUInt32BE(20), size);
}

const worker = await get('/service-worker.js');
assert.match(worker.headers.get('content-type'), /javascript/);
assert.match(await worker.text(), /anyfm-shell:/);
console.log('PWA manifest, icons and production service worker passed.');
