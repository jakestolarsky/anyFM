import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { readConfig, type NavidromeConfig } from './config.js';
import { request } from './navidrome.js';

const directory = existsSync('/data') ? '/data/peaks' : '.cache/peaks';
const pending = new Map<string, Promise<number[]>>();

async function decode(id: string, config: NavidromeConfig) {
  const signal = AbortSignal.timeout(120000);
  const response = await request('stream', id, { signal, config });
  if (!response.body) throw new Error('Empty stream');
  const decoder = spawn('ffmpeg', [
    '-v', 'error', '-protocol_whitelist', 'pipe', '-i', 'pipe:0',
    '-map', '0:a:0', '-ac', '1', '-ar', '8000', '-f', 's16le', 'pipe:1'
  ], { signal, stdio: ['pipe', 'pipe', 'ignore'] });
  const result = new Promise<void>((resolve, reject) => {
    decoder.on('error', reject);
    decoder.on('close', (code) => code === 0 ? resolve() : reject(new Error('Decode failed')));
  });

  // Keep one maximum per 50 ms instead of retaining the decoded recording.
  const blocks: number[] = [];
  let maximum = 0;
  let samples = 0;
  let low: number | undefined;
  decoder.stdout.on('data', (chunk: Buffer) => {
    for (const byte of chunk) {
      if (low === undefined) { low = byte; continue; }
      const sample = low + (byte < 128 ? byte : byte - 256) * 256;
      low = undefined;
      maximum = Math.max(maximum, Math.abs(sample));
      if (++samples === 400) {
        blocks.push(maximum);
        maximum = samples = 0;
      }
    }
  });
  try {
    await Promise.all([pipeline(response.body, decoder.stdin), result]);
  } finally {
    decoder.kill();
  }
  if (samples) blocks.push(maximum);
  if (!blocks.length) throw new Error('No samples');
  return Array.from({ length: 200 }, (_, index) => {
    const start = Math.floor(index * blocks.length / 200);
    const end = Math.floor((index + 1) * blocks.length / 200);
    let peak = blocks[start];
    for (let i = start + 1; i < end; i++) peak = Math.max(peak, blocks[i]);
    return peak / 32768;
  });
}

async function load(id: string, file: string, config: NavidromeConfig): Promise<number[]> {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    const values = await decode(id, config);
    const temp = file + '.' + randomUUID();
    try {
      await mkdir(directory, { recursive: true });
      await writeFile(temp, JSON.stringify(values));
      await rename(temp, file);
    } catch {
      await rm(temp, { force: true }).catch(() => {});
    }
    return values;
  }
}

export async function peaks(id: string) {
  const config = await readConfig();
  const key = createHash('sha256').update(JSON.stringify([config.address, config.username, id])).digest('hex');
  const current = pending.get(key);
  if (current) return current;
  const job = load(id, directory + '/' + key + '.json', config).finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}
