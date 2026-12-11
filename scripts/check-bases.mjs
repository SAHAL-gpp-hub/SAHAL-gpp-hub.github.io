import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EXPECTED_ROUTES = [
  '/',
  '/work/',
  '/work/living-plant/',
  '/work/bindpoint/',
  '/work/iqra-sms/',
  '/work/simoffice/',
  '/work/halfblockcrawl/',
  '/work/threatwatch/',
  '/work/gait-wearable/',
  '/work/expense-tracker/',
  '/decisions/',
  '/about/',
  '/contact/',
  '/colophon/',
  '/404.html',
];

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function buildAndVerify(base) {
  const distDir = path.resolve(process.cwd(), 'dist');
  fs.rmSync(distDir, { recursive: true, force: true });
  const env = { ...process.env, SITE_BASE: base };
  execFileSync('npx', ['astro', 'build'], { stdio: 'inherit', env });

  const htmlFiles = walkHtml(distDir);
  if (htmlFiles.length < EXPECTED_ROUTES.length) {
    throw new Error(`Expected >= ${EXPECTED_ROUTES.length} HTML files for base="${base}", got ${htmlFiles.length}`);
  }

  for (const route of EXPECTED_ROUTES) {
    const rel = route === '/404.html' ? '404.html' : route === '/' ? 'index.html' : `${route.slice(1)}index.html`;
    if (!fs.existsSync(path.join(distDir, rel))) {
      throw new Error(`Missing built route ${rel} for base="${base}"`);
    }
  }

  const normalizedBase = base === '' ? '' : base.replace(/\/+$/, '');

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const relFile = path.relative(distDir, file);

    // Privacy & anti-disclosure checks (contact channels allowed only on /contact/)
    if (relFile !== 'contact/index.html' && /manasiyasahal98@gmail\.com|linkedin\.com/i.test(html)) {
      throw new Error(`Disallowed contact link leaked in ${relFile}`);
    }
    if (/\b(chatgpt|claude|gemini|copilot|antigravity|llm|ai-generated|ai-assisted|prompt engineering)\b/i.test(html)) {
      throw new Error(`Disallowed AI-workflow term leaked in ${relFile}`);
    }

    for (const m of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
      const target = m[1];
      if (target === '#' || target === '') {
        throw new Error(`Placeholder href/src "${target}" in ${relFile}`);
      }
      if (
        target.startsWith('#') ||
        target.startsWith('http://') ||
        target.startsWith('https://') ||
        target.startsWith('mailto:') ||
        target.startsWith('data:')
      ) {
        continue;
      }
      if (normalizedBase && target.startsWith('/') && !target.startsWith(`${normalizedBase}/`) && target !== normalizedBase) {
        throw new Error(`Unprefixed root-relative URL "${target}" in ${relFile} when SITE_BASE="${normalizedBase}"`);
      }

      // Strip base to verify internal file target exists in dist/
      const withoutBase = normalizedBase && target.startsWith(normalizedBase)
        ? target.slice(normalizedBase.length) || '/'
        : target;
      const cleanPath = withoutBase.split('#')[0].split('?')[0];
      if (!cleanPath.startsWith('/')) continue;

      const candidateFile = cleanPath.endsWith('/')
        ? path.join(distDir, cleanPath.slice(1), 'index.html')
        : path.join(distDir, cleanPath.slice(1));
      if (!fs.existsSync(candidateFile)) {
        throw new Error(`Broken internal link "${target}" in ${relFile} (expected ${path.relative(distDir, candidateFile)})`);
      }
    }
  }

  console.log(`Dual-base & offline link check PASSED for SITE_BASE="${base || '/'}" (${htmlFiles.length} HTML files).`);
}

buildAndVerify('/portfolio-next');
buildAndVerify('');
