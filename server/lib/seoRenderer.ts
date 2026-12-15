import type { Song, SongCategory } from '../../src/types/song.ts';
import {
  buildCategoryPageJsonLd,
  buildHomepageJsonLd,
  buildSongPageJsonLd,
  CATEGORY_SEO_META,
  getCategoryPath,
  getEffectiveSongSeo,
  getSongPath,
  PUBLIC_SEO_CATEGORIES,
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
  SITE_NAME,
} from '../../src/lib/seo.ts';

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export interface PageSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string | null;
  ogType: 'website' | 'article';
  imageUrl: string;
  robots?: string;
  jsonLd: Record<string, unknown>;
  ssrBodyHtml?: string;
  preloadPayload?: Record<string, unknown>;
}

/**
 * Replaces head metadata tags and optionally injects crawlable semantic HTML inside <div id="root">
 * so Googlebot receives fully rendered metadata, canonical URL, JSON-LD, H1/H2 headings, lyrics, and internal links.
 */
export function applySeoToHtmlTemplate(templateHtml: string, meta: PageSeoMeta): string {
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeCanonical = meta.canonicalUrl ? escapeHtml(meta.canonicalUrl) : '';
  const safeImage = escapeHtml(meta.imageUrl);
  const safeRobots = escapeHtml(
    meta.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
  const jsonLdScript = `<script type="application/ld+json" id="seo-structured-data">${safeJsonLd(
    meta.jsonLd
  )}</script>`;

  let html = templateHtml;

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  // Replace meta description
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );

  // Replace robots meta
  html = html.replace(
    /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );

  // Replace or inject canonical link (or remove on noindex/404 pages so homepage canonical is never applied)
  if (meta.canonicalUrl) {
    if (/<link\s+rel="canonical"/i.test(html)) {
      html = html.replace(
        /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/i,
        `<link rel="canonical" href="${safeCanonical}" />`
      );
    } else {
      html = html.replace(
        '</head>',
        `    <link rel="canonical" href="${safeCanonical}" />\n  </head>`
      );
    }
    html = html.replace(
      /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:url" content="${safeCanonical}" />`
    );
  } else {
    html = html.replace(/<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>\s*/gi, '');
    html = html.replace(/<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>\s*/gi, '');
  }

  // OpenGraph tags
  html = html
    .replace(
      /<meta\s+property="og:type"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtml(meta.ogType)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:image" content="${safeImage}" />`
    )
    .replace(
      /<meta\s+property="og:image:url"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:image:url" content="${safeImage}" />`
    )
    .replace(
      /<meta\s+property="og:image:secure_url"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:image:secure_url" content="${safeImage}" />`
    )
    .replace(
      /<link\s+rel="image_src"\s+href="[\s\S]*?"\s*\/?>/i,
      `<link rel="image_src" href="${safeImage}" />`
    );

  // Twitter tags
  html = html
    .replace(
      /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeImage}" />`
    );

  // Replace existing JSON-LD block with dynamic structured data
  if (/<script\s+type="application\/ld\+json"[\s\S]*?<\/script>/i.test(html)) {
    html = html.replace(
      /<script\s+type="application\/ld\+json"[\s\S]*?<\/script>/i,
      jsonLdScript
    );
  } else {
    html = html.replace('</head>', `    ${jsonLdScript}\n  </head>`);
  }

  // Embed preloaded public song/category payload so client hydrates synchronously with zero noindex flicker
  if (meta.preloadPayload) {
    const preloadScript = `<script id="__SEO_PRELOAD__" type="application/json">${safeJsonLd(
      meta.preloadPayload
    )}</script>`;
    html = html.replace('</head>', `    ${preloadScript}\n  </head>`);
  }

  // Inject server-rendered semantic HTML for Googlebot (replaced cleanly when React mounts)
  if (meta.ssrBodyHtml) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${meta.ssrBodyHtml}</div>`
    );
  }

  return html;
}

export function buildHomepageSeoMeta(baseUrl: string, songs: Song[]): PageSeoMeta {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const canonicalUrl = `${normalizedBase}/`;
  const imageUrl = `${normalizedBase}/share-logo.jpg?v=2`;

  const categoryLinksHtml = PUBLIC_SEO_CATEGORIES.map((cat) => {
    const href = escapeHtml(getCategoryPath(cat));
    const label = escapeHtml(CATEGORY_SEO_META[cat]?.displayTitle || cat);
    return `<li><a href="${href}">${label}</a></li>`;
  }).join('');

  const featuredSongsHtml = songs
    .slice(0, 24)
    .map((song) => {
      const href = escapeHtml(getSongPath(song, songs));
      const label = escapeHtml(`${song.title} (${song.category})`);
      return `<li><a href="${href}">${label}</a></li>`;
    })
    .join('');

  const ssrBodyHtml = `
    <main style="max-width:960px;margin:0 auto;padding:24px;color:#fff;font-family:sans-serif">
      <header>
        <h1>${escapeHtml(SITE_NAME)}</h1>
        <p>${escapeHtml(SITE_DEFAULT_DESCRIPTION)}</p>
      </header>
      <section>
        <h2>Hindi Song Categories</h2>
        <ul>${categoryLinksHtml}</ul>
      </section>
      ${
        featuredSongsHtml
          ? `<section><h2>Popular Performing Hindi Song Lyrics</h2><ul>${featuredSongsHtml}</ul></section>`
          : ''
      }
    </main>
  `.trim();

  return {
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    canonicalUrl,
    ogType: 'website',
    imageUrl,
    jsonLd: buildHomepageJsonLd(normalizedBase),
    ssrBodyHtml,
  };
}

export function buildCategorySeoMeta(
  category: SongCategory,
  baseUrl: string,
  allSongs: Song[]
): PageSeoMeta {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const categoryPath = getCategoryPath(category);
  const canonicalUrl = `${normalizedBase}${categoryPath}`;
  const imageUrl = `${normalizedBase}/share-logo.jpg?v=2`;
  const metaInfo = CATEGORY_SEO_META[category];

  const categorySongs = allSongs.filter((s) => s.category === category);
  const title = `${metaInfo.displayTitle} – ${SITE_NAME}`;
  const description = metaInfo.description;

  const songListHtml = categorySongs
    .map((song) => {
      const href = escapeHtml(getSongPath(song, allSongs));
      return `<li><a href="${href}">${escapeHtml(song.title)}</a> — ${escapeHtml(
        song.ragaGenre
      )} · ${escapeHtml(song.speed || 'Medium')}</li>`;
    })
    .join('');

  const otherCategoriesHtml = PUBLIC_SEO_CATEGORIES.filter((c) => c !== category)
    .map((c) => `<li><a href="${escapeHtml(getCategoryPath(c))}">${escapeHtml(c)}</a></li>`)
    .join('');

  const ssrBodyHtml = `
    <main style="max-width:960px;margin:0 auto;padding:24px;color:#fff;font-family:sans-serif">
      <nav aria-label="Breadcrumb">
        <a href="/">Home</a> &rsaquo; <span>${escapeHtml(category)}</span>
      </nav>
      <h1>${escapeHtml(metaInfo.displayTitle)}</h1>
      <p>${escapeHtml(description)}</p>
      <section>
        <h2>Songs in ${escapeHtml(category)} (${categorySongs.length})</h2>
        <ul>${songListHtml}</ul>
      </section>
      <section>
        <h2>Explore More Song Categories</h2>
        <ul>${otherCategoriesHtml}</ul>
      </section>
    </main>
  `.trim();

  return {
    title,
    description,
    canonicalUrl,
    ogType: 'website',
    imageUrl,
    jsonLd: buildCategoryPageJsonLd(category, normalizedBase, canonicalUrl, description),
    ssrBodyHtml,
    preloadPayload: {
      routeType: 'category',
      category,
      songs: categorySongs,
    },
  };
}

export function buildSongSeoMeta(
  song: Song,
  baseUrl: string,
  allSongs: Song[]
): PageSeoMeta {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const effective = getEffectiveSongSeo(song, allSongs);
  const canonicalUrl = `${normalizedBase}${effective.path}`;
  const imageUrl = `${normalizedBase}/share-logo.jpg?v=2`;
  const categoryPath = getCategoryPath(song.category);

  const relatedSongs = allSongs
    .filter((other) => other.id !== song.id && other.category === song.category)
    .slice(0, 8);

  const relatedHtml = relatedSongs
    .map(
      (rel) =>
        `<li><a href="${escapeHtml(getSongPath(rel, allSongs))}">${escapeHtml(rel.title)}</a></li>`
    )
    .join('');

  const otherCategoriesHtml = PUBLIC_SEO_CATEGORIES.slice(0, 6)
    .map((c) => `<li><a href="${escapeHtml(getCategoryPath(c))}">${escapeHtml(c)}</a></li>`)
    .join('');

  const ssrBodyHtml = `
    <article style="max-width:960px;margin:0 auto;padding:24px;color:#fff;font-family:sans-serif">
      <nav aria-label="Breadcrumb">
        <a href="/">Home</a> &rsaquo;
        <a href="${escapeHtml(categoryPath)}">${escapeHtml(song.category)}</a> &rsaquo;
        <span>${escapeHtml(song.title)}</span>
      </nav>
      <header>
        <h1>${escapeHtml(song.title)} – Hindi Lyrics</h1>
        <p>Category: <a href="${escapeHtml(categoryPath)}">${escapeHtml(
    song.category
  )}</a> · Scale: ${escapeHtml(song.ragaGenre)} · Speed: ${escapeHtml(
    song.speed || 'Medium'
  )}${song.singer.trim() ? ` · Singer: ${escapeHtml(song.singer.trim())}` : ''}</p>
      </header>
      <section>
        <h2>Complete Hindi Lyrics</h2>
        <div style="white-space:pre-wrap;line-height:1.9">${escapeHtml(
          song.hindiLyrics || 'Hindi lyrics will be updated soon.'
        )}</div>
      </section>
      ${
        relatedHtml
          ? `<section><h2>More ${escapeHtml(song.category)} Lyrics</h2><ul>${relatedHtml}</ul></section>`
          : ''
      }
      <section>
        <h2>Explore Categories on ${escapeHtml(SITE_NAME)}</h2>
        <ul>${otherCategoriesHtml}</ul>
      </section>
    </article>
  `.trim();

  return {
    title: effective.title,
    description: effective.description,
    canonicalUrl,
    ogType: 'article',
    imageUrl,
    jsonLd: buildSongPageJsonLd(song, normalizedBase, canonicalUrl, effective.description),
    ssrBodyHtml,
    preloadPayload: {
      routeType: 'song',
      slug: effective.slug,
      song,
      relatedSongs,
    },
  };
}

/**
 * Generates robots.txt allowing public pages and excluding admin, login, private, and API routes.
 */
export function buildRobotsTxt(baseUrl: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Allow: /sitemap.xml',
    'Allow: /songs/',
    'Allow: /category/',
    'Allow: /api/public/',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /login',
    'Disallow: /private',
    'Disallow: /my-show-playlist',
    ...(normalizedBase ? ['', `Sitemap: ${normalizedBase}/sitemap.xml`] : []),
    '',
  ];
  return lines.join('\n');
}

/**
 * Dynamically generates XML sitemap with homepage, public categories, and all published public songs.
 * Automatically deduplicates URLs and excludes admin, login, private, and draft songs.
 */
export function buildSitemapXml(baseUrl: string, publishedSongs: Song[]): string {
  const normalizedBase = (baseUrl || 'https://example.com').replace(/\/+$/, '');
  const nowMs = Date.now();
  const today = new Date(nowMs).toISOString().slice(0, 10);
  const safeDate = (ms?: number) =>
    ms && Number.isFinite(ms) ? new Date(Math.min(ms, nowMs)).toISOString().slice(0, 10) : today;
  const seenUrls = new Set<string>();
  const urlBlocks: string[] = [];

  const pushUrl = (loc: string, lastmod: string, changefreq: string, priority: string) => {
    if (seenUrls.has(loc)) return;
    seenUrls.add(loc);
    urlBlocks.push(
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        `    <changefreq>${escapeXml(changefreq)}</changefreq>`,
        `    <priority>${escapeXml(priority)}</priority>`,
        '  </url>',
      ].join('\n')
    );
  };

  // 1. Homepage
  pushUrl(`${normalizedBase}/`, today, 'daily', '1.0');

  // 2. Public Category Pages (excludes private My show playlist)
  for (const cat of PUBLIC_SEO_CATEGORIES) {
    const catSongs = publishedSongs.filter((s) => s.category === cat);
    const latestMs = catSongs.reduce((max, s) => Math.max(max, s.updatedAtMs || 0), 0);
    const lastmod = latestMs > 0 ? safeDate(latestMs) : today;
    pushUrl(`${normalizedBase}${getCategoryPath(cat)}`, lastmod, 'daily', '0.8');
  }

  // 3. Individual Published Song Pages
  for (const song of publishedSongs) {
    const songPath = getSongPath(song, publishedSongs);
    const lastmod = safeDate(song.updatedAtMs);
    pushUrl(`${normalizedBase}${songPath}`, lastmod, 'weekly', '0.7');
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlBlocks,
    '</urlset>',
    '',
  ].join('\n');
}
