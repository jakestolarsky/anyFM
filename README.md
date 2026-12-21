# anyFM

## Local development

Use Node.js 22.17 or later in the Node 22 release line, or Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Stage 0 uses demo data for the library and radio, simulated playback, and a settings form that simulates connecting to Navidrome and adding folders. Scene controls change the cover in the desktop, phone, and mini layouts. The [interface reference](reference/index.html) shows the design.

Run the type check and start the production build locally with these commands.

```sh
npm run check
npm run build
node build
```

The production server runs on port 3000 by default.
