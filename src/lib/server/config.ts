import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { error } from '@sveltejs/kit';
import { ANYFM_DATA_DIR, NAVIDROME_PASSWORD, NAVIDROME_URL, NAVIDROME_USER } from '$app/env/private';

export type NavidromeConfig = { address: string; username: string; password: string };

export const dataDirectory = ANYFM_DATA_DIR || (existsSync('/data') ? '/data' : '.data');
const file = join(dataDirectory, 'config.json');

export function baseAddress(address: string) {
  const url = URL.parse(address);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) return;
  return url.origin + url.pathname.replace(/\/+$/, '');
}

export async function readConfig(): Promise<NavidromeConfig> {
  try {
    const value = JSON.parse(await readFile(file, 'utf8'));
    if (typeof value.address !== 'string' || typeof value.username !== 'string' || typeof value.password !== 'string') {
      error(500, 'Cannot read saved Navidrome settings.');
    }
    return value;
  } catch (reason) {
    if ((reason as NodeJS.ErrnoException).code !== 'ENOENT') error(500, 'Cannot read saved Navidrome settings.');
  }
  return {
    address: NAVIDROME_URL ?? '',
    username: NAVIDROME_USER ?? '',
    password: NAVIDROME_PASSWORD ?? ''
  };
}

export async function saveConfig(config: NavidromeConfig) {
  const temp = file + '.' + randomUUID();
  try {
    await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
    await writeFile(temp, JSON.stringify(config) + '\n', { flag: 'wx', mode: 0o600 });
    await rename(temp, file);
  } catch {
    await rm(temp, { force: true }).catch(() => {});
    error(500, 'Cannot save Navidrome settings.');
  }
}
