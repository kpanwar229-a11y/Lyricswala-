import { PUBLISHED_SONGS_FALLBACK } from './_publishedSongsData.js';

export const DEFAULT_SITE_ORIGIN = 'https://lyricswalaindia.vercel.app';
export const SITE_NAME = 'My Songs Lyrics';
export const SITE_ALT_NAME = 'माय सॉन्ग्स लिरिक्स';
export const SITE_DEFAULT_TITLE =
  'My Songs Lyrics – Hindi Wedding, Band Party & Bhajan Lyrics';
export const SITE_DEFAULT_DESCRIPTION =
  'Read Hindi performing lyrics for Wedding Songs, Band Party, Orchestra, Mayra, Rajasthani Mand, Garba, Bhajan & Bollywood organized by Major, Minor, Sarang and speed.';
export const INDEX_FOLLOW_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const FIREBASE_PROJECT_ID = (process.env.FIREBASE_PROJECT_ID || 'my-songs-lyrics').trim();
const MAX_PUBLIC_SONGS = 1000;

export const PUBLIC_SEO_CATEGORIES = [
  'Wedding Songs',
  'Birthday songs',
  'Band Party Song',
  'Orchestra collection',
  'Mayra songs',
  'Rajasthani Mand',
  'Garba / Dandiya songs',
  'Jain Songs',
  'Hindi Bhajan',
  'Bollywood songs',
  'Qawwali',
];

const CATEGORY_TO_SLUG = {
  'Wedding Songs': 'wedding-songs',
  'Birthday songs': 'birthday-songs',
  'Band Party Song': 'band-party-song',
  'Orchestra collection': 'orchestra-collection',
  'Mayra songs': 'mayra-songs',
  'Rajasthani Mand': 'rajasthani-mand',
  'Garba / Dandiya songs': 'garba-dandiya-songs',
  'Jain Songs': 'jain-songs',
  'Hindi Bhajan': 'hindi-bhajan',
  'Bollywood songs': 'bollywood-songs',
  Qawwali: 'qawwali',
};

const SLUG_TO_CATEGORY = Object.fromEntries(
  Object.entries(CATEGORY_TO_SLUG).map(([cat, slug]) => [slug, cat])
);

export const CATEGORY_SEO_META = {
  'Wedding Songs': {
    displayTitle: 'Wedding Songs Hindi Lyrics',
    description:
      'Browse performing Hindi Wedding Songs lyrics for Sangeet, Baraat, Haldi, and live shaadi shows organized by Major, Minor, Sarang scale and tempo.',
  },
  'Birthday songs': {
    displayTitle: 'Birthday Songs Hindi Lyrics',
    description:
      'Sing-along Hindi Birthday Songs lyrics for live party performances, stage singers, and orchestra teams arranged by scale and speed.',
  },
  'Band Party Song': {
    displayTitle: 'Band Party Songs Hindi Lyrics',
    description:
      'High-energy Band Party Hindi song lyrics for Baraat processions, brass bands, and live stage singers grouped by Major, Minor, Sarang and speed.',
  },
  'Orchestra collection': {
    displayTitle: 'Orchestra Collection Hindi Lyrics',
    description:
      'Curated live Orchestra Collection Hindi lyrics for stage shows, vocalists, and rhythm musicians organized by musical scale and tempo.',
  },
  'Mayra songs': {
    displayTitle: 'Mayra Songs Hindi & Rajasthani Lyrics',
    description:
      'Traditional Mayra and Bhaat songs lyrics in Hindi and Rajasthani for family wedding ceremonies and live folk singers.',
  },
  'Rajasthani Mand': {
    displayTitle: 'Rajasthani Mand Songs Lyrics',
    description:
      'Authentic Rajasthani Mand and Marwari folk song lyrics in Hindi for cultural concerts, wedding performances, and traditional singers.',
  },
  'Garba / Dandiya songs': {
    displayTitle: 'Garba & Dandiya Songs Hindi Lyrics',
    description:
      'Festive Navratri Garba and Dandiya song lyrics in Hindi organized by speed (Slow, Medium, Fast) and scale for live stage orchestras.',
  },
  'Jain Songs': {
    displayTitle: 'Jain Songs & Stavan Hindi Lyrics',
    description:
      'Devotional Jain Stavan, Bhajan, and Bhakti song lyrics in clean Hindi script for satsang, temple programs, and live singers.',
  },
  'Hindi Bhajan': {
    displayTitle: 'Hindi Bhajan Lyrics Collection',
    description:
      'Complete Hindi Bhajan and devotional lyrics for Jagran, Satsang, Kirtan, and bhajan mandali organized by Major, Minor, Sarang and tempo.',
  },
  'Bollywood songs': {
    displayTitle: 'Bollywood Songs Hindi Lyrics',
    description:
      'Evergreen and hit Bollywood Hindi song lyrics formatted for live stage singing, karaoke, orchestra, and band performances.',
  },
  Qawwali: {
    displayTitle: 'Qawwali Hindi Lyrics Collection',
    description:
      'Sufi and classic Qawwali Hindi lyrics for mehfil, live concerts, and stage singers organized by scale and tempo.',
  },
};

const VALID_RAGAS = new Set(['Major', 'Minor', 'Sarang']);
const VALID_SPEEDS = new Set(['Slow', 'Medium', 'Fast']);

const DEVANAGARI_VOWELS = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ऊ: 'oo',
  ऋ: 'ri',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
  ऑ: 'o',
  ॲ: 'a',
};

const DEVANAGARI_MATRAS = {
  'ा': 'aa',
  'ि': 'i',
  'ी': 'ee',
  'ु': 'u',
  'ू': 'oo',
  'ृ': 'ri',
  'े': 'e',
  'ै': 'ai',
  'ो': 'o',
  'ौ': 'au',
  'ॉ': 'o',
  'ॅ': 'a',
  '्': '',
};

const DEVANAGARI_CONSONANTS = {
  क: 'k',
  ख: 'kh',
  ग: 'g',
  घ: 'gh',
  ङ: 'ng',
  च: 'ch',
  छ: 'chh',
  ज: 'j',
  झ: 'jh',
  ञ: 'ny',
  ट: 't',
  ठ: 'th',
  ड: 'd',
  ढ: 'dh',
  ण: 'n',
  त: 't',
  थ: 'th',
  द: 'd',
  ध: 'dh',
  न: 'n',
  प: 'p',
  फ: 'ph',
  ब: 'b',
  भ: 'bh',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  श: 'sh',
  ष: 'sh',
  स: 's',
  ह: 'h',
  ळ: 'l',
  क़: 'q',
  ख़: 'kh',
  ग़: 'gh',
  ज़: 'z',
  ड़: 'r',
  ढ़: 'rh',
  फ़: 'f',
};

const DEVANAGARI_DIGITS = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

function transliterateDevanagari(input) {
  let out = '';
  const chars = Array.from(String(input || ''));
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (DEVANAGARI_DIGITS[ch]) {
      out += DEVANAGARI_DIGITS[ch];
      continue;
    }
    if (DEVANAGARI_VOWELS[ch]) {
      out += DEVANAGARI_VOWELS[ch];
      continue;
    }
    if (ch === 'ं' || ch === 'ँ') {
      out += 'n';
      continue;
    }
    if (ch === 'ः') {
      out += 'h';
      continue;
    }
    if (ch === '़') continue;

    if (DEVANAGARI_CONSONANTS[ch]) {
      let base = DEVANAGARI_CONSONANTS[ch];
      if (next === '़') {
        const nuktaKey = ch + next;
        if (DEVANAGARI_CONSONANTS[nuktaKey]) {
          base = DEVANAGARI_CONSONANTS[nuktaKey];
        }
        i += 1;
      }
      const after = chars[i + 1];
      if (after === '्') {
        out += base;
        i += 1;
      } else if (after && after in DEVANAGARI_MATRAS) {
        out += base + DEVANAGARI_MATRAS[after];
        i += 1;
      } else {
        const isWordEnd = !after || /[\s\-–—|,.;:!?()[\]{}"'\/]/.test(after);
        out += isWordEnd ? base : `${base}a`;
      }
      continue;
    }
    if (ch in DEVANAGARI_MATRAS) {
      out += DEVANAGARI_MATRAS[ch];
      continue;
    }
    out += ch;
  }
  return out;
}

export function sanitizeSeoSlug(input) {
  const transliterated = transliterateDevanagari(String(input || '').trim())
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
  return transliterated.slice(0, 140).replace(/-+$/g, '');
}

export function isPublishedPublicSong(song) {
  if (!song || typeof song !== 'object') return false;
  if (song.visibility && song.visibility !== 'public') return false;
  if (song.category === 'My show playlist') return false;
  if (!PUBLIC_SEO_CATEGORIES.includes(song.category)) return false;
  const title = typeof song.title === 'string' ? song.title.trim() : '';
  const singer = typeof song.singer === 'string' ? song.singer.trim() : '';
  if (!title) return false;
  if (title.startsWith('__RHYTHM_LIST__') || title.startsWith('__AD_CONFIG__')) return false;
  if (singer === '__RHYTHM_LIST__' || singer === '__AD_CONFIG__') return false;
  return true;
}

export function getBaseSongSlug(song) {
  const custom = sanitizeSeoSlug(song.seoSlug || '');
  if (custom) return custom;
  const fromTitle = sanitizeSeoSlug(song.title || '');
  if (fromTitle) return fromTitle;
  const idPart = sanitizeSeoSlug(song.id || '') || 'song';
  return `hindi-song-${idPart.slice(0, 12)}`;
}

export function getSongCanonicalSlug(song, allSongs = []) {
  const base = getBaseSongSlug(song);
  if (!Array.isArray(allSongs) || allSongs.length === 0) return base;
  const sameBase = allSongs.filter((other) => getBaseSongSlug(other) === base);
  if (sameBase.length <= 1) return base;
  const idSuffix = sanitizeSeoSlug(song.id).slice(0, 6) || '1';
  return `${base.slice(0, 140 - idSuffix.length - 1)}-${idSuffix}`;
}

export function getSongPath(song, allSongs = []) {
  return `/songs/${getSongCanonicalSlug(song, allSongs)}`;
}

export function getCategoryPath(category) {
  return `/category/${CATEGORY_TO_SLUG[category]}`;
}

export function getCategoryBySlug(rawSlug) {
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(rawSlug || '')).trim().toLowerCase();
  } catch {
    decoded = String(rawSlug || '').trim().toLowerCase();
  }
  const normalized = sanitizeSeoSlug(decoded);
  return SLUG_TO_CATEGORY[normalized] || null;
}

export function findSongBySlug(songs, rawSlug) {
  let decoded = '';
  try {
    decoded = decodeURIComponent(String(rawSlug || '')).trim().toLowerCase();
  } catch {
    decoded = String(rawSlug || '').trim().toLowerCase();
  }
  if (!decoded) return null;
  const normalized = sanitizeSeoSlug(decoded);
  for (const song of songs) {
    if (!isPublishedPublicSong(song)) continue;
    const canonical = getSongCanonicalSlug(song, songs);
    if (canonical === decoded || canonical === normalized) return song;
  }
  for (const song of songs) {
    if (!isPublishedPublicSong(song)) continue;
    if (song.id.toLowerCase() === decoded) return song;
    const base = getBaseSongSlug(song);
    if (base === decoded || base === normalized) return song;
  }
  return null;
}

function truncateSeoText(text, maxLen) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,.;:|\-–—]+$/, '').trim()}…`;
}

export function generateSongSeoSuggestions(input) {
  const cleanTitle = String(input.title || '').trim() || 'Hindi Song';
  const cleanCategory = String(input.category || 'Wedding Songs').trim();
  const cleanSinger = String(input.singer || '').trim();
  const cleanRaga = String(input.ragaGenre || 'Major').trim();
  const cleanSpeed = String(input.speed || 'Medium').trim();

  const hasLyricsWord = /lyrics|लिरिक्स/i.test(cleanTitle);
  const titleCore = hasLyricsWord ? cleanTitle : `${cleanTitle} Lyrics in Hindi`;
  const seoTitle = truncateSeoText(`${titleCore} | ${cleanCategory} – ${SITE_NAME}`, 110);

  const firstLyricLine = String(input.hindiLyrics || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length >= 6);

  const singerPart = cleanSinger ? ` sung by ${cleanSinger}` : '';
  const excerptPart = firstLyricLine ? ` Starts with "${truncateSeoText(firstLyricLine, 60)}".` : '';
  const rawDescription = `Read ${cleanTitle} lyrics in Hindi (${cleanCategory}${singerPart}). Arranged in ${cleanRaga} scale and ${cleanSpeed} tempo for live stage singers, band party, and orchestra.${excerptPart}`;

  return {
    seoTitle,
    seoDescription: truncateSeoText(rawDescription, 160),
    seoSlug: sanitizeSeoSlug(cleanTitle) || 'hindi-song-lyrics',
  };
}

export function getEffectiveSongSeo(song, allSongs = []) {
  const suggestions = generateSongSeoSuggestions(song);
  const slug = getSongCanonicalSlug(song, allSongs);
  return {
    title: song.seoTitle?.trim() || suggestions.seoTitle,
    description: song.seoDescription?.trim() || suggestions.seoDescription,
    slug,
    path: `/songs/${slug}`,
  };
}

function readString(fields, key) {
  const val = fields && fields[key];
  return typeof val?.stringValue === 'string' ? val.stringValue : '';
}

function readTimestampMs(fields, key, fallbackIso) {
  const raw = fields?.[key]?.timestampValue || fallbackIso;
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

export async function fetchLivePublicSongsFromFirestore() {
  if (!FIREBASE_PROJECT_ID || !/^[a-z0-9-]+$/i.test(FIREBASE_PROJECT_ID)) {
    return [];
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/(default)/documents:runQuery`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'songs' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'visibility' },
              op: 'EQUAL',
              value: { stringValue: 'public' },
            },
          },
          limit: MAX_PUBLIC_SONGS,
        },
      }),
    });

    if (!response.ok) return [];
    const rows = await response.json();
    if (!Array.isArray(rows)) return [];

    const results = [];
    for (const row of rows) {
      const doc = row?.document;
      if (!doc?.name || !doc.fields) continue;
      const docId = doc.name.split('/').pop() || '';
      if (!docId) continue;

      const fields = doc.fields;
      const title = readString(fields, 'title').trim().slice(0, 120);
      const singer = readString(fields, 'singer').trim().slice(0, 80);
      const category = readString(fields, 'category');
      const visibility = readString(fields, 'visibility') || 'public';

      if (!isPublishedPublicSong({ visibility, category, title, singer })) {
        continue;
      }

      const raga = readString(fields, 'ragaGenre');
      const speed = readString(fields, 'speed');
      const seoSlug = sanitizeSeoSlug(readString(fields, 'seoSlug'));
      const seoTitle = readString(fields, 'seoTitle').trim().slice(0, 120);
      const seoDescription = readString(fields, 'seoDescription').trim().slice(0, 320);

      results.push({
        id: docId,
        ownerId: 'public',
        title,
        singer,
        category,
        ragaGenre: VALID_RAGAS.has(raga) ? raga : 'Major',
        speed: VALID_SPEEDS.has(speed) ? speed : 'Medium',
        hindiLyrics: readString(fields, 'hindiLyrics').slice(0, 50000),
        englishLyrics: '',
        musicalNotes: '',
        isFavourite: fields.isFavourite?.booleanValue === true,
        visibility: 'public',
        ...(seoTitle ? { seoTitle } : {}),
        ...(seoDescription ? { seoDescription } : {}),
        ...(seoSlug ? { seoSlug } : {}),
        createdAtMs: readTimestampMs(fields, 'createdAt', doc.createTime),
        updatedAtMs: readTimestampMs(fields, 'updatedAt', doc.updateTime),
      });
    }

    results.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function getPublicSongsForVercel() {
  const liveSongs = await fetchLivePublicSongsFromFirestore();
  if (liveSongs.length > 0) {
    return liveSongs;
  }
  return PUBLISHED_SONGS_FALLBACK.filter((song) => isPublishedPublicSong(song)).map((song) => ({
    ...song,
    ownerId: 'public',
    englishLyrics: '',
    musicalNotes: '',
    isFavourite: false,
  }));
}

export function resolveBaseUrl(req) {
  const protoHeader = req?.headers?.['x-forwarded-proto'];
  const hostHeader = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  const proto = Array.isArray(protoHeader)
    ? protoHeader[0]
    : String(protoHeader || 'https').split(',')[0].trim();
  const host = Array.isArray(hostHeader)
    ? hostHeader[0]
    : String(hostHeader || '').split(',')[0].trim();
  if (
    host &&
    /^[a-z0-9.-]+(:\d+)?$/i.test(host) &&
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
  ) {
    return `${proto}://${host}`;
  }
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  return DEFAULT_SITE_ORIGIN;
}

export function escapeHtml(input) {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(input) {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function safeJsonForHtml(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildWebsiteJsonLd(origin) {
  const cleanOrigin = String(origin || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  return {
    '@type': 'WebSite',
    '@id': `${cleanOrigin}/#website`,
    name: SITE_NAME,
    alternateName: SITE_ALT_NAME,
    url: `${cleanOrigin}/`,
    inLanguage: ['hi', 'en'],
    description: SITE_DEFAULT_DESCRIPTION,
  };
}

export function buildBreadcrumbJsonLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildHomepageSeoMeta(baseUrl, publishedSongs) {
  const cleanBase = String(baseUrl || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const canonicalUrl = `${cleanBase}/`;

  const categoryLinksHtml = PUBLIC_SEO_CATEGORIES.map((cat) => {
    const meta = CATEGORY_SEO_META[cat];
    return `<li><a href="${escapeHtml(getCategoryPath(cat))}">${escapeHtml(meta.displayTitle)}</a></li>`;
  }).join('');

  const featuredSongsHtml = publishedSongs
    .slice(0, 24)
    .map(
      (song) =>
        `<li><a href="${escapeHtml(getSongPath(song, publishedSongs))}">${escapeHtml(
          song.title
        )} (${escapeHtml(song.category)})</a></li>`
    )
    .join('');

  return {
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    canonicalUrl,
    ogType: 'website',
    imageUrl: `${cleanBase}/share-logo.jpg?v=2`,
    robots: INDEX_FOLLOW_ROBOTS,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildWebsiteJsonLd(cleanBase),
        buildBreadcrumbJsonLd([{ name: 'Home', url: canonicalUrl }]),
        {
          '@type': 'WebApplication',
          name: SITE_NAME,
          alternateName: SITE_ALT_NAME,
          url: canonicalUrl,
          applicationCategory: 'MusicApplication',
          operatingSystem: 'All',
          inLanguage: ['hi', 'en'],
          description: SITE_DEFAULT_DESCRIPTION,
        },
      ],
    },
    ssrBodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;color:#fff;font-family:sans-serif">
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
    </main>`,
  };
}

export function buildCategorySeoMeta(category, baseUrl, publishedSongs) {
  const cleanBase = String(baseUrl || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const catMeta = CATEGORY_SEO_META[category];
  const categoryPath = getCategoryPath(category);
  const canonicalUrl = `${cleanBase}${categoryPath}`;
  const categorySongs = publishedSongs.filter((s) => s.category === category);

  const title = `${catMeta.displayTitle} – ${SITE_NAME}`;
  const description =
    categorySongs.length > 0
      ? `${catMeta.description} Explore ${categorySongs.length} published Hindi lyrics.`
      : catMeta.description;

  const songListHtml = categorySongs
    .slice(0, 120)
    .map(
      (song) =>
        `<li><a href="${escapeHtml(getSongPath(song, publishedSongs))}">${escapeHtml(
          song.title
        )}</a> — ${escapeHtml(song.ragaGenre)} · ${escapeHtml(song.speed || 'Medium')}</li>`
    )
    .join('');

  const otherCatsHtml = PUBLIC_SEO_CATEGORIES.filter((c) => c !== category)
    .map(
      (c) =>
        `<li><a href="${escapeHtml(getCategoryPath(c))}">${escapeHtml(
          CATEGORY_SEO_META[c].displayTitle
        )}</a></li>`
    )
    .join('');

  return {
    title,
    description,
    canonicalUrl,
    ogType: 'website',
    imageUrl: `${cleanBase}/share-logo.jpg?v=2`,
    robots: INDEX_FOLLOW_ROBOTS,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildWebsiteJsonLd(cleanBase),
        buildBreadcrumbJsonLd([
          { name: 'Home', url: `${cleanBase}/` },
          { name: category, url: canonicalUrl },
        ]),
        {
          '@type': 'CollectionPage',
          name: `${category} Hindi Lyrics`,
          url: canonicalUrl,
          inLanguage: 'hi',
          description,
          isPartOf: { '@id': `${cleanBase}/#website` },
        },
      ],
    },
    ssrBodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;color:#fff;font-family:sans-serif">
      <nav aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; <span>${escapeHtml(category)}</span></nav>
      <h1>${escapeHtml(catMeta.displayTitle)}</h1>
      <p>${escapeHtml(description)}</p>
      <section>
        <h2>Published ${escapeHtml(category)} Lyrics</h2>
        ${songListHtml ? `<ul>${songListHtml}</ul>` : '<p>Browse live stage lyrics in this category.</p>'}
      </section>
      <section>
        <h2>More Hindi Song Categories</h2>
        <ul>${otherCatsHtml}</ul>
      </section>
    </main>`,
    preloadPayload: {
      routeType: 'category',
      category,
      songs: categorySongs,
    },
  };
}

export function buildSongSeoMeta(song, baseUrl, publishedSongs) {
  const cleanBase = String(baseUrl || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const effective = getEffectiveSongSeo(song, publishedSongs);
  const canonicalUrl = `${cleanBase}${effective.path}`;
  const categoryPath = getCategoryPath(song.category);
  const categoryUrl = `${cleanBase}${categoryPath}`;
  const related = publishedSongs
    .filter((other) => other.id !== song.id && other.category === song.category)
    .slice(0, 8);

  const lyricsParagraphs = String(song.hindiLyrics || '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
    .join('');

  const relatedHtml = related
    .map(
      (item) =>
        `<li><a href="${escapeHtml(getSongPath(item, publishedSongs))}">${escapeHtml(
          item.title
        )}</a></li>`
    )
    .join('');

  return {
    title: effective.title,
    description: effective.description,
    canonicalUrl,
    ogType: 'article',
    imageUrl: `${cleanBase}/share-logo.jpg?v=2`,
    robots: INDEX_FOLLOW_ROBOTS,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildWebsiteJsonLd(cleanBase),
        buildBreadcrumbJsonLd([
          { name: 'Home', url: `${cleanBase}/` },
          { name: song.category, url: categoryUrl },
          { name: song.title, url: canonicalUrl },
        ]),
        {
          '@type': 'MusicComposition',
          name: song.title,
          url: canonicalUrl,
          inLanguage: 'hi',
          genre: [song.category, song.ragaGenre],
          description: effective.description,
          isPartOf: { '@id': `${cleanBase}/#website` },
          ...(song.singer
            ? { composer: { '@type': 'Person', name: song.singer } }
            : {}),
          ...(song.hindiLyrics
            ? {
                lyrics: {
                  '@type': 'CreativeWork',
                  inLanguage: 'hi',
                  text: song.hindiLyrics.slice(0, 5000),
                },
              }
            : {}),
        },
      ],
    },
    ssrBodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;color:#fff;font-family:sans-serif">
      <nav aria-label="Breadcrumb">
        <a href="/">Home</a> &rsaquo;
        <a href="${escapeHtml(categoryPath)}">${escapeHtml(song.category)}</a> &rsaquo;
        <span>${escapeHtml(song.title)}</span>
      </nav>
      <article>
        <header>
          <h1>${escapeHtml(song.title)}</h1>
          <p>Category: <a href="${escapeHtml(categoryPath)}">${escapeHtml(
            song.category
          )}</a> | Scale / Raga: ${escapeHtml(song.ragaGenre)} | Tempo: ${escapeHtml(
            song.speed || 'Medium'
          )}${song.singer ? ` | Singer: ${escapeHtml(song.singer)}` : ''}</p>
        </header>
        <section>
          <h2>${escapeHtml(song.title)} Hindi Lyrics</h2>
          ${lyricsParagraphs || '<p>Lyrics coming soon.</p>'}
        </section>
      </article>
      ${
        relatedHtml
          ? `<aside><h2>More ${escapeHtml(song.category)} Lyrics</h2><ul>${relatedHtml}</ul></aside>`
          : ''
      }
      <p><a href="${escapeHtml(categoryPath)}">Browse all ${escapeHtml(
        song.category
      )}</a> | <a href="/">Back to ${escapeHtml(SITE_NAME)} Home</a></p>
    </main>`,
    preloadPayload: {
      routeType: 'song',
      slug: effective.slug,
      song,
      relatedSongs: related,
    },
  };
}

export function applySeoToHtmlTemplate(templateHtml, meta) {
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeImage = escapeHtml(meta.imageUrl);
  const safeRobots = escapeHtml(meta.robots || INDEX_FOLLOW_ROBOTS);
  const jsonLdScript = `<script type="application/ld+json" id="seo-structured-data">${safeJsonForHtml(
    meta.jsonLd
  )}</script>`;

  let html = String(templateHtml);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );

  html = html.replace(
    /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );

  // Set exact self-referencing canonical or remove canonical on 404/noindex pages
  if (meta.canonicalUrl) {
    const safeCanonical = escapeHtml(meta.canonicalUrl);
    if (/<link\s+rel="canonical"/i.test(html)) {
      html = html.replace(
        /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/i,
        `<link rel="canonical" href="${safeCanonical}" />`
      );
    } else {
      html = html.replace('</head>', `    <link rel="canonical" href="${safeCanonical}" />\n  </head>`);
    }
    html = html.replace(
      /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:url" content="${safeCanonical}" />`
    );
  } else {
    html = html.replace(/<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>\s*/gi, '');
    html = html.replace(/<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>\s*/gi, '');
  }

  html = html
    .replace(
      /<meta\s+property="og:type"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtml(meta.ogType || 'website')}" />`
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
    )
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

  if (/<script\s+type="application\/ld\+json"[\s\S]*?<\/script>/i.test(html)) {
    html = html.replace(/<script\s+type="application\/ld\+json"[\s\S]*?<\/script>/i, jsonLdScript);
  } else {
    html = html.replace('</head>', `    ${jsonLdScript}\n  </head>`);
  }

  if (meta.preloadPayload) {
    const preloadScript = `<script id="__SEO_PRELOAD__" type="application/json">${safeJsonForHtml(
      meta.preloadPayload
    )}</script>`;
    html = html.replace('</head>', `    ${preloadScript}\n  </head>`);
  }

  if (meta.ssrBodyHtml) {
    html = html.replace(/<div id="root"><\/div>/i, `<div id="root">${meta.ssrBodyHtml}</div>`);
  }

  return html;
}

export function buildSitemapXml(baseUrl, publishedSongs) {
  const cleanOrigin = String(baseUrl || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const nowMs = Date.now();
  const today = new Date(nowMs).toISOString().split('T')[0];
  const safeDate = (ms) => {
    if (!ms || !Number.isFinite(ms)) return today;
    return new Date(Math.min(ms, nowMs)).toISOString().split('T')[0];
  };
  const entries = [];

  entries.push({
    loc: `${cleanOrigin}/`,
    lastmod: today,
    changefreq: 'daily',
    priority: '1.0',
  });

  for (const cat of PUBLIC_SEO_CATEGORIES) {
    const catSongs = publishedSongs.filter((s) => s.category === cat);
    const latestMs = catSongs.reduce((max, s) => Math.max(max, s.updatedAtMs || 0), 0);
    const lastmod = latestMs > 0 ? safeDate(latestMs) : today;
    entries.push({
      loc: `${cleanOrigin}${getCategoryPath(cat)}`,
      lastmod,
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  const seen = new Set(entries.map((e) => e.loc));
  for (const song of publishedSongs) {
    if (!isPublishedPublicSong(song)) continue;
    const loc = `${cleanOrigin}${getSongPath(song, publishedSongs)}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const lastmod = safeDate(song.updatedAtMs);
    entries.push({
      loc,
      lastmod,
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  const body = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(
          entry.lastmod
        )}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${
          entry.priority
        }</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
