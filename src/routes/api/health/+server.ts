import { readConfig } from '#lib/server/config.js';
import { metadata } from '#lib/server/navidrome.js';

export async function GET() {
  let navidrome = 'unreachable';
  try {
    const config = await readConfig();
    if (!config.address && !config.username && !config.password) navidrome = 'unconfigured';
    else {
      await metadata('ping', undefined, { config });
      navidrome = 'connected';
    }
  } catch {
    // The app can still serve Settings when Navidrome is unreachable.
  }
  return Response.json({ status: 'ok', navidrome }, { headers: { 'cache-control': 'no-store' } });
}
