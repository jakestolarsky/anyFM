import { json, error } from '@sveltejs/kit';
import { readConfig } from '#lib/server/config.js';
import { metadata, tracks } from '#lib/server/navidrome.js';

export async function GET() {
  const config = await readConfig();
  if (!config.address && !config.username && !config.password) return json({ demo: true });
  const data = await metadata('getPlaylists', undefined, { config });
  const items = data.playlists?.playlist ?? [];
  if (!data.playlists || !Array.isArray(items)) error(502, 'Invalid playlist list.');
  const playlists = items.map((item) => {
    if (!item?.id || typeof item.name !== 'string') error(502, 'Invalid playlist.');
    return { id: String(item.id), name: item.name, count: Number(item.songCount) || 0 };
  });
  if (playlists.some((item) => item.count > 0)) return json({ playlists });

  // Keep empty playlists intact while making an uncurated library browsable.
  const songs = [];
  for (;;) {
    const { searchResult3 } = await metadata('search3', undefined, { offset: songs.length, config });
    const page = tracks(searchResult3?.song ?? []);
    if (!page.length || page[0].id === songs[0]?.id) break;
    songs.push(...page);
    if (page.length < 500) break;
  }
  return json({ playlists, songs });
}
