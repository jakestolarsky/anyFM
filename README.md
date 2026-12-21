# anyFM

## Local development

Use Node.js 22.17 or later in the Node 22 release line, or Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The app currently serves a minimal page for checking the setup. The [interface reference](reference/index.html) shows the design for stage 0.

Run the type check and start the production build locally with these commands.

```sh
npm run check
npm run build
node build
```

The production server runs on port 3000 by default.
