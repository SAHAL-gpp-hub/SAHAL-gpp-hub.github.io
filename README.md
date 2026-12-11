# portfolio-next

Engineering portfolio foundation for Sahal Mansiya (Information Technology diploma student at Government Polytechnic, Palanpur).

**Status:** Complete static portfolio build (8 evidence-backed case studies, 5 architectural decisions, Light/Dark SVG diagrams, and click-to-load Three.js twin; `PUBLIC_INDEXABLE` defaults to `false` until M4 launch).  
**Licence:** All rights reserved ([LICENSE](./LICENSE)).

## Stack & Why
- **Astro `7.5.0` (static output):** Zero client JavaScript shipped on text routes; isolated client-side Three.js (`three@0.187.0`) loads only on explicit click in `/work/living-plant/`.
- **TypeScript `6.0.3` (`strict`, `noUncheckedIndexedAccess`):** Type-checked content schemas (`astro/zod`) and build-time evidence gates.
- **Plain CSS with `@layer` & custom properties:** Self-hosted `SIL OFL-1.1` fonts (`Instrument Serif`, `Geist Sans`, `Geist Mono`), WCAG 2.2 AA contrast tokens, light/dark parity, and `prefers-reduced-motion` / `forced-colors` support.

## Commands
```bash
npm ci
npm run check:evidence   # Validate src/data/projects/*.json against 9 evidence rules
ENFORCE_RELEASE_GATE=true npm run check:evidence # Enforce 7d/24h release freshness gate
npm run test:evidence    # Run passing + failing unit fixtures for Rules 1–9
npm run test:provenance  # Verify Living Plant provenance + threshold logic
npm run test:tokens      # Verify WCAG 2.2 AA contrast ratios in src/styles/tokens.css
npm run test:assets      # Verify SVG/manifest SHA-256 + Light/Dark pairs
npm run test:dry-run     # Verify single-file project addition end-to-end
npm run test:bases       # Build & link-check both SITE_BASE='' and SITE_BASE='/portfolio-next'
npm run build            # Run astro check + astro build
npm run preview          # Preview dist/ locally
```

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [CONTENT-GUIDE.md](./CONTENT-GUIDE.md)
- [RUNBOOK.md](./RUNBOOK.md)
