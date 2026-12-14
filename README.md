<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./atelier-wall-brand/assets/atelier-primary-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./atelier-wall-brand/assets/atelier-primary-light.svg" />
    <img alt="Atelier · Wall" src="./atelier-wall-brand/assets/atelier-primary-dark.svg" width="320" />
  </picture>
</p>

# Atelier · Wall

Local-first infinite spatial canvas workspace for visual notes, task lists, design specimens, freehand sketching, and keyboard handwritten text. Everything persists locally in IndexedDB (`dexie`) with bundled fonts and zero backend requirements.

## Use Online or Download Apps (No Code Required)

- **Live Web App (GitHub Pages):** Open directly in your browser at **https://vinayakkumarr.github.io/atelier-wall-studio/** *(deployed via [`.github/workflows/pages.yml`](./.github/workflows/pages.yml))*
- **Windows (x64) & Android Installers:** Download `Atelier-Wall-Setup-<version>.exe`, `Atelier-Wall-Portable-<version>.exe`, or `Atelier-Wall-<version>-debug.apk` directly from [**GitHub Releases**](https://github.com/vinayakkumarr/atelier-wall-studio/releases/latest) *(built via [`.github/workflows/release.yml`](./.github/workflows/release.yml))*

## Repository Contents

| Directory | Description |
| :--- | :--- |
| [`./atelier-wall`](./atelier-wall) | React 19 + TypeScript + Vite web workspace ([Web README](./atelier-wall/README.md)) |
| [`./atelier-wall-apps`](./atelier-wall-apps) | Windows (Electron) & Android (Capacitor) packaging wrappers ([Apps README](./atelier-wall-apps/README.md)) |
| [`./atelier-wall-brand`](./atelier-wall-brand) | Brand identity pack (vector marks, app icons, social banner, and [Brand Guidelines](./atelier-wall-brand/index.html)) |

## Key Features

- **Multi-Wall Workspaces:** Create, duplicate, rename, search, and switch between isolated boards persisted in IndexedDB, with synchronous `localStorage` reload checkpointing.
- **Spatial Cards & Connectors:** Note cards (Markdown formatting + preview), Task Checklists (filter tabs & progress bar), Specimen Cards (layout/typography/border inspector), Image cards (paste/upload + lightbox), Link cards, Group Zones, and curved/orthogonal/straight connectors.
- **Freehand Vector Drawing:** Pen, Pencil, Marker, Highlighter, Precision/Stroke Eraser, and Lasso transform with stylus pressure/tilt, palm rejection, saved pen presets, and an HSV color wheel.
- **Handwritten Text Tool:** Keyboard-typed text rendered directly on the canvas with five self-hosted handwriting font styles (`Neat`, `Casual`, `Cursive`, `Print`, `Elegant`), organic baseline variation, rotation, and alignment controls.
- **Adaptive Surfaces & Liquid Glass:** Cutting-mat, blueprint, matrix, dot-grid, minimal paper, custom color, and custom image backgrounds with automatic UI contrast adaptation plus a monochrome Liquid Glass Appearance Studio (`Frosted`, `Clear`, `Smoked`, `Solid`).
- **Portability:** Export boards as portable SVG blueprints (with embedded fonts), high-DPI PNG images, individual specimen assets, or v3 multi-wall JSON backups—across Web, Windows Desktop (Electron), and Android (Capacitor).

## Quick Start

Requires **Node.js `20+`** and **`npm`** for web builds, or **Node.js `24+`** + **JDK `21+`** & **Android SDK Platform `37`** when building desktop/Android packages locally. Zero `.env` files or API keys are needed.

```bash
# Web app
cd atelier-wall
npm install
npm run dev
```

Additional commands:

- **Web (`./atelier-wall`):** `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run preview`
- **Desktop & Android (`./atelier-wall-apps`):** `npm install`, then `npm run electron:dev`, `npm run electron:build` (outputs `.exe` into `atelier-wall-apps/release/`), `npm run android:sync`, or `npm run android:apk` (outputs `.apk` into `atelier-wall-apps/release/`)

## License & Attribution

- Bundled libraries and fonts use `MIT`, `ISC`, `Apache-2.0`, and `OFL-1.1` licenses (details in [`atelier-wall/README.md`](./atelier-wall/README.md)).
- No repository `LICENSE` file is currently included; add one before distributing or accepting external contributions.
