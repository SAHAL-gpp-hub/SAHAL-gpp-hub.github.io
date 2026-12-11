import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL?.trim() || 'https://sahal-gpp-hub.github.io';
const rawBase = process.env.SITE_BASE?.trim() ?? '';
const base =
  rawBase === '' || rawBase === '/'
    ? undefined
    : rawBase.startsWith('/')
      ? rawBase.replace(/\/+$/, '')
      : `/${rawBase.replace(/\/+$/, '')}`;

const includeInSitemap =
  process.env.PUBLIC_INDEXABLE === 'true' ||
  process.env.INCLUDE_STUBS_IN_SITEMAP === 'true';

export default defineConfig({
  site,
  ...(base ? { base } : {}),
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      // Excluded from sitemap until PUBLIC_INDEXABLE=true at launch (404 always excluded).
      filter: (page) =>
        includeInSitemap && !page.endsWith('/404/') && !page.endsWith('/404'),
    }),
  ],
});
