<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./atelier-wall-brand/assets/atelier-primary-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./atelier-wall-brand/assets/atelier-primary-light.svg" />
    <img alt="Atelier · Wall" src="./atelier-wall-brand/assets/atelier-primary-dark.svg" width="320" />
  </picture>
</p>

# Atelier · Wall

Local-first infinite spatial canvas workspace for visual notes, task lists, design specimens, freehand sketching, and keyboard handwritten text. Everything persists locally in browser IndexedDB (`dexie`) with bundled fonts and zero backend requirements.

## Repository Contents

| Directory | Description |
| :--- | :--- |
| [`./atelier-wall`](./atelier-wall) | React 19 + TypeScript + Vite web application ([App README](./atelier-wall/README.md)) |
| [`./atelier-wall-brand`](./atelier-wall-brand) | Brand identity pack (vector marks, app icons, social banner, and [Brand Guidelines](./atelier-wall-brand/index.html)) |

## Key Features

- **Multi-Wall Workspaces:** Create, duplicate, rename, search, and switch between isolated boards persisted in IndexedDB, with synchronous `localStorage` reload checkpointing.
- **Spatial Cards & Connectors:** Note cards (Markdown formatting + preview), Task Checklists (filter tabs & progress bar), Specimen Cards (layout/typography/border inspector), Image cards (paste/upload + lightbox), Link cards, Group Zones, and curved/orthogonal/straight connectors.
- **Freehand Vector Drawing:** Pen, Pencil, Marker, Highlighter, Precision/Stroke Eraser, and Lasso transform with stylus pressure/tilt, palm rejection, saved pen presets, and an HSV color wheel.
- **Handwritten Text Tool:** Keyboard-typed text rendered directly on the canvas with five self-hosted handwriting font styles (`Neat`, `Casual`, `Cursive`, `Print`, `Elegant`), organic baseline variation, rotation, and alignment controls.
- **Adaptive Surfaces & Liquid Glass:** Cutting-mat, blueprint, matrix, dot-grid, minimal paper, custom color, and custom image backgrounds with automatic UI contrast adaptation plus a monochrome Liquid Glass Appearance Studio (`Frosted`, `Clear`, `Smoked`, `Solid`).
- **Portability:** Export boards as portable SVG blueprints (with embedded fonts), high-DPI PNG images, or v3 multi-wall JSON backups.

## Quick Start

Requires **Node.js `20+`** and **`npm`**. Zero `.env` files or API keys are needed.

```bash
cd atelier-wall
npm install
npm run dev
```

Open `http://localhost:5173/` locally, or inspect available scripts:

- `npm run lint` — run `oxlint` checks
- `npx tsc --noEmit` — run TypeScript typechecking
- `npm run build` — build production static bundle into `atelier-wall/dist/`
- `npm run preview` — preview the production build locally

## License & Attribution

- Bundled libraries and fonts use `MIT`, `ISC`, `Apache-2.0`, and `OFL-1.1` licenses (details in [`atelier-wall/README.md`](./atelier-wall/README.md)).
- No repository `LICENSE` file is currently included; add one before distributing or accepting external contributions.
