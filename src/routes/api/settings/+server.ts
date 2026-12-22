import { error, json } from '@sveltejs/kit';
import { baseAddress, readConfig, saveConfig, type NavidromeConfig } from '#lib/server/config.js';
import { metadata } from '#lib/server/navidrome.js';
import type { RequestHandler } from './$types';

function settings(config: NavidromeConfig) {
  return json({
    address: baseAddress(config.address) ?? '',
    username: config.username,
    hasPassword: Boolean(config.password)
  }, { headers: { 'cache-control': 'no-store' } });
}

export const GET: RequestHandler = async () => settings(await readConfig());

export const PUT: RequestHandler = async ({ request, url }) => {
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) error(403, 'Use the settings page on this server.');
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    error(415, 'Use JSON to save settings.');
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.address !== 'string' || typeof body.username !== 'string' ||
      (body.password !== undefined && typeof body.password !== 'string')) {
    error(400, 'Enter a Navidrome address and username.');
  }
  const address = baseAddress(body.address.trim());
  const username = body.username.trim();
  if (!address) error(400, 'Enter an HTTP or HTTPS Navidrome address.');
  if (!username) error(400, 'Enter your Navidrome username.');

  let password = body.password;
  if (!password) {
    const current = await readConfig();
    if (address !== baseAddress(current.address) || username !== current.username || !current.password) {
      error(400, 'Enter the password for this Navidrome account.');
    }
    password = current.password;
  }

  const config = { address, username, password };
  await metadata('ping', undefined, { config });
  await saveConfig(config);
  return settings(config);
};
