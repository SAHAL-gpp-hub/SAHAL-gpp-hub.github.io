/**
 * Base-safe URL helpers for dual hosting modes:
 * - Staging project site: SITE_BASE=/portfolio-next
 * - Production user site: SITE_BASE='' (root '/')
 */
export function getNormalizedBase(): string {
  const raw = import.meta.env.BASE_URL ?? '/';
  if (raw === '/' || raw === '') return '';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.replace(/\/+$/, '');
}

/**
 * Prefix an internal route path (e.g. '/work/' or '/') with the configured Astro base.
 */
export function withBase(routePath: string): string {
  const base = getNormalizedBase();
  const clean = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (clean === '/') {
    return base === '' ? '/' : `${base}/`;
  }
  return `${base}${clean}`;
}
