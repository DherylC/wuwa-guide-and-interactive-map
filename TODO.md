# WooWa — Project Handoff & TODO

## 1. Immediate Verification (Unverified Until Run Locally)

Per workspace no-run rules, compilation, linting, bundling, and live browser testing were not executed by the agent. Run these locally first:

- [ ] Run strict type-check, linter, and production build:
  ```powershell
  npx tsc -b --noEmit; npm run lint; npm run build
  ```
- [ ] Fix any reported TypeScript or Oxlint issues (if any arise).
- [ ] Launch the dev server (`npm run dev`) and verify Desktop + Mobile (`~375px` viewport) behavior:
  - [ ] **Home & Navbar (`/`):** Verify navbar shows `WooWa` (no yellow dot), `Map`, and no `Live` badge; verify `"Frontend by Dheryl"` + `github.com/DherylC` appears only under Home Credits.
  - [ ] **Resonators (`/resonators` & `/resonators/:slug`):**
    - [ ] Confirm Beta Resonators **Lucielle** (`1513`) and **Anna** (`1213`) appear with `BETA` pills.
    - [ ] Test looping image carousel (`Portrait` → `Full Body` → `Outfits`) and confirm auto-scroll is off.
    - [ ] Verify left column scrolls until its bottom reaches the viewport bottom, then sticks cleanly while scrolling right column.
    - [ ] Confirm upgrade Materials appear directly beneath stats/multipliers (never pinned to card bottom) and Outfits display full-width, top-to-bottom artwork.
  - [ ] **Compendium & Archive (`/compendium`, `/archive`):**
    - [ ] On desktop, verify right detail panels scroll independently on hover without scrolling the left grid, and Sonata Sets stay stickied at the top.
    - [ ] On mobile (`< 1024px`), verify tapping Weapons/Echoes/Monsters/Items/WavesLine threads opens `MobileDetailModal`, tapping a Sonata Set opens its inline dropdown accordion, and pressing `Back` / `Escape` closes stacked modals **one layer at a time**.
  - [ ] **Interactive Map (`/map`):**
    - [ ] On desktop, test collapsing/reopening the left sidebar for fullscreen map mode, pin padding, and Route Mode plotting/saving/deleting.
    - [ ] On mobile, confirm settings start **closed** at the bottom with only the upward Region/Layer Map selector + `Map Settings` button, animate smoothly open/closed, and close on browser `Back`.

---

## 2. Repository & Deployment Setup

- [ ] **Decide `public/data/v1/` Git strategy:**
  - Currently `public/data/v1/` holds 1,023 synced JSON files (~33.3 MB).
  - Recommended: add `public/data/v1/` to `.gitignore` and configure your host/CI build command as `npm run sync:data && npm run build`.
- [ ] **Configure Git remote & initial push:**
  - Set origin to `https://github.com/DherylC/wuwa-guide.git` and push clean commits.
- [ ] **Configure SPA rewrite rules on deployment host:**
  - Add fallback rewrite (`/* -> /index.html`, status `200`) for Vercel / Cloudflare Pages / Netlify / GitHub Pages so direct navigation to `/resonators/:slug`, `/archive/...`, and `/map` does not 404.
- [ ] **Optional automated patch sync:**
  - Set up a weekly or manual GitHub Actions workflow (`npm run sync:data && npm run build`) so new WuWa patches/beta updates redeploy automatically.

---

## 3. Codebase Housekeeping

- [ ] **Remove or archive unused legacy Curated Guides:**
  - `src/data/guides/index.ts`, `dpsGuides.ts`, and `supportGuides.ts` are no longer wired into UI views after removing "Curated Guides". Delete them (or verify whether anything still imports them) to keep the codebase clean.
- [ ] **Reconcile older planning docs:**
  - Update or archive `docs/intent/wuwa-codex.md` and `SPEC.md` if you plan to keep docs in the repo, as they still reference V0 `WuWa Codex` specs.
- [ ] **Complete portfolio JSON & clean root:**
  - Add real screenshots into `heroImg` and each section's `imgs` array in `woowa-summary.json`, copy it into your portfolio site (`frontend-portofolio`), then delete `woowa-summary.json` from `wuwa-guide` if not needed in this repo.

---

## 4. Optional V2 Enhancements

- [ ] Add Vitest unit tests for pure utilities (`src/lib/modalStack.ts`, `src/lib/levelExp.ts`, `src/lib/echoStats.ts`, `src/lib/shareCodec.ts`, `src/lib/attributes.ts`).
- [ ] Add a `Beta Only` filter toggle chip on Resonators and Compendium tabs (`isBeta === true` filtering).
- [ ] Add custom route naming, color picker, and undo-last-waypoint support to Map Route Mode.
- [ ] Add a Web App Manifest + Service Worker precache (`vite-plugin-pwa`) for true offline cold reloads.
