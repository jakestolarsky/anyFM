import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = new URL('../static/ambient/', import.meta.url);
const credits = JSON.parse(readFileSync(new URL('credits.json', path), 'utf8'));
const { ambient } = JSON.parse(readFileSync(new URL('../src/lib/scenes/presets.json', import.meta.url), 'utf8'));
const recorded = ambient.filter(({ id }) => id !== 'noise' && id !== 'crackle').map(({ id }) => id);
assert.deepEqual(Object.keys(credits).sort(), recorded.sort());
assert.deepEqual(readdirSync(path).filter(file => file !== 'credits.json').sort(),
  Object.values(credits).map(({ file }) => file).sort());

const rate = 24000;
for (const { file, author, source, license } of Object.values(credits)) {
  assert.ok(author && source && license, file + ' is missing attribution');
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', fileURLToPath(new URL(file, path)),
    '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 8 * 1024 * 1024 });
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  const duration = samples.length / rate;
  assert.ok(duration >= 30 && duration <= 60, file + ' has an unexpected duration');
  const rms = Math.sqrt(samples.reduce((sum, value) => sum + value ** 2, 0) / samples.length);
  assert.ok(rms >= .025 && rms <= .055, file + ' has an unexpected level');
  const window = rate / 20;
  let differences = 0;
  for (let i = 1; i < window; i++) {
    differences += (samples[i] - samples[i - 1]) ** 2;
    differences += (samples.at(-i) - samples.at(-i - 1)) ** 2;
  }
  const seam = Math.abs(samples[0] - samples.at(-1));
  assert.ok(seam <= 4 * Math.sqrt(differences / (2 * (window - 1))), file + ' has a discontinuity at its seam');
}
console.log('Ambient credits, levels and loop seams passed.');
