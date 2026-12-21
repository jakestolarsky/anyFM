import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'http://localhost:5173';
async function get(path) {
  const response = await fetch(new URL('/api/' + path, base));
  assert.equal(response.status, 200);
  return response;
}

const { playlists, songs = [] } = await (await get('playlists')).json();
assert.ok(Array.isArray(playlists), 'Configure Navidrome before running this check.');
const playlist = playlists.find((item) => item.count) ?? playlists[0];
let tracks = songs;
if (playlist) {
  const entries = await (await get('playlists/' + encodeURIComponent(playlist.id))).json();
  assert.equal(entries.length, playlist.count);
  if (entries.length) tracks = entries;
}
assert.ok(tracks.length, 'Expected a library with music.');
for (const track of tracks) {
  assert.ok(track.id && track.title);
  assert.ok(Number.isFinite(track.duration) && track.duration >= 0);
  assert.ok(!('path' in track));
}
const cover = tracks.find((track) => track.coverArt);
assert.ok(cover, 'Expected at least one album cover.');
const image = await get('cover/' + encodeURIComponent(cover.coverArt));
assert.match(image.headers.get('content-type'), /^image\//);
assert.ok((await image.arrayBuffer()).byteLength);
console.log('Library and cover checks passed.');

const id = encodeURIComponent(tracks[0].id);
async function range(start) {
  const end = start + 63;
  const response = await fetch(new URL('api/stream/' + id, base), {
    headers: { Range: 'bytes=' + start + '-' + end }
  });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('accept-ranges'), 'bytes');
  assert.equal(response.headers.get('content-length'), '64');
  assert.ok(response.headers.get('content-type'));
  const [part, total] = response.headers.get('content-range').split('/');
  assert.equal(part, 'bytes ' + start + '-' + end);
  assert.equal((await response.arrayBuffer()).byteLength, 64);
  return Number(total);
}

const size = await range(0);
assert.equal(await range(Math.floor(size / 2)), size);
const invalid = await fetch(new URL('api/stream/' + id, base), {
  headers: { Range: 'bytes=' + size + '-' }
});
assert.equal(invalid.status, 416);
const peaks = await (await get('peaks/' + id)).json();
assert.equal(peaks.length, 200);
assert.ok(peaks.every((peak) => Number.isFinite(peak) && peak >= 0 && peak <= 1));
assert.deepEqual(await (await get('peaks/' + id)).json(), peaks);
console.log('Stream, seek and waveform checks passed.');
