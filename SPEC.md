# Spec: WuWa Codex — V1

## Objective
Build **WuWa Codex**, a public, offline-capable Wuthering Waves community guide, build/rotation planner, and interactive Solaris-3 map SPA. Players can browse normalized datamined game data synced from `api-v2.encore.moe`, read curated flagship Resonator guides (builds, tips, Concerto rotations), inspect weapon refinements (`R1–R5`) and Forte multipliers (`Lv. 1–10`), track Solaris-3 exploration pins and farming routes, and share custom builds or rotations via stateless URLs (`?share=...`) with zero backend.

## Tech Stack
- **Framework:** React `19.3.1`, TypeScript (`~7.0.2`, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Routing:** `react-router` (client SPA routing + dynamic document meta tags)
- **Bundler & Styling:** Vite `8.4.0`, Tailwind CSS v4 (`@tailwindcss/vite` `4.3.5`)
- **UI & Visuals:** `@phosphor-icons/react` `2.1.10`, `@paper-design/shaders-react` `0.0.84`
- **Local Persistence:** `dexie` `4.4.7`, `dexie-react-hooks` `4.4.0`
- **Interactive Map:** `leaflet` `1.9.4` (`@types/leaflet` `1.9.23`)
- **Linting:** `oxlint` `1.94.0`

## Commands
- Sync game data: `npm run sync:data` (`node scripts/sync-encore-data.ts`, optional `--beta`)
- Type-check: `npx tsc --noEmit`
- Lint: `npm run lint`
- Build: `npm run build` (`tsc -b && vite build`)
- Dev server: `npm run dev`
- Preview production build: `npm run preview`

## Project Structure
```text
docs/intent/wuwa-codex.md      → Confirmed Statement of Intent
SPEC.md                        → Living V1 technical specification
scripts/
  sync-encore-data.ts          → Encore API discovery, normalization, hash manifest writer
  fallback-seed.ts             → Offline/missing-endpoint seed data (incl. Solaris-3 pins)
public/data/v1/
  resonators.json              → Normalized Resonators (Forte Lv.1-10, Inherent, S0-S6)
  weapons.json                 → Normalized Weapons (stats, R1-R5 scaling)
  echoes.json                  → Normalized Echoes (cost, Sonata IDs, skill)
  sonata-sets.json             → Normalized Sonata 2pc/5pc effects
  map-pins.json                → Categorized Solaris-3 map markers
  manifest.json                → Game version, timestamp, source, counts, SHA-256 contentHash
src/
  types/{game,user,guide}.ts   → Strict TypeScript domain contracts
  styles/Type.ts               → Centralized typography presets & scale
  lib/                         → Pure utilities (cn, attributes, shareCodec)
  hooks/                       → usePrefersReducedMotion, useDocumentMeta
  db/{schema,sync,backup}.ts   → Dexie IndexedDB schema, patch-safe sync, JSON backup/restore
  data/guides/                 → Decoupled curated guides for 12 flagship Resonators
  components/
    ui/                        → Gestalt controls (ShaderBackdrop, CustomSelect, CustomSlider, etc.)
    layout/AppShell.tsx        → Tactical header, nav rail, sync status indicator
  features/
    home/                      → Hero landing + featured flagship guides
    resonators/                → Roster grid, detail view, Forte/Builds/Rotations tabs & editors
    compendium/                → Weapons (R1-R5) & Echoes/Sonata archive
    map/                       → Leaflet CRS.Simple Solaris-3 map, region jumps, pins, routes
    settings/                  → Local DB telemetry, forced re-sync, JSON export/import
```

## Data, Dexie & URL Share Contracts

### 1. Dexie Schema (`src/db/schema.ts`, `version(2)`)
- **Overwritable Game Tables** (replaced atomically in one `rw` transaction when `manifest.contentHash !== syncMeta.contentHash`):
  - `resonators`, `weapons`, `echoes`, `sonataSets`, `monsters`, `items`, `mapMarkers`, `archive`, `icons`, `syncMeta`
- **Persistent User Tables** (never touched by patch sync):
  - `userBuilds` (`&id, resonatorId, updatedAt`)
  - `userRotations` (`&id, resonatorId, updatedAt`)
  - `collectedPins` (`&pinId, collectedAt`)
  - `customPins` (`&id, region, category`)
  - `customRoutes` (`&id, region, updatedAt`)

### 2. Stateless URL Share Codec (`src/lib/shareCodec.ts`)
- Build share links: `?share=b.<base64url(JSON)>`
- Rotation share links: `?share=r.<base64url(JSON)>`
- Decoding validates payload version, required fields, array bounds, and primitive types before rendering a preview banner with **"Import to Local Codex"** (writes a fresh copy into `userBuilds` or `userRotations`).

### 3. Route Map (`react-router`)
- `/` — Entry Hero + featured flagship guides & database summary
- `/resonators` — Filterable Resonator roster
- `/resonators/:slug` — Resonator detail (`Forte & Skills`, `Builds & Tips`, `Rotations & Teams`)
- `/compendium` — Weapons (`?tab=weapons`), Echoes/Sonata (`?tab=echoes`), Monsters (`?tab=monsters`), & Items (`?tab=items`)
- `/archive` — Endgame & World, Achievements, Namecards & Titles, Terms, Stories & Records
- `/map` — Interactive Solaris-3 map (`L.CRS.Simple` with DotGG tiles)
- `/settings` — Sync status, cache refresh, JSON backup/restore

## Code Style
```tsx
import type { ReactNode } from 'react';
import { Type } from '../../styles/Type.ts';
import { cn } from '../../lib/cn.ts';

interface PanelHeaderProps {
  title: string;
  action?: ReactNode;
  className?: string;
}

export function PanelHeader({ title, action, className }: PanelHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between border-b border-zinc-800 pb-3', className)}>
      <h2 className={Type.sectionHeading}>{title}</h2>
      {action}
    </div>
  );
}
```
- Named exports only for components; `import type` enforced; no `any`, no `!`, no `enum`, no raw `<select>` or `<input type="range">`, no `rounded-xl` on cards, no static card drop shadows.

## Testing Strategy
- Static verification gates: `npx tsc --noEmit`, `npm run lint`, and `npm run build` (executed manually by the user per execution policy).
- Runtime verification checklist covers Encore JSON hydration into Dexie, Lv. 1–10 Forte multiplier interpolation, R1–R5 Weapon scaling, `?share=` URL encode/decode round-trip, Leaflet pin collection + route persistence across reloads, Settings JSON Export/Import (`Merge` & `Replace`), and `prefers-reduced-motion` shader pause (`speed={0}`).

## Boundaries
- **Always:** Centralize typography in `src/styles/Type.ts`; isolate synced game data from Dexie user tables; validate external API and imported JSON payloads defensively; keep files under ~250–300 lines.
- **Ask first:** Installing/upgrading npm dependencies, modifying Dexie schema version migrations, or running build/lint/dev terminal commands.
- **Never:** Commit secrets, mirror binary `.webp` assets into Git, overwrite Dexie user tables during a game data sync, use `any` / non-null assertions (`!`) / `enum`, or auto-commit Git history.

## Success Criteria
1. `npm run sync:data` produces valid `public/data/v1/*.json` + `manifest.json` with SHA-256 `contentHash` (from live `api-v2.encore.moe` with fallback coverage for missing categories).
2. App boots cleanly, hydrates Dexie from `public/data/v1/` only when `contentHash` changes, and preserves existing `userBuilds`, `userRotations`, `collectedPins`, `customPins`, and `customRoutes`.
3. Every core route (`/`, `/resonators`, `/resonators/:slug`, `/compendium`, `/map`, `/settings`) renders with Gestalt-first dark UI, centralized `Type.ts` tokens, `@phosphor-icons/react` icons, and reduced-motion-safe Paper Shaders strictly on Hero and Resonator Attribute Banners.
4. `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass cleanly once run by the user.

## Out of Scope (Deferred to V2)
- **Tier Lists (ToA / Whimpering Wastes):** Deferred until curated editorial scoring criteria are finalized.
- **User Accounts & Cloud Sync:** Deferred to keep v1 zero-backend and local-first.
- **SSR / Build-Time HTML Pre-rendering:** Deferred; v1 uses a pure Vite SPA with dynamic client `<title>` and meta tags.
- **Local Binary `.webp` Mirroring & High-Res Map Tile Pyramids:** Deferred; v1 uses Encore `.webp` CDN URLs and a pluggable dark tactical SVG/vector Solaris-3 base.
