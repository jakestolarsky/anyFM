import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createServer as reservePort } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory = await mkdtemp(join(tmpdir(), 'anyfm-settings-'));
const password = 'fixture-password';
const upstream = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const expected = createHash('md5').update(password + url.searchParams.get('s')).digest('hex');
  const valid = url.searchParams.get('u') === 'test' && url.searchParams.get('t') === expected;
  const data = valid ? { status: 'ok', playlists: { playlist: [{ id: 'list', name: 'Test', songCount: 1 }] } }
    : { status: 'failed', error: { code: 40 } };
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify({ 'subsonic-response': data }));
});
upstream.listen(0, '127.0.0.1');
await once(upstream, 'listening');
const address = 'http://127.0.0.1:' + upstream.address().port + '/music';
const endpoint = '/api/settings';
let app;

async function start() {
  const reservation = reservePort().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const port = String(reservation.address().port);
  const base = 'http://127.0.0.1:' + port;
  await new Promise((resolve) => reservation.close(resolve));
  app = spawn(process.execPath, ['build'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: port, ORIGIN: base, ANYFM_DATA_DIR: directory,
      NAVIDROME_URL: address, NAVIDROME_USER: 'env-user', NAVIDROME_PASSWORD: 'env-password' }
  });
  const [output] = await once(app.stdout, 'data', { signal: AbortSignal.timeout(10000) });
  assert.ok(output.toString().includes('Listening on ' + base));
  return base;
}

async function stop() {
  if (app && app.exitCode === null && app.signalCode === null) {
    const exited = once(app, 'exit');
    app.kill();
    await exited;
  }
}

async function settings(base, options) {
  const response = await fetch(base + endpoint, options);
  const text = await response.text();
  assert.ok(!text.includes(password) && !text.includes('env-password'));
  return [response.status, JSON.parse(text), response.headers.get('cache-control')];
}

function update(fields, origin) {
  return {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) },
    body: JSON.stringify({ address, username: 'test', ...fields })
  };
}

try {
  let base = await start();
  assert.deepEqual(await settings(base), [200, { address, username: 'env-user', hasPassword: true }, 'no-store']);
  assert.equal((await settings(base, update({ password }, 'http://another.example')))[0], 403);
  assert.equal((await settings(base, update({ password: '' }, base)))[0], 400);
  assert.equal((await settings(base, update({ password: 'wrong' }, base)))[0], 502);
  await assert.rejects(stat(join(directory, 'config.json')), { code: 'ENOENT' });

  assert.deepEqual(await settings(base, update({ password }, base)), [200, { address, username: 'test', hasPassword: true }, 'no-store']);
  assert.equal((await settings(base, update({ address: address + '/', password: '' }, base)))[0], 200);
  assert.equal((await settings(base, update({ address: address + '/other', password: '' }, base)))[0], 400);
  assert.equal((await settings(base, update({ password: 'wrong' }, base)))[0], 502);
  const file = join(directory, 'config.json');
  assert.equal(JSON.parse(await readFile(file, 'utf8')).password, password);
  assert.equal((await stat(file)).mode & 0o777, 0o600);

  await stop();
  base = await start();
  assert.deepEqual(await settings(base), [200, { address, username: 'test', hasPassword: true }, 'no-store']);
  const response = await fetch(base + '/api/playlists');
  assert.deepEqual((await response.json()).playlists, [{ id: 'list', name: 'Test', count: 1 }]);
  console.log('Settings validation, write-only password and restart persistence passed.');
} finally {
  await stop();
  upstream.close();
  await rm(directory, { recursive: true, force: true });
}
