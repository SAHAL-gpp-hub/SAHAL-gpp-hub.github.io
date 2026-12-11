import type { APIRoute } from 'astro';
import { withBase } from '../lib/paths';

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const isIndexable = process.env.PUBLIC_INDEXABLE === 'true';
  if (!isIndexable) {
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const baseSite = site ?? new URL('https://sahal-gpp-hub.github.io');
  const sitemapUrl = new URL(withBase('/sitemap-index.xml'), baseSite).toString();
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${sitemapUrl}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
