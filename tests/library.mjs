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
