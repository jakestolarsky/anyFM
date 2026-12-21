# anyFM

## Local development

Use Node.js 22.17 or later in the Node 22 release line, or Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Without server credentials, anyFM uses the demo library. Playback, the waveform, radio and local folders are still simulated. The [interface reference](reference/index.html) shows the design.

## Navidrome

Set these variables in the server environment or in a local, untracked `.env` file and restart the server.

```dotenv
NAVIDROME_URL=https://music.example.org
NAVIDROME_USER=your_login
NAVIDROME_PASSWORD='your_password'
```

Use the server base URL, including any path prefix, without `/rest`. Settings → Music → Refresh reloads the library using server credentials. When there are no populated playlists, All tracks shows the songs without writing to Navidrome. Keep anyFM on a trusted network or behind access control. Anyone who can reach the app can browse the configured library.

Run `node tests/library.mjs` against the development server with a populated library and cover art. Pass the server URL as an argument to check another instance.

## Production build

Run the type check and start the production build locally with these commands.

```sh
npm run check
npm run build
node --env-file-if-exists=.env build
```

The production server runs on port 3000 by default.
