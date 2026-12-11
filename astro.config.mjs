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

const includeStubsInSitemap = process.env.INCLUDE_STUBS_IN_SITEMAP === 'true';

export default defineConfig({
  site,
  ...(base ? { base } : {}),
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      // Stub pages are noindex and excluded from sitemap until published.
      filter: (page) => includeStubsInSitemap || page.endsWith('/_never_'),
    }),
  ],
});
