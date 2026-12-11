import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const dummyPath = path.resolve(process.cwd(), 'src/data/projects/99-dry-run.json');
const dummyProject = {
  slug: 'dry-run-project',
  order: 99,
  title: 'Dry Run Project',
  tagline: 'Temporary single-file dry-run verifying zero-code project addition.',
  overview: 'Dry-run verification entry proving a single JSON file generates a full project route.',
  challenges: ['Verified clean teardown after build.'],
  tier: 'compact',
  stages: ['server'],
  inkVar: '--ink-expense',
  glyph: 'ledger-card',
  pattern: 'hairline-dot',
  published: true,
  statusChip: {
    label: 'EXAMPLE',
    confirmedBy: 'Sahal Mansiya',
    confirmedOn: '2026-12-11',
  },
  demo: { kind: 'none' },
  lastReviewed: '2026-12-11',
  claims: [
    {
      id: 'DR-001',
      text: 'Single-file content addition renders without code edits.',
      evidence: 'V',
      status: 'published',
      verifiedOn: '2026-12-11',
    },
  ],
  limitations: ['Temporary dry-run fixture only.'],
  stack: ['Astro'],
  images: [],
  models3d: [],
  timeSensitiveMetrics: [],
  links: [{ label: 'Case Study', url: '/work/dry-run-project/', kind: 'internal' }],
};

try {
  fs.writeFileSync(dummyPath, JSON.stringify(dummyProject, null, 2) + '\n');
  execFileSync('npx', ['astro', 'build'], { stdio: 'inherit' });
  const generatedPage = path.resolve(process.cwd(), 'dist/work/dry-run-project/index.html');
  if (!fs.existsSync(generatedPage)) {
    throw new Error('Dry-run failed: /work/dry-run-project/index.html was not generated.');
  }
  console.log('Single-file dry-run PASSED (/work/dry-run-project/index.html generated cleanly).');
} finally {
  fs.rmSync(dummyPath, { force: true });
}
