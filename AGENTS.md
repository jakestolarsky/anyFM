# anyFM – instructions for agents

A music player for a self-hosted Navidrome server that layers **scenes** over the music: effect presets that imitate a place or a mood. Self-hosted in Docker, used as a PWA.

Everything in this repository is in English: interface text, code, comments, file and folder names, documents and commit messages. The wordmark is written `anyFM`. Use lowercase `anyfm` only where a name must be lowercase (package name, Docker image, URLs).

## Read first

| File | What for |
|---|---|
| `plan.md` | What we are building, the architecture, the audio engine, stages with "done when…" conditions. |
| `design.md` | Rules for look and motion: colors, type, components, animations. |
| `reference/index.html` | A working mockup of the whole interface. Open it in a browser. This is the reference you compare your work against. |

Order of authority when they conflict: the owner's instruction, then the reference, then `design.md`, then `plan.md`.

## Repository status

Stages 0–8 are complete. The responsive interface loads real Navidrome playlists, tracks and dithered covers through server routes. If all playlists are empty or absent, the library also shows All tracks. Without server credentials it uses demo data. The player streams original files with byte ranges, exposes Media Session controls and displays cached FFmpeg waveforms. Radio and local folders are simulated. Stage 3 has live Web Audio filters, stereo convolution reverb, feedback delay, scene blending and master volume. Browser signal and playback checks pass. The owner accepted current iPhone playback and deferred further lock-screen work. Stage 4 adds linked tape speed, independent SoundTouch pitch correction on HTTPS or localhost, and wobble. Stage 5 adds twelve mixable ambience layers, including lazily decoded recordings and generated crackle and noise, with sound credits in Settings. Stage 6 connects live scene parameters to the cover raster, including linked tape controls and layered ambience. Stage 7 restores appearance and collapsed side panels from browser storage and saves verified Navidrome settings on the server. Stage 8 adds standalone PWA metadata and an offline interface cache. Media and library requests require a connection. Stage 9 adds a registry-backed Arcane Compose project, a persistent data volume, and tagged multi-platform releases to GHCR. Docker playback and configuration persistence have been tested locally. Deployment on the homelab still needs verification.

When you finish a stage, update this section: which stage is done and what actually exists.

The `drafts/` and `moodboard/` folders, if still present, are working material from before the direction was chosen. They are in Polish and are not part of the project. Do not use them.

## Map (target)

```
plan.md  design.md  AGENTS.md
reference/          the reference mockup and its fonts; read-only
src/
  lib/
    server/         Navidrome client, config, waveform; runs only on the server
    audio/          Web Audio engine: chain, reverb, delay, pitch, ambience
    scenes/         presets as data, types, unit conversions, scene state
    cover/          cover dithering
    theme/          palettes and deriving color variables
    player/         player state, Media Session
    ui/             small pieces: Knob, Switch, Segmented, SlideTabs, Mark
    panels/         TopBar, Library, Deck, ScenePanel, Settings
  routes/           the page and the /api/… routes
  service-worker/
static/ambient/     ambient sound loops and credits.json
Dockerfile  compose.yaml
```

Where to find things in the reference (`reference/index.html` is a single file):

- the `<style>` block: all CSS, grouped by panel with comments;
- `PRESETS`, `DEF`, `AMB`: scene data and the list of ambient sounds;
- `eff()`: what actually plays once switches and the scene amount are applied;
- `shade()` and `cover`: cover dithering and how it follows the parameters;
- `PAL`, `applyPal()`: palettes and deriving variables;
- `update()`: how state reaches the screen.

## Stack

SvelteKit 3, Svelte 5 with runes, TypeScript, `adapter-node`, Node 22.17 or newer. No component libraries and no Tailwind.

**SvelteKit 3 was released on October 1, 2026. Your knowledge and most tutorials cover version 2.** Before writing configuration, an import or a route, check the official documentation:

- https://svelte.dev/docs/kit/migrating-to-sveltekit-3
- https://svelte.dev/docs/kit/adapter-node

Most common mistakes:

| Old (does not work) | Now |
|---|---|
| `svelte.config.js` | options in the `sveltekit()` plugin in `vite.config.js` |
| `$lib/foo` | `#lib/foo.js` (with the extension; `#lib` declared in `package.json`) |
| `$env/static/private` and friends | `$app/env/private`, `$app/env/public` |
| `$app/stores`, `$page` | `$app/state`, `page` |
| `$service-worker` | `$app/manifest`, `$app/service-worker` |

## Commands

```
npm ci             install the locked dependencies
npm run dev        development server
npm run check      types and Svelte checks
npm run build      production build
node build         run the build
```

## Rules

**Design**

- Follow `design.md`. In components use only the color variables, never literal values.
- Do not change `reference/index.html`.
- A visual change that is not in the reference needs the owner's approval. Once approved, update `design.md` in the same change.

**Code**

- Identifiers, comments and interface text are in English.
- State lives in `.svelte.ts` modules with runes. No external state libraries.
- Presets and the list of ambient sounds are data (`presets.json`), not code. The audio engine does not know scene names.
- Unit formulas (Hz, seconds, semitones) live in one module, used by both the audio and the readouts.
- Add a dependency only if the plan names it or you have justified it to the owner.

**Audio**

- Start the `AudioContext` only after the first click.
- Change parameters with `setTargetAtTime` or ramps, never a jump. A preset change takes 0.5 s.
- Music must go through `/api/stream/[id]` on the same origin. Otherwise Web Audio silences it.

**Security**

- The Navidrome password never reaches the browser: not in a response, not in logs, not in client-side code.
- Import code from `src/lib/server/` only in server routes.
- Do not commit secrets. Use environment variables and `/data/config.json` in the volume.

**Ambient sounds**

- Every file in `static/ambient/` has an entry in `credits.json`: author, source, license.
- Do not put files under the Pixabay license in a public repository.

## How to check your work

An interface change is done only after you have looked at it next to the reference:

1. Open `reference/index.html` and the app at the same window size.
2. Compare in the light and dark themes.
3. Compare at three sizes: 1280 × 800, 390 × 780, 340 × 440 (mini mode).
4. Click through what you changed and check the animations against the table in `design.md`.

An audio change is done when it meets the "done when…" condition of its stage in `plan.md`. If you cannot listen to or run something, say so plainly instead of assuming it works.

Before handing over: `npm run check` and `npm run build` with no errors.

## Working in stages

- Do the stages in the order of the plan. Do not start the next one until the previous one meets its condition.
- One stage is one or a few small changes, each of which runs.
- If the plan turns out wrong or outdated, fix `plan.md` in the same change and say what and why.
- The open questions in section 10 of the plan are for the owner to decide. Do not choose for them.
