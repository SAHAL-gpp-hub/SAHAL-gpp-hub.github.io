# Content Guide

Adding or updating a project requires one JSON file under `src/data/projects/<slug>.json` and its static assets — no layout or component code changes are needed.

## Required Fields
1. **`slug`, `title`, `published`**: Route identifier and publication flag.
2. **`statusChip`**: `{ label, confirmedBy, confirmedOn }` (Rule 5).
3. **`demo`**: `{ kind: "simulated" | "recorded" | "none" }`. Default is `"simulated"`; `"recorded"` requires `sessionProvenance.kind = "hardware"`, `verifier`, `date`, and 64-char `sha256` (Rule 4).
4. **`claims[]`**: Published claims require `evidence: "V"` and `verifiedOn`; `timeSensitive: true` requires `asOfDate` (Rules 1, 6, 8).
5. **`images[]` & `models3d[]`**: Every image requires non-empty `alt` (`sms-screenshot` requires `anonymised: true`); every 3D asset requires `licenseRef` (Rules 2, 3).
6. **`links[]`**: No `#` placeholders; external links must use `https://` (Rule 7).

Run `npm run check:evidence && npm run test:evidence && npm run build` after editing content.
