# WooWa

An offline-capable **Wuthering Waves** community archive, Resonator build & Concerto rotation planner, game compendium, world/endgame archive, and 16-region interactive **Solaris-3** map built as a local-first React SPA.

`React 19` · `TypeScript` · `Vite 8` · `Tailwind CSS v4` · `React Router 7` · `Dexie (IndexedDB)` · `Leaflet` · `Paper Shaders`

---

## What's Inside

### Resonators (`/resonators`, `/resonators/:slug`)
- **Complete Roster (Release + Beta):** Search and filter all synced Resonators by Attribute, Weapon Type, and Quality, with `BETA` tagging for upcoming characters.
- **Character Showcase Carousel:** Non-auto-scrolling looping gallery starting with Encore's Portrait card, followed by Full Body artwork and Outfits.
- **Leveling & Forte Calculators:**
  - Interactive **Lv. 1–90** slider with 2-column stats, Forte Stat Bonus Nodes, and exact EXP Potion, Shell Credit, and Ascension material requirements placed right beneath stats.
  - Per-skill **Lv. 1–10** sliders with scaling multipliers, Forte mechanics diagrams (`.webp`), Inherent Skills, all Resonance Chains, and per-level upgrade materials.
- **Dossier, Outfits & Builds:** Full-width full-body Outfits, Evaluation & Overclock Reports, Character Stories, Voice Lines, Cherished Items, custom Echo (`4-3-3-1-1` / `4-4-1-1-1`) build presets, 3-Resonator Concerto rotation timelines, and stateless URL sharing (`?share=b.*` / `?share=r.*`).

### Compendium (`/compendium`)
- **Weapons:** Lv. 1–90 ATK/substat scaling, passive formatting, upgrade materials, and lore (paginated 100/page).
- **Echoes:** Cost filters `(4)(3)(1)`, Sonata Set filter, **2★–5★** rarity scaling slider, Echo skills, max main stats, and substat roll ranges.
- **Sonata Sets:** 2-Piece and 5-Piece bonuses with Echo grids — sticky right panel on desktop and expandable inline accordions on mobile.
- **Monsters:** **Lv. 1–120** stat curve slider (default Lv. 90), Vibration & Rage values, Attribute Resistances, Phantom stat inheritance, and Codex lore.
- **Items:** 2,500+ categorized materials, consumables, Echoes, and quest items with acquisition sources and centered inspection modals.
- **Responsive Detail UX:** Desktop detail panes scroll independently while browsing the grid; mobile selections open in a LIFO history-aware modal stack (Back/Escape closes one layer at a time).

### World & Endgame Archive (`/archive`)
- **Endgame Modes:** **Tower of Adversity** seasons (`/archive/toa/:seasonId`), **Whimpering Wastes** seasons (`/archive/whiwa/:seasonId`), **Doubled Pawns Matrix** cycles (`/archive/dpmatrix/:season`), and **Fantasies of the Thousand Gateways** cycles + Dreamscape Buff Pool (`/archive/fotg/:id`).
- **World & Lore:** **Exploration Area** field reports (`/archive/areas/:id`), **Achievements** by category with rewards (`/archive/achievements/:categoryId`), **Story Quest** dialogue transcripts (`/archive/stories/:storyId`), **WavesLine Communicator** threads, **Information**, **Loading Screens** gallery, **Glossary Terms**, **Sigils & Namecards**, and **Player Titles** (`/archive/entries/:kind`).

### Interactive Solaris-3 Map (`/map`)
- **16 Region & Sub-Zone Maps:** Tile pyramids across Huanglong & Mt. Firmament, Black Shores — Tethys' Deep, Rinascita, Vault Underground, Beohr Waters, Avinoleum, Riccioli Islands, Septimont, Fabricatorium of the Deep, Sanguis Plateaus, Chronorift Metropolis, Lahai-Roi, Roya Frostlands, Dimmr Plains, Mengzhou: Land of Xuanfang, and Simulacrum Nexus of Mengzhou.
- **Categorized Real-Icon Pins:** Toggle marker categories with live collected counters persisted in IndexedDB.
- **Route Mode:** Plot multi-waypoint farming routes directly on the map and save, hide, or delete routes locally.
- **Desktop & Mobile Ergonomics:** Collapsible left sidebar on desktop for a fullscreen map view; animated bottom settings drawer on mobile (closed initially with Region/Layer Map selection, closable via browser Back or Escape).

### Local-First Persistence & Settings (`/settings`)
- Automatic IndexedDB synchronization via `contentHash` checks against `public/data/v1/manifest.json`.
- Patch syncs replace only game reference tables (`resonators`, `weapons`, `echoes`, `sonataSets`, `monsters`, `items`, `worldMaps`, `mapMarkers`, `archive`, `icons`), leaving custom builds, rotations, collected pins, and farming routes untouched.
- Full JSON Export & Import (`Merge` or `Replace`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI Framework | React 19.3 + TypeScript |
| Bundler | Vite 8.4 + `@vitejs/plugin-react` |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Routing | React Router 7 |
| Local Database | Dexie.js 4 (`IndexedDB`) + `dexie-react-hooks` |
| Interactive Maps | Leaflet (`L.CRS.Simple`) |
| Visual Effects | `@paper-design/shaders-react` |
| Icons | `@phosphor-icons/react` |
| Linter | Oxlint |

---

## Getting Started

### Prerequisites
- **Node.js** `22+`
- **npm** (included with Node.js)

### Clone, Sync Data, and Start Locally

```bash
git clone https://github.com/DherylC/wuwa-guide.git
cd wuwa-guide
npm install
npm run sync:data
npm run dev
```

- `npm run sync:data` fetches Release + Beta game data and map bundles into `public/data/v1/`.
- To sync Release data only (excluding Beta entries):
  ```bash
  node scripts/sync-encore-data.ts --release-only
  ```

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run sync:data` | Sync game data (Release + Beta) and 16 world maps into `public/data/v1/` |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint across the codebase |
| `npx tsc -b --noEmit` | Run strict TypeScript checking without emitting files |

---

## Data Pipeline & Deployment

Because the Encore API does not expose browser CORS headers, the client does not fetch external APIs at runtime. Instead:

1. `scripts/sync-encore-data.ts` and `scripts/sync-world-maps.ts` pull, normalize, and write static JSON bundles to `public/data/v1/` with remote `.webp` CDN URLs (zero binary artwork mirrored in Git) and offline fallback seeds in `scripts/fallback-seed.ts`.
2. On first load (or when `manifest.json`'s `contentHash` changes), `src/db/sync.ts` hydrates Dexie (`IndexedDB`) from `/data/v1/`.

If you add `public/data/v1/` to `.gitignore` to keep the repository lightweight, configure your CI/CD or hosting platform build command to sync data before building:

```bash
npm run sync:data && npm run build
```

---

## Project Structure

```text
├── public/
│   └── data/v1/              # Synced static JSON bundles & manifest.json
├── scripts/
│   ├── sync-encore-data.ts   # Encore API v2 (Release + Beta) ingestion pipeline
│   ├── sync-world-maps.ts    # 16-region map config & marker bundle generator
│   └── fallback-seed.ts      # Offline seed data & map tile metadata
├── src/
│   ├── assets/               # Static local assets
│   ├── components/
│   │   ├── layout/           # AppShell, responsive header & navigation
│   │   └── ui/               # Reusable UI primitives, LIFO modals, badges, sliders
│   ├── data/                 # Static editorial guides & curated build presets
│   ├── db/                   # Dexie schema, sync hydration, and JSON backup import/export
│   ├── features/
│   │   ├── archive/          # Endgame cycles, exploration reports, achievements, stories, lore
│   │   ├── compendium/       # Weapons, Echoes, Sonata Sets, Monsters, and Items
│   │   ├── home/             # Landing Hero & data source credits
│   │   ├── map/              # Leaflet Solaris-3 map, categorized pins & Route Mode
│   │   ├── resonators/       # Roster, gallery carousel, level/Forte calculators, builds, rotations
│   │   └── settings/         # Sync status & local JSON backup management
│   ├── hooks/                # Responsive breakpoint, sticky rail, document meta & icon catalog hooks
│   ├── lib/                  # Pure helpers (modal stack, attributes, EXP curves, echo math, URL share codec)
│   ├── styles/               # Centralized typography definitions (Type.ts) & Tailwind v4 CSS entry
│   └── types/                # Strict TypeScript interfaces for game & user data
├── index.html
├── package.json
└── vite.config.ts
```

---

## Credits & Disclaimer

- **Frontend:** Built by **Dheryl** ([github.com/DherylC](https://github.com/DherylC))
- **Game Data & Iconography:** [Encore API (encore.moe)](https://encore.moe) · [API Scalar Docs](https://api-v2.encore.moe/_docs/scalar)
- **Interactive Map Tiles & Pin Registry:** [Wuthering.gg](https://wuthering.gg/map)
- **Game IP:** All Wuthering Waves character artwork, lore, names, and assets belong to **Kuro Games** ([wutheringwaves.kurogames.com](https://wutheringwaves.kurogames.com)). WooWa is a non-commercial community reference tool and is not affiliated with Kuro Games.
