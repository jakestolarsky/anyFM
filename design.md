# anyFM – design

Rules for how the interface looks and behaves. The reference is `reference/index.html`: open it in a browser before changing anything. When this document and the reference disagree, the reference is right and the document needs fixing.

## 1. Character

A cream instrument panel divided by thin lines, like an audio plugin. One ink color, one accent, a monospace face for labels, a wide grotesque for names. The dithered cover is the only "picture" on screen. The interface should feel good to touch, like in a game: every click gets a short, springy response.

Three things always hold:

1. **Three colors.** Surface, primary, accent. Everything else is derived from them.
2. **Right angles and 1 px lines.** Only knobs are round.
3. **Motion answers an action.** Nothing animates by itself, except what shows that music is playing.

## 2. Color

### Variables

The user picks three colors. A script derives the rest and sets it on `<html>`. `mix(a, b, t)` blends RGB channels: `a + (b − a) · t`.

| Variable | Light theme | Dark theme | Used for |
|---|---|---|---|
| `--paper` | surface | surface | panel background |
| `--ink` | primary | primary | button outlines, fills, icons |
| `--hot` | accent | accent | waveform cursor, knob arc, the mark, selected palette |
| `--text` | `mix(ink, #000, .55)` | `mix(ink, #fff, .70)` | text, panel outline |
| `--soft` | `mix(text, paper, .40)` | same | secondary text |
| `--rule` | `mix(ink, paper, .62)` | `mix(ink, paper, .72)` | divider lines, slider tracks |
| `--back` | `ink` | `mix(paper, #000, .45)` | the page behind the panel |
| `--onink` | `paper` | `back` | text on an `ink` fill |
| `--onhot` | `#111` when the accent is light (`0.299R + 0.587G + 0.114B > 150`), otherwise `#fff` | same | text on the accent |

The four cover tones, darkest first:

- light: `text`, `ink`, `mix(ink, paper, .55)`, `paper`
- dark: `back`, `mix(ink, paper, .62)`, `ink`, `text`

### Palettes

| Theme | Name | Surface | Primary | Accent |
|---|---|---|---|---|
| light | Cobalt (default) | `#EAE4D0` | `#1B46C2` | `#EE3F86` |
| light | Forest | `#E9E6D2` | `#1F5A3A` | `#F07A1A` |
| light | Ink | `#EFE9DA` | `#1A1A1A` | `#F04E12` |
| light | Riso | `#F2EEE3` | `#D8351E` | `#2D5BD0` |
| light | Aged paper | `#F1E5B4` | `#3B2F8F` | `#E0452B` |
| dark | Night (default) | `#14163A` | `#8CA6FF` | `#FF5C9D` |
| dark | Terminal | `#070707` | `#FF6A2B` | `#7EE8C8` |
| dark | Moss | `#0E1A14` | `#7FD6A0` | `#F2C94C` |
| dark | Synth | `#18181B` | `#A98BFF` | `#FF7A3D` |
| dark | Graphite | `#2B2B2A` | `#E6DBAE` | `#FF5A3C` |

A new palette is three colors. Do not add separate shades to it. The accent must be clearly visible on the surface, and the primary needs a contrast with the surface of at least 4:1 (the weakest current palette, Riso, has 4.07:1).

Component code contains no literal colors. Only the variables from the table.

## 3. Type

| Role | Typeface | Settings |
|---|---|---|
| App name | Archivo | 800, 21 px, width 125%, letter-spacing −0.02 em |
| Track title | Archivo | 700, 24 px |
| Settings heading | Archivo | 800, 22 px, width 112% |
| Preset name | Archivo | 700, 15 px |
| Module name, box caption | Archivo | 700, 14 px |
| Large value (e.g. "60") | Archivo | 700, 26 px |
| Everything else | DM Mono | 400 or 500, 12 px, line-height 1.35 |
| Small captions | DM Mono | 10.5 to 11 px |

The wordmark is written **anyFM**: lowercase "any", uppercase "FM".

Labels are written in plain sentence case: "scene amount", "volume", "No effect". No all caps and no letter-spacing. Numbers carry their unit: `4 kHz`, `2.5 s`, `580 ms`, `−2 st, 0.89×`. Use a decimal point and a real minus sign.

## 4. Shape

- Corner radius 0. The only circles are knobs and the theme toggle icon.
- Panel and box outlines: 1 px in `text`. Dividers inside: 1 px in `rule`. List rows: 1 px dotted `rule`.
- A thick 3 px line appears in one place: under headings in Settings.
- The only shadow is the hard panel shadow: `6px 6px 0 rgba(0,0,0,.28)`. No soft shadows, gradients or blur.
- Padding inside panels: 12 px. Center panel: 16 to 22 px.

## 5. Layout

### Wide screen (over 900 px)

```
┌──────────────────────────────────────────────────────────────┐
│ mark  anyFM   playing from: …                   theme   gear │  50 px
├──────────────┬───────────────────────────────┬───────────────┤
│ Library      │  cover (square)               │ Scene         │
│ Playlists/   │  title, artist                │ preset ‹ › ▾  │
│ Radio        │  waveform with cursor         │ scene amount  │
│ list         │  time                         │ modules       │
│ Tracks       │  ◀  ▶  ▶|           volume    │               │
└──────────────┴───────────────────────────────┴───────────────┘
   284 px                  rest                     320 px
```

- The panel is at most 1240 × 780 px and sits in the middle of a page colored `back`, with a 24 px margin.
- The left panel chooses where the music comes from. The center only plays. The right only sets the scene. Do not mix these roles.
- Both side panels collapse to a 36 px rail with a vertical label. Keys `[` and `]`.
- Settings cover the three panels; the top bar stays. `Esc` closes them too.
- Navidrome uses the address, username and password fields in the reference. The password field stays empty when settings are restored and shows “Password is set”. Connect tests and saves the connection, with feedback next to the button.
- Sound credits appears as a collapsed disclosure below Local files in Music. It uses the same bordered group as the rest of Music and lists recording sources, authors and licenses when opened.

### Phone (up to 900 px)

The top bar, then the tabs Player / Scenes / Library, then one view at a time. The views sit side by side and slide like cards. Outside the Player tab there is a bar at the bottom with the title and a play button. Settings are a separate full screen.

### Mini mode

Turns on by itself when the window is at most 460 px wide and 600 px tall. A 340 × 440 layout: a 120 px cover with the title beside it, the waveform, transport, the scene name with arrows, and the scene amount slider. No side panels and no top bar.

## 6. Components

**Mark.** The installed app uses the stationary mark in the Night palette on an opaque background. In the top bar, the mark is a 24 px square: a solid band at the top, dithered pixels below. Accent color. Three frames swapped every 0.4 s, only while music plays. It does not rotate.

**Tab switch** (Playlists / Radio, Player / Scenes / Library). A 1 px outline; the selection is a block in the primary color, inset 3 px from the outline. On change the leading edge moves first and the trailing edge catches up. The block never leaves the outline.

**Lists.** A row: number, title with the artist underneath, duration. The selected row is filled with the primary color. The list caption ("Tracks", "On air") sits above the box, not inside it.

**Station tiles.** A 2 × 2 grid, frequency in the large grotesque, name underneath. The selected station is filled with the accent.

**Cover.** Always a square with a 1 px outline. A label in the bottom-left corner shows the scene name and percentage.

**Waveform.** Bars in `rule`, the played part in the primary color. The cursor is a 2 px vertical line with an 8 px square on top, in the accent. It glides smoothly, every frame.

**Transport.** Three square 46 px outlined buttons. Play is wider (78 px) and filled with the primary color.

**Knob.** A disc in the primary color with a pointer line, surrounded by a 270° arc: the part up to the value in the accent, the rest in `rule`. Large 92 px (scene amount), small 46 px (parameters). A bipolar knob (pitch, tempo) draws its arc from the center. An invisible `input type="range"` sits inside.

**Preset picker.** A bar: arrow, raster thumbnail with the name and a triangle, arrow. Clicking the name opens the preset list in place of the modules. Each row has a raster thumbnail, the name and the list of modules used.

**Effect module.** Header: switch, name, current value, collapse triangle. A disabled module is dimmed, but moving a knob enables it. Above the modules is an "Effects" bar with a "Collapse all" / "Expand all" button. Order: Filter, Reverb, Delay, Pitch and tempo, Ambience.

**Ambience tiles.** A 3-column grid. A 52 px square with an icon, the name and a narrow slider underneath. An active tile is filled with the primary color and its slider uses the accent.

**Switch.** A 28 × 14 px rectangle with a 10 px square inside. On: primary background, the square in the accent on the right.

**Scrollbar.** 12 px. The track is a 4 px checkerboard in `rule`, inset 4 px from the top and bottom. The thumb is a rectangle in the primary color, accent on hover.

**Icons.** Transport: solid geometric shapes on a 24 grid. Ambience: a 1.7 px stroke with square caps. Mark: pixels on a 12 grid.

## 7. Cover and dithering

The cover is 128 × 128 pixels in four tones (section 2). Dithering uses an ordered 8 × 8 Bayer matrix.

A scene does not change the cover's colors. It changes its raster, the same way it changes the sound:

| Audio parameter | What you see on the cover |
|---|---|
| Low-pass | bigger pixels |
| High-pass | only edges remain |
| Reverb | blur; Tiles add a grid, Outdoor flattens contrast, Space darkens and sprinkles "stars" |
| Delay | distinct copies of the image beside it |
| Pitch | vertical stretch |
| Tempo | horizontal stretch |
| Wobble | sway |
| Crackle, noise, campfire | grain; crackle also adds circular grooves |
| Wind, birds, summer night | drifting fog and an irregular raster |
| Crowd, train | a raster in moving clusters |
| Rain, storm | vertical streaks |
| Waves, stream | horizontal ripple |

The scene amount scales the strength of all of these. A new audio effect gets a counterpart in the raster, never its own color.

A preset or track change dissolves the image through random pixels over 0.5 s. The audio crossfade takes the same time.

Cover settings: the "Cover color" slider (0% palette tones, 100% the original colors split into the same four brightness levels) and the "Cover dithering" switch (off gives a smooth image, and scenes stop changing it).

## 8. Motion

Spring: `cubic-bezier(.3, 1.7, .5, 1)`. Use it where an element reacts to touch.

| What | How | Time |
|---|---|---|
| Pressing a button | shrink to about 0.88 or shift by 2 px, spring back | 0.15 s |
| Icon after a click (play, ambience tile, preset thumbnail) | pop from 0.4 to 1 | 0.3 to 0.4 s |
| Tab selection | leading edge 0.2 s, trailing edge 0.42 s with a 0.05 s delay | |
| Cards (Playlists / Radio, phone views) | slide, `cubic-bezier(.25, 1, .35, 1)` | 0.42 s |
| Station tiles on entry | drop in from above one by one, every 50 ms | 0.45 s |
| Preset list | rows drop in from above one by one, every 24 ms | 0.34 s |
| Collapsing a module | height, `cubic-bezier(.3, 1.2, .4, 1)` | 0.32 s |
| Collapsing a side panel | column width, `cubic-bezier(.3, 1.25, .4, 1)` | 0.38 s |
| Settings | wipe down from the top | 0.4 s |
| Scene change: description, cover label | slide in from below | 0.45 to 0.5 s |
| Cover | pixel dissolve | 0.5 s |
| Waveform cursor | moved with a transform every frame | continuous |
| Mark | three frames, `steps(3)` | 1.2 s per loop |

Rules:

- Nothing leaves its own outline. A spring may squeeze an element inward, not push it outside.
- No entrance animations on page load and no hover effects beyond a slight lift (3 to 6 px) on tiles.
- `prefers-reduced-motion` turns off all animations and transitions.

## 9. Words

The interface is in English. Short, sentence case, no exclamation marks.

- Scenes are named after places: "Bathroom at a party", "Quiet forest". The description is one sentence about what you hear.
- States: "off", "modified", "Not connected.", "Connected. 6 playlists, 243 tracks."
- A button says what it does: "Connect", "Add folder", "Restore preset", "Collapse all".
- Effect names: Filter (Low-pass, High-pass), Reverb (Tiles, Hall, Outdoor, Space), Delay (time, feedback), Pitch and tempo (pitch, tempo, wobble), Ambience.

## 10. Accessibility

- Keyboard focus: a 2 px outline in the accent, offset 2 px.
- Every icon-only button has an `aria-label`. Switches have `role="switch"`.
- Knobs and sliders are real `range` inputs, so arrow keys work.

## 11. What we do not do

- Do not add a fourth color or a "scene color".
- Do not round corners or add soft shadows.
- Do not bring in component libraries or Tailwind.
- Do not move scene selection into the center panel or playback into the side panels.
- Do not change `reference/index.html`. If the design is to change, the owner decides first, then this file and the app are updated.
