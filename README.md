# cliverafiq.github.io

Clive Rafiq's portfolio. Ten jumper wires and two LEDs spell the name on a breadboard, then unplug and reshape into a drawing for each project as you scroll. Static Astro site, deployed to GitHub Pages.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
```

Node 22.12 or newer.

## Test it

```bash
npm test           # unit and component tests
npm run test:site  # builds the site, then checks the built output
```

## How it works

- `src/data/` holds the words: `profile.ts`, `projects.ts` in page order, and `headings.ts`, how far each heading stretches to fill the window.
- `src/wires/scenes/` holds one drawing per section. A drawing is a function that places ten wires of 72 nodes and two lights for a given time and scroll position.
- `src/wires/rig.ts` blends two drawings by scroll and moves the wires on springs. `src/wires/view.ts` draws them with three.js on a clear canvas, so their shadows fall on the page.
- `src/scripts/stage.ts` ties the drawings to the page, and `src/scripts/controls.ts` runs the buttons and readouts.
- With reduced motion, without WebGL or without JavaScript, the page shows stills that `src/components/Drawing.astro` makes from the same drawings at build time.

## Add a project

1. Write its drawing in `src/wires/scenes/` and register it in `src/wires/scenes/index.ts`, in page order.
2. Give it a color in `src/styles/tokens.ts`, words in `src/data/projects.ts` and a heading fit in `src/data/headings.ts`.
3. Add a `<Section>` for it in `src/pages/index.astro`, then run `npm test`.

The rocket flight in `src/data/flight.json` comes from the club's public logs at https://github.com/SEDS-RD-ASU/flight_data.

## Preview it as one file

```bash
npm run build && npm run preview:file   # writes preview/index.html
```

`public/og.png`, the link-preview image, is a 1200 by 630 screenshot of the top of the page.

## Deploy

Push to `main`. The workflow in `.github/workflows/deploy.yml` runs the tests, builds the site, and publishes it to https://cliverafiq.github.io. In the repository settings, Pages must use GitHub Actions as its source.

Earlier designs are in `docs/superpowers/`.
