# Architecture

## Layering & Routing
- **Layout Shell:** `src/layouts/BaseLayout.astro` renders the skip link, non-sticky top navigation bar, `<main id="main-content">`, theme toggle (`localStorage` wrapped in `try/catch` with `prefers-color-scheme` fallback when JS is off), and footer.
- **Dual-Base Hosting (`src/lib/paths.ts` + `astro.config.mjs`):**
  - Staging project site: `SITE_BASE=/portfolio-next`
  - Production user site: `SITE_BASE=''`
  All internal links pass through `withBase()` so switching hosting modes is a rebuild with zero code edits.
- **Content Schema & Evidence Gate:**
  - `src/content.config.ts` validates project JSON files with `glob()` + `astro/zod`.
  - `scripts/check-evidence.ts` enforces Rules 1–9 (verified evidence status, image `alt` & SMS anonymisation, 3D `licenseRef`, hardware SHA-256 provenance for recorded demos, status chip confirmation metadata, time-sensitive dates, link hygiene, 7-day / 24-hour release freshness + 180-day warning, and forbidden-term lint).
