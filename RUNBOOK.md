# Operations Runbook

## Local Verification
```bash
npm ci
npm run check:evidence
npm run test:evidence
npm run test:tokens
npm run test:bases
```

## Staging & Cut-Over (M2 / M4)
1. **Staging (`<user>.github.io/portfolio-next/`):** Set repository variable `SITE_BASE=/portfolio-next`, enable GitHub Pages with Source = **GitHub Actions**, and trigger `.github/workflows/deploy.yml`.
2. **Cut-Over (`<user>.github.io/`):** Rename the legacy `<user>.github.io` repository first, rename `portfolio-next` -> `<user>.github.io`, clear `SITE_BASE`, and re-run `.github/workflows/deploy.yml`.
3. **Rollback:** Rename `<user>.github.io` back to `portfolio-next`, restore the legacy repository name `<user>.github.io`, and re-run its Pages workflow.
