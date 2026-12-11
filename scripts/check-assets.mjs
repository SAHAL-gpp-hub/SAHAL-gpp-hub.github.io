import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const publicDir = path.join(root, 'public');
const projectsDir = path.join(root, 'src/data/projects');
const manifestPath = path.join(publicDir, 'MANIFEST.md');
const licencesPath = path.join(publicDir, 'LICENCES.md');

const errors = [];

if (!fs.existsSync(manifestPath)) errors.push('Missing public/MANIFEST.md');
if (!fs.existsSync(licencesPath)) errors.push('Missing public/LICENCES.md');

const manifestText = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : '';
const licencesText = fs.existsSync(licencesPath) ? fs.readFileSync(licencesPath, 'utf8') : '';

const SVG_MAX_BYTES = 50 * 1024;
const DISALLOWED_SVG_CONSTRUCTS =
  /<(script|style|animate|animateTransform|animateMotion|set|foreignObject)\b|@keyframes|\bon[a-z]+\s*=|javascript:/i;

const manifestRows = new Map();
for (const line of manifestText.split('\n')) {
  const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*[^|]+\|\s*(\d+)\s*\|\s*`([a-f0-9]{64})`\s*\|$/i);
  if (m) manifestRows.set(m[1], { bytes: Number(m[2]), sha: m[3].toLowerCase() });
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

const publicFiles = walkFiles(publicDir)
  .map((f) => path.relative(publicDir, f))
  .filter((rel) => !['MANIFEST.md', 'LICENCES.md'].includes(rel) && !rel.startsWith('fonts/LICENCES/'))
  .sort();

const publicSet = new Set(publicFiles);
for (const mRel of manifestRows.keys()) {
  if (!publicSet.has(mRel)) {
    errors.push(`Orphan row in public/MANIFEST.md: ${mRel} does not exist in public/.`);
  }
}

for (const rel of publicFiles) {
  const abs = path.join(publicDir, rel);
  const buf = fs.readFileSync(abs);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const row = manifestRows.get(rel);

  if (!row || row.sha !== sha || row.bytes !== buf.byteLength) {
    errors.push(`Asset ${rel} missing from public/MANIFEST.md or SHA-256/bytes mismatch (${sha}).`);
  }
  if (!licencesText.includes(rel)) {
    errors.push(`Asset ${rel} missing licence row in public/LICENCES.md.`);
  }
  if (rel.endsWith('.svg')) {
    if (buf.byteLength > SVG_MAX_BYTES) {
      errors.push(`SVG ${rel} exceeds 50 KB budget (${buf.byteLength} bytes).`);
    }
    const svgText = buf.toString('utf8');
    if (DISALLOWED_SVG_CONSTRUCTS.test(svgText)) {
      errors.push(`SVG ${rel} contains disallowed dynamic/script/style/SMIL construct.`);
    }
  }
}

for (const file of fs.readdirSync(projectsDir).filter((f) => f.endsWith('.json')).sort()) {
  const proj = JSON.parse(fs.readFileSync(path.join(projectsDir, file), 'utf8'));
  const imgs = proj.images ?? [];
  const diagrams = imgs.filter((i) => i.category === 'diagram');
  if (diagrams.length > 0) {
    const hasLight = diagrams.some((d) => d.theme === 'light');
    const hasDark = diagrams.some((d) => d.theme === 'dark');
    if (!hasLight || !hasDark) {
      errors.push(`${proj.slug}: diagram set must include both light and dark theme variants.`);
    }
  }
  for (const img of imgs) {
    if (!img.alt || img.alt.trim().length === 0) {
      errors.push(`${proj.slug}: image ${img.src} missing alt text.`);
    }
    const diskPath = path.join(publicDir, img.src.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      errors.push(`${proj.slug}: referenced image ${img.src} not found in public/.`);
    }
  }
}

if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

console.log(`Asset audit passed (${publicFiles.length} manifested asset(s), SHA-256 + Light/Dark pairs + SVG budget verified).`);
