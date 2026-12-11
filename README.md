# portfolio-next

Engineering portfolio foundation for Sahal Mansiya (Information Technology diploma student at Government Polytechnic, Palanpur).

**Status:** Phase 2 foundation shell (stub routes marked `noindex`; case-study content pending Phases 3–6).  
**Licence:** All rights reserved ([LICENSE](./LICENSE)).

## Stack & Why
- **Astro `7.5.0` (static output):** Zero client JavaScript shipped by default; ships clean semantic HTML with optional isolated islands in later phases.
- **TypeScript `6.0.3` (`strict`, `noUncheckedIndexedAccess`):** Type-checked content schemas (`astro/zod`) and build-time evidence checks.
- **Plain CSS with `@layer` & custom properties:** Self-hosted `SIL OFL-1.1` fonts (`Instrument Serif`, `Geist Sans`, `Geist Mono`), WCAG 2.2 AA contrast tokens, light/dark parity, and `prefers-reduced-motion` / `forced-colors` support.

## Commands
```bash
npm ci
npm run check:evidence   # Validate src/data/projects/*.json against 9 evidence rules
npm run test:evidence    # Run passing + failing unit fixtures for Rules 1–9
npm run test:tokens      # Verify WCAG 2.2 AA contrast ratios in src/styles/tokens.css
npm run test:bases       # Build & link-check both SITE_BASE='' and SITE_BASE='/portfolio-next'
npm run build            # Run astro check + astro build
npm run preview          # Preview dist/ locally
```

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [CONTENT-GUIDE.md](./CONTENT-GUIDE.md)
- [RUNBOOK.md](./RUNBOOK.md)
