# anyFM

## Local development

Use Node.js 22.17 or later in the Node 22 release line, or Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Without server credentials, anyFM uses the demo library. Choose a Navidrome track to play it. Click or drag the waveform to seek. Space toggles playback outside interactive controls. Radio and local folders are still simulated. The [interface reference](reference/index.html) shows the design.

Install FFmpeg on the server for waveforms (on macOS, run `brew install ffmpeg`). The first visit to a track decodes a separate copy of the stream in the background. The server caches only the 200 peak values in `/data/peaks` or locally in `.cache/peaks` when `/data` is absent. Playback and seeking still work without FFmpeg. The browser must support the original file format.

## Scene audio

Start a Navidrome track and select a scene. Scene amount blends the original sound with the filtered signal, reverb and delay. Set it to zero or choose No effect to hear the original. The master volume affects both paths. With Link pitch to tempo enabled, changing speed changes pitch like a tape machine. Turn the link off to change pitch and tempo independently. Pitch wobble adds a slow pitch variation. Scene amount scales all three controls. Ambience tiles layer recordings over Navidrome playback. Each tile has its own level, and Scene amount and the master volume scale the mix. Pause fades out the loops. Recordings load the first time a tile plays, and Settings → Music → Sound credits lists their sources and licenses.

Independent pitch correction loads SoundTouchJS 2.1.1 (MPL-2.0) on demand. Use HTTPS or localhost for AudioWorklet support. If the processor cannot load, playback continues with the browser’s native pitch preservation and a message in the player.

To run the offline audio checks, open the development app and enter `await import('/src/lib/audio/engine.test.ts')` in the browser console after a fresh load. The checks render test signals without playing them through the speakers. For the device check, play a track in Safari on an iPhone, select Canyon, lock the screen, and check that music and echoes continue. Check pause and resume from the lock screen, then unlock and switch to No effect.

To check the cover raster in the development app, run `await import('/src/lib/cover/dither.test.ts')` in the browser console.

Run `node tests/ambience.mjs` with FFmpeg to check that the recordings match the credits, stay within the intended level range and wrap smoothly.

## Settings

Theme mode, both theme palettes, cover color, dithering and the collapsed side panels are restored from browser storage.

## Navidrome

Set these variables in the server environment or in a local, untracked `.env` file and restart the server.

```dotenv
NAVIDROME_URL=https://music.example.org
NAVIDROME_USER=your_login
NAVIDROME_PASSWORD='your_password'
```

Use the server base URL, including any path prefix, without `/rest`. In Settings → Music → Navidrome, **Connect** checks the credentials and saves them on the server. Leave the password field empty to reuse it for the same address and username. Saved credentials take precedence over the environment variables.

The server stores the configuration in `/data/config.json` when `/data` exists and in `.data/config.json` for local runs otherwise. Set `ANYFM_DATA_DIR` to choose another writable directory. Keep anyFM on a trusted network or behind access control. Anyone who can reach the app can browse and stream the configured library and change the connection settings. When there are no populated playlists, All tracks shows the songs without writing to Navidrome.

Run `node tests/library.mjs` against the development server with a populated library, cover art and FFmpeg to check metadata, covers, byte ranges and waveforms. Pass the server URL as an argument to check another instance.

## Install anyFM

Open a production build over HTTPS. On the machine running anyFM, you can also use http://localhost:3000.

- In Chrome or Edge, choose the install icon in the address bar or use the browser’s install command.
- On iPhone, open anyFM in Safari, tap Share, choose Add to Home Screen, and enable Open as Web App.

After the first online visit, the installed app can reopen offline with its appearance settings and scene controls. Reconnect to load the library, play music and fetch artwork. Run `node tests/pwa.mjs` against the production server to check that it serves the manifest, icons and service worker.

## Deploy with Arcane

1. Create a Compose project in Arcane and paste [compose.yaml](compose.yaml). Its default image is `ghcr.io/jakestolarsky/anyfm:latest`.
2. Set `ORIGIN` in the project environment to the exact URL you open, including its scheme and any port. Set `ANYFM_PORT` if port 3000 is taken. Give containers a Navidrome address they can reach, such as a LAN address or a Docker DNS name on a shared network.
3. Deploy and connect in Settings, or supply `NAVIDROME_URL`, `NAVIDROME_USER` and `NAVIDROME_PASSWORD` through Arcane variables or secrets before deployment. Keep the project's `anyfm-data` volume across redeployments. It holds the server settings and waveform cache. The endpoint `/api/health` reports whether Navidrome is connected.
4. If GHCR denies the pull, add `ghcr.io` in Arcane's Container Registries with a GitHub username and a classic PAT with `read:packages` and access to the package. GHCR initially creates packages as private even when the source repository is public.

In Arcane, **Updates** shows when the image behind `latest` has changed. Use **Re-check Updates** on the project to check immediately. Apply the update there, or enable auto-updates for the container in the agent settings. See [Arcane’s update documentation](https://getarcane.app/docs/docker/auto-updates). Recreating the service keeps the volume. To pin or roll back, set `ANYFM_IMAGE_TAG` to a release such as `0.1.0` and redeploy.

Keep the app on your trusted network or behind access control. Use an HTTPS address for PWA installation on other devices.

### Publish a release

Create an annotated stable Git tag on the commit to release, then push it.

```sh
git tag -a v0.1.0 -m "Release v0.1.0"
git push origin refs/tags/v0.1.0
```

The [release workflow](.github/workflows/release-image.yml) builds `linux/amd64` and `linux/arm64`, publishes `ghcr.io/jakestolarsky/anyfm:0.1.0`, and creates GitHub release notes. The highest stable tag also updates `latest` so Arcane can detect the new digest. Use a new version for each release.

If an existing tag did not start a run, dispatch the release workflow without moving the tag. Run this with GitHub CLI authenticated for repository writes.

```sh
gh api repos/jakestolarsky/anyFM/dispatches --input - <<'JSON'
{"event_type":"publish-image","client_payload":{"tag":"v0.1.0"}}
JSON
```

## Production build

Run the type check and start the production build locally with these commands.

```sh
npm run check
npm run build
ORIGIN=http://localhost:3000 node --env-file-if-exists=.env build
```

The production server runs on port 3000 by default. Set `ORIGIN` to the URL users open so browser requests to save settings pass the same-origin check. Run `node tests/settings.mjs` after building to verify settings against an isolated test server.
