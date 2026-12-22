# anyFM – build plan

This plan replaces the earlier stage-1 plan. The architecture from that plan stays (SvelteKit, a proxy to Navidrome, Web Audio, Docker, Arcane). The scope changes: there is now a finished design, scenes are presets of parameters, and delay, pitch and tempo, multi-sound ambience and settings are added.

The reference for look and behavior is `reference/index.html`. It is a single HTML file with all the CSS and script (fonts sit next to it in `reference/fonts/`). Everything visible in it must look and move the same way in the app. Design rules are written down in `design.md`, and rules for working in the repository are in `AGENTS.md`.

Status as of December 21, 2026.

## 1. Decisions

| Question | Decision | Why |
|---|---|---|
| Svelte or SvelteKit? | **SvelteKit** with `adapter-node` | The app needs its own server: it talks to Navidrome, holds the password and serves music from the same origin, without which Web Audio cannot apply effects. SvelteKit gives the interface and the server in one container. Plain Svelte would need a separate backend. |
| Version | **SvelteKit 3** on Svelte 5 (runes) | SvelteKit 3 was released on October 1, 2026. A new project has nothing to migrate. |
| Music source | Navidrome through the Subsonic API | Unchanged. Local files come in a later stage. |
| Effects | Web Audio API in the browser | Unchanged. Details in section 4. |
| Cover | `<canvas>` 128 × 128, dithering computed in code | The function from the reference ports almost unchanged. |
| Hosting | One Docker container, a Compose project in Arcane | Unchanged. |
| Language | English everywhere: interface text, code, file and folder names, documents | The wordmark is written `anyFM`. Lowercase `anyfm` is used only where a name must be lowercase (package name, Docker image, URLs). |

**A note on SvelteKit 3.** Most tutorials online still describe version 2 and will not work. The differences that matter for this project:

- There is no `svelte.config.js`. Configuration, including the adapter, goes to the `sveltekit()` plugin in `vite.config.js`.
- The `$lib` alias is gone. Use `#lib`, declared in `package.json` under `imports`, and write imports with file extensions (`#lib/audio/engine.js`).
- Minimum versions: Node 22.17, TypeScript 6, Vite 8.
- Environment variables are read from `$app/env/private` and `$app/env/public`. The `$env/...` modules are deprecated.
- `$app/stores` was removed; use `$app/state`.
- Service worker: the `$service-worker` module was removed; use `$app/manifest` and `$app/service-worker`.

When in doubt, the official documentation is the source (links in section 11), not tutorials.

## 2. Architecture

```
Browser: SvelteKit interface + Web Audio + cover canvas
        │  same origin
        ▼
SvelteKit server (adapter-node, Docker container)
        │  Subsonic API; the password stays on the server
        ▼
Navidrome (separate server, e.g. http://192.168.x.x:4533)
```

### Server routes

| Route | What it does | Subsonic API |
|---|---|---|
| `GET /api/playlists` | list of playlists, plus All tracks if none contain music | `getPlaylists`, paginated `search3` for the fallback |
| `GET /api/playlists/[id]` | tracks of a playlist | `getPlaylist` |
| `GET /api/stream/[id]` | track stream with `Range` support | `stream` |
| `GET /api/cover/[id]` | cover art (small, e.g. 256 px) | `getCoverArt` |
| `GET /api/peaks/[id]` | waveform: about 200 numbers | computed from the file with `ffmpeg`, cached in `/data/peaks` |
| `GET, PUT /api/settings` | Navidrome address and username; password is write-only | stored in `/data/config.json` |
| `GET /api/health` | whether the server is up and can reach Navidrome | `ping` |

Requirements for `/api/stream/[id]`: it forwards the `Range` header, does not buffer the whole file, returns `206` with `Content-Range`, `Content-Length`, `Accept-Ranges` and `Content-Type`, and fetches the original file (`format=raw`).

**Signing in to Navidrome:** Subsonic token authentication (`u`, `t` = md5(password + salt), `s` = salt), generated on the server for every request.

### The Navidrome password

By default the credentials come from the container's environment variables. The form in Settings is a second route: it sends the data to `PUT /api/settings`, the server writes it to `/data/config.json` (a Docker volume) and uses it from then on instead of the variables. The server tests the login before saving. It only reports whether a password is set. An empty password field reuses the saved password for the same address and username. Local runs use `.data/config.json` when `/data` is absent, and `ANYFM_DATA_DIR` can override the directory.

The app has no sign-in of its own. Anyone who can open it can change these settings, so it is exposed only on the home network or through Tailscale.

## 3. Porting the design

### What ports directly from the reference

| In the reference | In the app | Notes |
|---|---|---|
| All CSS | styles in components + `app.css` for variables and scrollbars | Class names can stay. |
| `PAL`, `applyPal()` | `lib/theme/palettes.ts`, `lib/theme/theme.svelte.ts` | Three colors per palette; the other variables are derived and set on `<html>`. |
| `PRESETS`, `DEF`, `AMB` | `lib/scenes/presets.json`, `lib/scenes/types.ts` | Data, not code. The same file will later serve the iPhone version. |
| `eff()` | `lib/scenes/effective.ts` | The one place that says what actually plays: disabled modules give 0, and everything is scaled by the scene amount. Both the audio engine and the cover use it. |
| `shade()`, the cover drawing loop | `lib/cover/dither.ts` | A pure function: luminance + parameters → pixels. |
| Value conversions (Hz, seconds, semitones) | `lib/scenes/units.ts` | The same formulas drive the audio and the knob readouts. |
| The three-frame mark | `lib/ui/Mark.svelte` | SVG and the `steps(3)` animation, unchanged. |

### What is fake in the reference

- Data (playlists, tracks, stations) and the passing of time.
- The waveform (a pattern made of sines). In the app: `/api/peaks/[id]`.
- Covers (drawn in code). In the app: the image from `/api/cover/[id]` drawn into a hidden 128 × 128 canvas and converted to luminance. The image is same-origin, so reading pixels works.
- Connecting to Navidrome and adding folders in Settings.

### Components

```
AppShell            three-panel grid, collapsing to rails, mini mode
├─ TopBar           Mark, name, "playing from", theme toggle, settings gear
├─ Library          SlideTabs (Playlists / Radio), PlaylistList, StationGrid, TrackList, OnAir
├─ Deck             Cover, NowPlaying, Waveform, Transport, Volume
├─ ScenePanel       PresetPicker, MixKnob, FxBar, FxModule × 5, AmbientGrid
├─ Settings         Appearance, Music
└─ MobileTabs       Player / Scenes / Library

Shared: Knob, Switch, Segmented, SlideTabs, the .scroll class
```

`SlideTabs` is one component for both places: Playlists / Radio and the tabs on the phone. The selection sits 3 px inside the outline; the leading edge moves first and the trailing edge catches up.

`Knob` holds an invisible `<input type="range">` inside, as in the reference. That gives keyboard and screen-reader support with no extra code.

### App state

State lives in `.svelte.ts` modules with runes, with no external libraries:

- `player.svelte.ts`: track, position, playing, volume, source (playlist or station).
- `scene.svelte.ts`: selected preset, current parameters, whether modified, which modules are collapsed.
- `library.svelte.ts`: playlists and tracks fetched from the server.
- `settings.svelte.ts`: theme, palettes, dithering, cover color, collapsed panels.

`settings` and the last scene are saved in `localStorage`.

### Fonts

Archivo (variable, with a width axis) and DM Mono from the `@fontsource-variable/archivo` and `@fontsource/dm-mono` packages. The files ship with the app, so the PWA works offline.

### Project structure

```
src/
  lib/
    server/   navidrome.ts  config.ts  peaks.ts
    audio/    engine.ts  chain.ts  impulse.ts  ambient.ts  noise.ts  pitch.ts
    scenes/   presets.json  types.ts  effective.ts  units.ts  scene.svelte.ts
    cover/    dither.ts  Cover.svelte
    theme/    palettes.ts  theme.svelte.ts
    player/   player.svelte.ts  mediaSession.ts
    ui/       Knob.svelte  Switch.svelte  Segmented.svelte  SlideTabs.svelte  Mark.svelte
    panels/   TopBar.svelte  Library.svelte  Deck.svelte  ScenePanel.svelte  Settings.svelte
  routes/
    +layout.svelte  +page.svelte
    api/playlists/+server.ts  api/playlists/[id]/+server.ts
    api/stream/[id]/+server.ts  api/cover/[id]/+server.ts
    api/peaks/[id]/+server.ts  api/settings/+server.ts  api/health/+server.ts
  service-worker/index.ts
static/
  ambient/            ambient sound loops
  manifest.webmanifest, icons
Dockerfile
compose.yaml
```

## 4. Audio engine

### Chain

```
<audio>  playbackRate = tempo, preservesPitch = false
   │
MediaElementSource
   │
[Pitch]    AudioWorklet; inserted only when pitch should differ from "like tape"
   │
[Wobble]   DelayNode whose time is swayed by a slow oscillator
   │
   ├── dry path ──────────────────────────────────────────┐
   │                                                       │
   └── Filter (BiquadFilter: lowpass or highpass)         │
          ├── direct ──────────────────┐                  │
          ├── Delay: Delay ⟲ feedback ─┤                  │
          └── Reverb: pre-delay → Convolver ─┤            │
                                     wet path ────────────┤
                                                          │
Ambience: loops and noise generators → gain each → sum ───┤
                                                          ▼
                                               master gain → output
```

### Modules

| Module | How | Range (formulas from the reference) |
|---|---|---|
| **Filter** | `BiquadFilterNode`, type `lowpass` or `highpass` | low-pass: `20000 · 2^(−6.5 · f)` Hz; high-pass: `20 · 2^(7 · f)` Hz |
| **Reverb** | `ConvolverNode` with an impulse response generated in code (decaying noise), preceded by a `DelayNode` as pre-delay | length `0.2 + 3.3 · rev` s; Space `2 + 10 · rev` s |
| **Delay** | `DelayNode` + `GainNode` in a feedback loop, with a light low-pass in the loop so repeats get darker | time `60 + 740 · t` ms; feedback up to 0.9 |
| **Tempo** | `audio.playbackRate` | 0.5× to 1.5× |
| **Pitch** | linked to tempo: nothing more, because with `preservesPitch = false` slower means lower. Unlinked: an `AudioWorklet` corrects the pitch | ±12 semitones; link: `semitones = 12 · log2(tempo)` |
| **Wobble** | `DelayNode` of a few ms, time modulated by an `OscillatorNode` at about 0.5 Hz | depth 0 to about 3 ms |
| **Ambience** | looping `AudioBufferSourceNode`s (`loop = true`), each with its own `GainNode`; Crackle and Noise are generated in code | volume 0 to 1 |

### Reverb types

Each type is a different recipe for the impulse response:

- **Tiles:** short and bright, with a few distinct early reflections.
- **Hall:** medium, even decay.
- **Outdoor:** sparse, with a 60 to 120 ms pre-delay, darkened.
- **Space:** very long, heavily darkened, with a slow build-up (about 0.3 s) instead of an attack.

The impulse response is recomputed when the type or length changes, about 150 ms after the last knob movement. To avoid a click, keep two convolvers and crossfade between them over 0.5 s.

### Scene amount

- Filter, reverb and delay: a smooth crossfade between the dry and wet paths (equal-power curve).
- Tempo, pitch, wobble and ambience: the knob scales the parameter value. Tempo cannot be mixed because it lives on the `<audio>` element.

This is exactly what `eff()` does in the reference.

### Rules

- The `AudioContext` starts only after the first click.
- Audio parameters use ramps or `setTargetAtTime`. The media element’s numeric playback rate uses a timed ramp. A preset change takes 0.5 s, the same as the cover dissolve.
- Presets are data in `presets.json`. The engine does not know scene names.

### Pitch library

Two ready-made packages work as an `AudioWorklet`:

- `@soundtouchjs/audio-worklet`: its documentation describes exactly this case, tempo set on the `<audio>` element with `preservesPitch = false` and pitch corrected in the worklet. Version 2.1.1 uses MPL-2.0.
- `signalsmith-stretch`: the official WASM and AudioWorklet release of the Signalsmith Stretch library, with `rate` and `semitones` parameters.

Start with the first one because it fits the chain as is. If quality at large shifts turns out poor, try the second.

## 5. Ambient sounds

The interface has 12 tiles. Two of them need no files:

- **Noise:** a buffer of random samples, looped.
- **Crackle:** random short impulses through a filter, plus quiet noise.

The other ten are recordings. Three sources, in the order worth trying:

1. **The Blanket set.** The app's repository has a `SOUNDS_LICENSING.md` file with the author and license of each sound. From that file:

   | Tile in anyFM | Sound in Blanket | License |
   |---|---|---|
   | Rain | Rain | CC BY |
   | Storm | Storm | CC BY |
   | Wind | Wind | CC0 |
   | Waves | Waves | CC BY |
   | Stream | Stream | CC0 |
   | Birds | Birds | CC0 |
   | Summer night | Summer night | public domain |
   | Train | Train | CC BY 3.0 |
   | Crowd | Coffee Shop | public domain |
   | Campfire | Fireplace | public domain |

   CC BY requires crediting the author, so Settings gets a "Sound credits" section listing authors and licenses.

2. **Freesound** filtered to the CC0 license. Good for missing or better versions. Downloading needs an account.

3. **Moodist** and **Pixabay.** Moodist is an open-source app with over 75 sounds, partly under the Pixabay license and partly CC0. The Pixabay license allows free use but forbids distributing the sounds on their own in unchanged form. That is fine in a private app. Do not put such files in a public repository.

Requirements for a loop file: 30 to 60 s, mono or stereo, no audible seam at the end (crossfade the start into the end in Audacity if needed), and levels matched between sounds. Files go to `static/ambient/`, and their list with authors and licenses goes to `static/ambient/credits.json`.

Recordings use mono FLAC to preserve sample continuity at the loop point. A recording loads on first audible use and its decoded buffer is reused. The ambience mix follows Scene amount, master volume and music playback.

## 6. Cover

1. Draw the image from `/api/cover/[id]` on a hidden 128 × 128 canvas and store the luminance and colors of its pixels.
2. For every pixel, `dither.ts` computes a tone from the effective scene parameters and picks one of the four palette colors. Tape motion uses the same tempo and pitch calculations as the audio engine. The first echo appears even at zero feedback, and quieter ambient layers contribute to their shared texture.
3. On a preset or track change, the old and new images mix through random pixels over 0.5 s.
4. When the scene has moving components (wobble, ambience) and music is playing, the canvas refreshes about 6 times a second. Otherwise only after a change.

The "Cover color" slider and the "Cover dithering" switch work as in the reference. The canvas has 16 thousand pixels, so compute on the main thread. If it stutters on a phone, move drawing to a worker with `OffscreenCanvas`.

## 7. PWA, phone, mini mode

- `manifest.webmanifest`, icons, `display: standalone`.
- The service worker caches the prerendered player page, interface bundles, fonts and install metadata. Media, ambience recordings and API responses always come from the network.
- Media Session API: title, artist, cover, media keys.
- Installation uses HTTPS, with localhost available for local testing. The app opens offline after an online visit to the production build.
- Mini mode and the phone layout use the same CSS rules as the reference.

**Risk: iPhone.** Safari can suspend Web Audio when the screen locks. Check this early (stage 3) on a real phone. If effects go silent in the background, the iPhone gets the native version from the earlier plan (Capacitor and a Swift plugin), and the PWA is used on desktop.

## 8. Docker and Arcane

**Dockerfile** (two stages; `ffmpeg` is needed for the waveform):

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit dev
COPY --from=build /app/build ./build
ENV NODE_ENV=production
EXPOSE 3000
VOLUME /data
CMD ["node", "build"]
```

The `node:22-alpine` image must provide Node 22.17 or newer.

**compose.yaml:**

```yaml
services:
  anyfm:
    image: anyfm:latest
    build: .
    ports:
      - "3000:3000"
    environment:
      NAVIDROME_URL: http://192.168.x.x:4533
      NAVIDROME_USER: your_login
      NAVIDROME_PASSWORD: ${NAVIDROME_PASSWORD}
      ORIGIN: https://your-domain
      DATA_DIR: /data
    volumes:
      - anyfm-data:/data
    restart: unless-stopped

volumes:
  anyfm-data:
```

`ORIGIN` is the app's public address. `adapter-node` reads it at startup unless `paths.origin` is set in `vite.config.js`.

**Deploying in Arcane, two routes:**

- **A. Image from a registry.** GitHub Actions builds the image on every push and pushes it to GHCR. The Compose project in Arcane has only `image: ghcr.io/…/anyfm:latest`. Updating is "pull and redeploy". This route always works.
- **B. Building on the server.** A project in Arcane connected to the Git repository, with `build: .` in Compose. Arcane describes Git sync for projects and building images from `build` declarations, but this has not been tested here. Before relying on it, check that your version has it.

Keep the Navidrome password in Arcane variables or secrets, not in a file.

## 9. Stages

Every stage ends with something that can be checked.

| # | Stage | Done when… |
|---|---|---|
| 0 | SvelteKit 3 skeleton + `adapter-node`; the design ported to components on fake data | The app looks and moves like `reference/index.html` in both themes, on a wide screen, a phone and in mini mode. |
| 1 | Navidrome client, playlists, tracks, covers | The library shows real playlists and tracks, and the dithered cover comes from Navidrome. |
| 2 | Stream proxy, player, Media Session, waveform | A track plays, seeking to the middle works at once (`206` responses), media keys work, the waveform comes from the file. |
| 3 | Audio engine: dry and wet paths, filter, reverb, delay, presets | Every preset without pitch and ambience sounds different, knobs work live, changing presets causes no clicks. **Test on an iPhone with the screen locked.** |
| 4 | Tempo, pitch, wobble | Linked: slowing down lowers the pitch. Unlinked: pitch and tempo change separately with no audible artifacts within ±4 semitones. |
| 5 | Ambience | Twelve tiles play, several at once, loops have no seam, Settings lists the authors. |
| 6 | The cover reacts to real parameters | Moving any knob shows on the cover as in the reference. |
| 7 | Settings and persistence | Theme, palettes, dithering, cover color and collapsed panels come back after a reload. The Navidrome form saves data on the server. |
| 8 | PWA | The app installs over HTTPS and opens offline (without music). |
| 9 | Docker and Arcane | The container runs on the homelab, connects to Navidrome, and data in `/data` survives a restart. |
| 10 | Radio | A station "plays" all the time: position is computed from the clock, and you enter mid-track. |

Later: saving your own presets, local files (picking a folder works in Chrome and Edge on desktop, not in Safari on iPhone), a native iPhone version.

## 10. Open questions

- The domain and how to get HTTPS (Caddy or Tailscale).
- Whether the repository will be on GitHub. That decides route A or B in Arcane.
- Dithering off: whether scenes should change the cover in any way. Right now they do not.
- A limit on reverb length on phones. Convolution with a 12-second response may be too heavy.

## 11. Sources

- SvelteKit 3 migration guide: https://svelte.dev/docs/kit/migrating-to-sveltekit-3
- `adapter-node`: https://svelte.dev/docs/kit/adapter-node
- `@soundtouchjs/audio-worklet`: https://www.npmjs.com/package/@soundtouchjs/audio-worklet
- `signalsmith-stretch`: https://npmjs.com/package/signalsmith-stretch
- Blanket, sound licensing: https://github.com/rafaelmardojai/blanket/blob/master/SOUNDS_LICENSING.md
- Moodist: https://github.com/remvze/moodist
- Pixabay license: https://pixabay.com/service/license-summary/
- Arcane: https://github.com/getarcaneapp/arcane
