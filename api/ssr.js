import { INDEX_HTML_TEMPLATE } from './_indexTemplate.js';
import {
  applySeoToHtmlTemplate,
  buildCategorySeoMeta,
  buildHomepageSeoMeta,
  buildSongSeoMeta,
  buildWebsiteJsonLd,
  findSongBySlug,
  getCategoryBySlug,
  getCategoryPath,
  getPublicSongsForVercel,
  getSongCanonicalSlug,
  resolveBaseUrl,
  SITE_DEFAULT_DESCRIPTION,
  SITE_NAME,
} from './_seoCore.js';

function resolveRoutePath(req) {
  const queryRoute = req.query?.route;
  const rawRoute = Array.isArray(queryRoute) ? queryRoute[0] : queryRoute;
  if (typeof rawRoute === 'string' && rawRoute.trim()) {
    const clean = rawRoute.split('?')[0].trim();
    return clean.startsWith('/') ? clean : `/${clean}`;
  }
  const rawUrl = typeof req.url === 'string' ? req.url : '/';
  const pathname = rawUrl.split('?')[0] || '/';
  if (pathname === '/api/ssr') return '/';
  return pathname.startsWith('/') ? pathname : `/${pathname}`;
}

export default async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return;
  }

  const reqPath = resolveRoutePath(req);
  const baseUrl = resolveBaseUrl(req);

  // Normalize duplicate trailing slashes (except root '/') with a 301 permanent redirect
  if (reqPath.length > 1 && reqPath.endsWith('/')) {
    const cleanPath = reqPath.replace(/\/+$/, '') || '/';
    res.statusCode = 301;
    res.setHeader('Location', cleanPath);
    res.end();
    return;
  }

  const publishedSongs = await getPublicSongsForVercel();

  // 1. Private / Admin / Login / Personal Playlist paths -> strict noindex, nofollow
  if (/^\/(admin|login|private|my-show-playlist)(\/|$)/i.test(reqPath)) {
    const html = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, {
      title: `${SITE_NAME} – Private Access`,
      description: SITE_DEFAULT_DESCRIPTION,
      canonicalUrl: null,
      ogType: 'website',
      imageUrl: `${baseUrl}/share-logo.jpg`,
      robots: 'noindex, nofollow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [buildWebsiteJsonLd(baseUrl)],
      },
    });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    res.end(req.method === 'HEAD' ? '' : html);
    return;
  }

  // 2. Public Song Page: /songs/:slug
  const songMatch = reqPath.match(/^\/songs\/([^/]+)$/);
  if (songMatch) {
    const rawSlug = songMatch[1];
    const song = findSongBySlug(publishedSongs, rawSlug);

    if (song) {
      const canonicalSlug = getSongCanonicalSlug(song, publishedSongs);
      if (rawSlug !== canonicalSlug) {
        res.statusCode = 301;
        res.setHeader('Location', `/songs/${canonicalSlug}`);
        res.end();
        return;
      }

      const meta = buildSongSeoMeta(song, baseUrl, publishedSongs);
      const html = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, meta);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
      res.end(req.method === 'HEAD' ? '' : html);
      return;
    }

    // Song not found or draft/private -> 404 + noindex, nofollow (and NO homepage canonical)
    const notFoundHtml = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, {
      title: `Song Not Found – ${SITE_NAME}`,
      description: SITE_DEFAULT_DESCRIPTION,
      canonicalUrl: null,
      ogType: 'website',
      imageUrl: `${baseUrl}/share-logo.jpg`,
      robots: 'noindex, nofollow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [buildWebsiteJsonLd(baseUrl)],
      },
    });
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    res.end(req.method === 'HEAD' ? '' : notFoundHtml);
    return;
  }

  // 3. Public Category Page: /category/:slug
  const categoryMatch = reqPath.match(/^\/category\/([^/]+)$/);
  if (categoryMatch) {
    const rawSlug = categoryMatch[1];
    const category = getCategoryBySlug(rawSlug);

    if (category) {
      const canonicalPath = getCategoryPath(category);
      if (reqPath !== canonicalPath) {
        res.statusCode = 301;
        res.setHeader('Location', canonicalPath);
        res.end();
        return;
      }

      const meta = buildCategorySeoMeta(category, baseUrl, publishedSongs);
      const html = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, meta);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
      res.end(req.method === 'HEAD' ? '' : html);
      return;
    }

    // Invalid or private category (e.g. my-show-playlist) -> 404 + noindex, nofollow
    const notFoundHtml = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, {
      title: `Category Not Found – ${SITE_NAME}`,
      description: SITE_DEFAULT_DESCRIPTION,
      canonicalUrl: null,
      ogType: 'website',
      imageUrl: `${baseUrl}/share-logo.jpg`,
      robots: 'noindex, nofollow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [buildWebsiteJsonLd(baseUrl)],
      },
    });
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    res.end(req.method === 'HEAD' ? '' : notFoundHtml);
    return;
  }

  // 4. Homepage: /
  if (reqPath === '/') {
    const meta = buildHomepageSeoMeta(baseUrl, publishedSongs);
    const html = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, meta);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
    res.end(req.method === 'HEAD' ? '' : html);
    return;
  }

  // 5. Any unknown path -> 404 + noindex, nofollow (never falsely canonicalize to homepage)
  const fallbackNotFound = applySeoToHtmlTemplate(INDEX_HTML_TEMPLATE, {
    title: `Page Not Found – ${SITE_NAME}`,
    description: SITE_DEFAULT_DESCRIPTION,
    canonicalUrl: null,
    ogType: 'website',
    imageUrl: `${baseUrl}/share-logo.jpg`,
    robots: 'noindex, nofollow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [buildWebsiteJsonLd(baseUrl)],
    },
  });
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  res.end(req.method === 'HEAD' ? '' : fallbackNotFound);
}
