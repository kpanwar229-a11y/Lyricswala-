import { PUBLISHED_SONGS_FALLBACK } from './_publishedSongsData.js';

const DEFAULT_SITE_ORIGIN = 'https://lyricswalaindia.vercel.app';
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

/**
 * Fetches live published public songs from Firebase Firestore REST API
 * using only the public project ID (no private secrets, respects firestore.rules).
 */
export async function fetchLivePublicSongsFromFirestore() {
  if (!FIREBASE_PROJECT_ID || !/^[a-z0-9-]+$/i.test(FIREBASE_PROJECT_ID)) {
    return [];
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/(default)/documents:runQuery`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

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

function escapeXml(input) {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(baseUrl, publishedSongs) {
  const cleanOrigin = String(baseUrl || DEFAULT_SITE_ORIGIN).replace(/\/+$/, '');
  const today = new Date().toISOString().split('T')[0];
  const entries = [];

  // 1. Homepage
  entries.push({
    loc: `${cleanOrigin}/`,
    lastmod: today,
    changefreq: 'daily',
    priority: '1.0',
  });

  // 2. Public Category Pages (excludes private My show playlist)
  for (const cat of PUBLIC_SEO_CATEGORIES) {
    const catSongs = publishedSongs.filter((s) => s.category === cat);
    const latestMs = catSongs.reduce((max, s) => Math.max(max, s.updatedAtMs || 0), 0);
    const lastmod = latestMs > 0 ? new Date(latestMs).toISOString().split('T')[0] : today;
    entries.push({
      loc: `${cleanOrigin}${getCategoryPath(cat)}`,
      lastmod,
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  // 3. Published Public Song Pages (excludes drafts, private songs & My show playlist)
  const seen = new Set(entries.map((e) => e.loc));
  for (const song of publishedSongs) {
    if (!isPublishedPublicSong(song)) continue;
    const loc = `${cleanOrigin}${getSongPath(song, publishedSongs)}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const lastmod =
      song.updatedAtMs && Number.isFinite(song.updatedAtMs)
        ? new Date(song.updatedAtMs).toISOString().split('T')[0]
        : today;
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
