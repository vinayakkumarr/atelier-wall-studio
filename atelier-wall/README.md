<p align="left">
  <img src="./public/favicon.svg" alt="Atelier · Wall Mark" width="44" height="44" />
</p>

# Atelier · Wall

Local-first infinite spatial canvas workspace for visual notes, task lists, design specimens, freehand sketching, and keyboard handwritten text. Everything persists locally in IndexedDB (`dexie`) with bundled fonts and zero backend dependencies.

*(Desktop `.exe` and Android `.apk` packaging shells live in the sibling [`../atelier-wall-apps/`](../atelier-wall-apps/) directory.)*

## Key Features

- **Multi-Wall Workspace:** Create, duplicate, rename, search, and switch between isolated boards persisted in IndexedDB, with synchronous `localStorage` crash/reload checkpointing.
- **Spatial Cards & Connectors:** Note cards (Markdown formatting + preview), Task Checklists (filtering & progress tracking), Specimen Cards (layout/typography/border inspector), Image cards (paste/upload + lightbox), Link cards, Group Zones, and orthogonal/curved/straight connectors.
- **Freehand Drawing Engine:** Vector SVG Pen, Pencil, Marker, Highlighter, Precision/Stroke Eraser, and Lasso selection/transform with stylus pressure/tilt, palm rejection, saved pen favorites, and an HSV color wheel.
- **Handwritten Text Tool:** Keyboard-typed text rendered directly on the canvas with five self-hosted handwriting families (`Neat`, `Casual`, `Cursive`, `Print`, `Elegant`), baseline/tilt variation, rotation, and alignment controls.
- **Adaptive Surfaces & Liquid Glass:** Cutting-mat, blueprint, matrix, dot-grid, minimal paper, custom hex color, and uploaded image backgrounds with automated UI contrast pairing plus a real-time monochrome Liquid Glass Appearance Studio (`Frosted`, `Clear`, `Smoked`, `Solid`).
- **Portability & Responsive Design:** Export boards as portable SVG blueprints (with embedded fonts), high-DPI PNG images, individual specimen PNG/JPG/WebP assets, or v3 multi-wall JSON backups across desktop, tablet, and mobile viewports—using native Windows file dialogs in Electron, `Documents/Atelier Wall/` + share sheet on Android, or browser downloads on the web.

## Tech Stack

- **Framework:** React 19, TypeScript, Vite 8
- **Canvas:** `@xyflow/react` v13
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Storage:** `dexie` (IndexedDB)
- **Native Bridge Hooks:** Optional runtime hooks via `@capacitor/core`, `@capacitor/app`, `@capacitor/filesystem`, `@capacitor/share`, and `window.atelierDesktop` (with browser fallback)
- **Icons & Fonts:** `lucide-react`, bundled `@fontsource/*` handwriting fonts, and local `Inter` / `JetBrains Mono` `.woff2` assets

## Project Structure

```text
atelier-wall/
├── public/                 # Favicon and web app icons
├── src/
│   ├── assets/fonts/       # Local Inter & JetBrains Mono WOFF2 files
│   ├── components/         # Toolbars, modals, canvas overlays, edges, and node types
│   ├── constants/          # Surface presets, Liquid Glass tokens, handwriting & brand geometry
│   ├── context/            # Adaptive theme, Liquid Glass, and card overlap contexts
│   ├── db/                 # Dexie IndexedDB schema, starter walls, and v3 import/export
│   ├── hooks/              # Undo/redo snapshot history, modal presence, toast queue
│   ├── types/              # Workspace, node, edge, drawing, and Electron bridge definitions
│   └── utils/              # Theme derivation, layout, SVG drawing, blueprint & export helpers
└── vite.config.ts
```

*(Sibling directories: `../atelier-wall-apps/` for Electron/Android packaging, `../atelier-wall-brand/` for standalone SVG/PNG brand assets.)*

## Getting Started

### Prerequisites

- **Node.js** `20+` and `npm`

### Environment Variables

No environment variables, API keys, or `.env` files are required. The web workspace runs strictly client-side.

### Installation & Local Development

```bash
cd atelier-wall
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173/`).

### Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server |
| `npm run lint` | Run `oxlint` static checks |
| `npx tsc --noEmit` | Run strict TypeScript typechecking |
| `npm run build` | Typecheck (`tsc -b`) and build static bundle into `dist/` |
| `npm run preview` | Serve the production `dist/` build locally |

## Deployment

`npm run build` outputs a self-contained static bundle in `dist/` (HTML, JS, CSS, and local `.woff2` fonts) deployable to Vercel, Netlify, Cloudflare Pages, or GitHub Pages. See [`../atelier-wall-apps/README.md`](../atelier-wall-apps/README.md) for desktop and Android packaging.

*(Note: Because all boards are stored locally per browser origin in IndexedDB, users transfer boards between browsers or hosts using **Board -> Export Backup (JSON)** and **Import Backup (JSON)**.)*

## Third-Party Assets & Attribution

- **Libraries:** React (`MIT`), `@xyflow/react` (`MIT`), `lucide-react` (`ISC`), `dexie` (`Apache-2.0`), Tailwind CSS & Vite (`MIT`), TypeScript (`Apache-2.0`).
- **Bundled Fonts (`OFL-1.1`):** `Inter`, `JetBrains Mono`, `Caveat`, `Kalam`, `Dancing Script`, `Patrick Hand`, `Parisienne`.
- **External Requests:** Link cards optionally fetch site favicons (`https://www.google.com/s2/favicons`) when a valid URL is entered; everything else runs offline.

## License

No repository license file (`LICENSE`) is currently included. Add an explicit license before accepting external contributions or commercial redistribution.
