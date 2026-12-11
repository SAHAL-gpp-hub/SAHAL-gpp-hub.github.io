import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface ClaimRecord {
  id: string;
  text: string;
  evidence: 'V' | 'U' | 'X';
  status: 'published' | 'planned' | 'documented';
  verifiedOn?: string;
  timeSensitive?: boolean;
  asOfDate?: string;
}

export interface ImageRecord {
  src: string;
  alt: string;
  category?: 'diagram' | 'screenshot' | 'sms-screenshot' | 'poster';
  anonymised?: boolean;
}

export interface Model3dRecord {
  src: string;
  licenseRef?: string;
}

export interface LinkRecord {
  label: string;
  url: string;
  kind: 'repo' | 'demo' | 'external' | 'internal';
  verifiedAt?: string;
}

export interface ProjectEvidenceRecord {
  slug: string;
  title: string;
  published?: boolean;
  statusChip: {
    label: string;
    confirmedBy?: string;
    confirmedOn?: string;
  };
  demo: {
    kind: 'simulated' | 'recorded' | 'none';
  };
  sessionProvenance?: {
    kind: 'hardware' | 'synthetic';
    verifier?: string;
    date?: string;
    sha256?: string;
  };
  lastReviewed: string;
  linksVerifiedAt?: string;
  contactVerifiedAt?: string;
  claims?: ClaimRecord[];
  images?: ImageRecord[];
  models3d?: Model3dRecord[];
  timeSensitiveMetrics?: Array<{ label: string; value: string; asOfDate?: string }>;
  links?: LinkRecord[];
}

export interface ValidationOptions {
  now?: Date;
  releaseDate?: Date;
  enforceReleaseWindow?: boolean;
}

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

const FORBIDDEN_PATTERNS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: 'AI-workflow disclosure', pattern: /\b(chatgpt|claude|gemini|copilot|antigravity|llm|ai-generated|ai-assisted|prompt engineering)\b/i },
  { label: 'banned cliché', pattern: /\b(passionate|production-grade|cutting-edge|world-class|revolutionary|game-changing)\b/i },
  { label: 'unverified hardware claim', pattern: /\bauto-watering\b/i },
  { label: 'retired accuracy claim', pattern: /\b(F1\s*0\.96|97\.6%)\b/i },
  { label: 'unauthorized pilot badge', pattern: /\bIN PILOT\b/ },
];

const MS_PER_HOUR = 3600 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

function parseDateMs(value: string | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectStrings(v, out);
  }
  return out;
}

export function validateProjectRecord(
  project: ProjectEvidenceRecord,
  options: ValidationOptions = {},
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const now = options.now ?? new Date();
  const releaseDate = options.releaseDate ?? now;
  const enforceReleaseWindow = options.enforceReleaseWindow ?? false;

  // Rule 1: Published claim requires evidence === 'V' unless status is 'planned' or 'documented'
  for (const claim of project.claims ?? []) {
    if (
      claim.status === 'published' &&
      claim.evidence !== 'V'
    ) {
      errors.push(
        `[Rule 1] ${project.slug}: published claim "${claim.id}" has evidence "${claim.evidence}" (must be "V" or status "planned"/"documented").`,
      );
    }

    // Rule 6 (claim-level time-sensitive check)
    if (claim.timeSensitive && !claim.asOfDate) {
      errors.push(
        `[Rule 6] ${project.slug}: time-sensitive claim "${claim.id}" is missing asOfDate.`,
      );
    }

    // Rule 8 (claim verifiedOn freshness <= 7 days when release window enforced)
    if (enforceReleaseWindow && claim.status === 'published') {
      const verifiedMs = parseDateMs(claim.verifiedOn);
      if (verifiedMs === null) {
        errors.push(`[Rule 8] ${project.slug}: published claim "${claim.id}" missing verifiedOn.`);
      } else if (releaseDate.getTime() - verifiedMs > 7 * MS_PER_DAY) {
        errors.push(
          `[Rule 8] ${project.slug}: claim "${claim.id}" verifiedOn (${claim.verifiedOn}) is older than 7 days before release.`,
        );
      }
    }
  }

  // Rule 2: Every image requires non-empty alt; SMS screenshots require anonymised: true
  for (const img of project.images ?? []) {
    if (!img.alt || img.alt.trim().length === 0) {
      errors.push(`[Rule 2] ${project.slug}: image "${img.src}" is missing non-empty alt text.`);
    }
    if (img.category === 'sms-screenshot' && img.anonymised !== true) {
      errors.push(
        `[Rule 2] ${project.slug}: SMS screenshot "${img.src}" must set anonymised: true.`,
      );
    }
  }

  // Rule 3: Every 3D model requires licenseRef
  for (const model of project.models3d ?? []) {
    if (!model.licenseRef || model.licenseRef.trim().length === 0) {
      errors.push(`[Rule 3] ${project.slug}: 3D model "${model.src}" is missing licenseRef.`);
    }
  }

  // Rule 4: demo.kind === 'recorded' requires hardware sessionProvenance with verifier, date, sha256
  if (project.demo.kind === 'recorded') {
    const prov = project.sessionProvenance;
    const validSha = typeof prov?.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(prov.sha256);
    if (
      !prov ||
      prov.kind !== 'hardware' ||
      !prov.verifier?.trim() ||
      !prov.date?.trim() ||
      !validSha
    ) {
      errors.push(
        `[Rule 4] ${project.slug}: demo.kind="recorded" requires sessionProvenance.kind="hardware" with verifier, date, and 64-char sha256.`,
      );
    }
  }

  // Rule 5: Status chip requires confirmedBy and confirmedOn
  if (!project.statusChip.confirmedBy?.trim() || !project.statusChip.confirmedOn?.trim()) {
    errors.push(
      `[Rule 5] ${project.slug}: statusChip "${project.statusChip.label}" must specify confirmedBy and confirmedOn.`,
    );
  } else if (enforceReleaseWindow) {
    const confirmedMs = parseDateMs(project.statusChip.confirmedOn);
    if (confirmedMs === null || releaseDate.getTime() - confirmedMs > 7 * MS_PER_DAY) {
      errors.push(
        `[Rule 8] ${project.slug}: statusChip confirmedOn (${project.statusChip.confirmedOn}) is older than 7 days before release.`,
      );
    }
  }

  // Rule 6: Time-sensitive numerals (downloads, stars, "latest", etc.) require asOfDate
  for (const metric of project.timeSensitiveMetrics ?? []) {
    if (!metric.asOfDate?.trim()) {
      errors.push(
        `[Rule 6] ${project.slug}: timeSensitiveMetric "${metric.label}" is missing asOfDate.`,
      );
    }
  }

  // Rule 7: Links must be valid, non-placeholder, and not unencrypted external http://
  for (const link of project.links ?? []) {
    const url = link.url.trim();
    if (!url || url === '#' || url.startsWith('#placeholder')) {
      errors.push(`[Rule 7] ${project.slug}: link "${link.label}" has placeholder/empty URL "${url}".`);
      continue;
    }
    if (link.kind !== 'internal') {
      if (!url.startsWith('https://')) {
        errors.push(
          `[Rule 7] ${project.slug}: external link "${link.label}" (${url}) must use https://.`,
        );
      }
    } else if (!url.startsWith('/')) {
      errors.push(
        `[Rule 7] ${project.slug}: internal link "${link.label}" (${url}) must start with '/'.`,
      );
    }
  }

  // Rule 8: 24-hour freshness for links and contact on release; 180-day periodic review warning
  if (enforceReleaseWindow) {
    const linksMs = parseDateMs(project.linksVerifiedAt);
    if (linksMs === null || releaseDate.getTime() - linksMs > 24 * MS_PER_HOUR) {
      errors.push(
        `[Rule 8] ${project.slug}: linksVerifiedAt is missing or older than 24 hours before release.`,
      );
    }
    const contactMs = parseDateMs(project.contactVerifiedAt);
    if (contactMs === null || releaseDate.getTime() - contactMs > 24 * MS_PER_HOUR) {
      errors.push(
        `[Rule 8] ${project.slug}: contactVerifiedAt is missing or older than 24 hours before release.`,
      );
    }
  }

  const reviewedMs = parseDateMs(project.lastReviewed);
  if (reviewedMs !== null && now.getTime() - reviewedMs > 180 * MS_PER_DAY) {
    warnings.push(
      `[Rule 8 warning] ${project.slug}: lastReviewed (${project.lastReviewed}) is older than 180 days.`,
    );
  }

  // Rule 9: Forbidden-term lint across all text fields
  for (const text of collectStrings(project)) {
    for (const rule of FORBIDDEN_PATTERNS) {
      const match = text.match(rule.pattern);
      if (match) {
        errors.push(
          `[Rule 9] ${project.slug}: forbidden term "${match[0]}" (${rule.label}) found in content.`,
        );
      }
    }
  }

  return { errors, warnings };
}

export function scanTextFilesForForbiddenTerms(rootDir: string, relPaths: string[]): string[] {
  const errors: string[] = [];
  for (const rel of relPaths) {
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs)) continue;
    const content = fs.readFileSync(abs, 'utf8');
    for (const rule of FORBIDDEN_PATTERNS) {
      const match = content.match(rule.pattern);
      if (match) {
        errors.push(`[Rule 9] ${rel}: forbidden term "${match[0]}" (${rule.label}) found in source.`);
      }
    }
  }
  return errors;
}

export function runEvidenceGate(projectsDir: string, options: ValidationOptions = {}): ValidationResult {
  const files = fs
    .readdirSync(projectsDir)
    .filter((file) => file.endsWith('.json'))
    .sort();
  const allErrors: string[] = [];
  const allWarnings: string[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(projectsDir, file), 'utf8');
    const parsed = JSON.parse(raw) as ProjectEvidenceRecord;
    const res = validateProjectRecord(parsed, options);
    allErrors.push(...res.errors);
    allWarnings.push(...res.warnings);
  }

  const repoRoot = path.resolve(projectsDir, '../../..');
  allErrors.push(
    ...scanTextFilesForForbiddenTerms(repoRoot, [
      'src/data/decisions.ts',
      'src/pages/index.astro',
      'src/pages/decisions.astro',
      'src/pages/about.astro',
      'src/pages/contact.astro',
      'src/pages/colophon.astro',
      'src/pages/work/index.astro',
      'src/pages/work/[slug].astro',
    ]),
  );

  return { errors: allErrors, warnings: allWarnings };
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const projectsDir = path.resolve(process.cwd(), 'src/data/projects');
  const enforceReleaseWindow = process.env.ENFORCE_RELEASE_GATE === 'true';
  const result = runEvidenceGate(projectsDir, { enforceReleaseWindow });

  for (const warn of result.warnings) {
    console.warn(warn);
  }
  if (result.errors.length > 0) {
    for (const err of result.errors) {
      console.error(err);
    }
    process.exit(1);
  }
  console.log(`Evidence gate passed (${fs.readdirSync(projectsDir).filter((f) => f.endsWith('.json')).length} project file(s) checked).`);
}
