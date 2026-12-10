import {
  SONG_CATEGORIES,
  SONG_LIMITS,
  type RagaGenre,
  type Song,
  type SongCategory,
  type SongSpeed,
  type SongVisibility,
} from '../types/song.ts';

export const SITE_NAME = 'My Songs Lyrics';
export const SITE_DEFAULT_TITLE =
  'My Songs Lyrics – Hindi Wedding, Band Party & Bhajan Lyrics';
export const SITE_DEFAULT_DESCRIPTION =
  'Read Hindi performing lyrics for Wedding Songs, Band Party, Orchestra, Mayra, Rajasthani Mand, Garba, Bhajan & Bollywood organized by Major, Minor, Sarang and speed.';

/**
 * Public crawlable categories (strictly excludes personal 'My show playlist').
 */
export const PUBLIC_SEO_CATEGORIES: readonly SongCategory[] = SONG_CATEGORIES.filter(
  (cat) => cat !== 'My show playlist'
);

export const CATEGORY_TO_SLUG: Record<SongCategory, string> = {
  'Wedding Songs': 'wedding-songs',
  'Birthday songs': 'birthday-songs',
  'Band Party Song': 'band-party-song',
  'Orchestra Collection': 'orchestra-collection',
  'Mayra Songs': 'mayra-songs',
  'Rajasthani Mand': 'rajasthani-mand',
  'Garba , Dandiya Songs': 'garba-dandiya-songs',
  'Jain songs': 'jain-songs',
  'Hindi bhajan': 'hindi-bhajan',
  'Bollywood songs': 'bollywood-songs',
  Qawwali: 'qawwali',
  'My show playlist': 'my-show-playlist',
};

export const CATEGORY_SEO_META: Record<
  SongCategory,
  { displayTitle: string; hindiLabel: string; description: string }
> = {
  'Wedding Songs': {
    displayTitle: 'Wedding Songs Hindi Lyrics',
    hindiLabel: 'वेडिंग सॉन्ग्स',
    description:
      'Browse performing Hindi Wedding Songs lyrics for sangeet, baraat, phere, and live band performances arranged by Major, Minor, Sarang scale and speed.',
  },
  'Birthday songs': {
    displayTitle: 'Birthday Songs Hindi Lyrics',
    hindiLabel: 'बर्थडे सॉन्ग्स',
    description:
      'Discover Hindi Birthday Songs lyrics for live celebrations, orchestra shows, and family parties organized by scale and tempo on My Songs Lyrics.',
  },
  'Band Party Song': {
    displayTitle: 'Band Party Songs Hindi Lyrics',
    hindiLabel: 'बैंड पार्टी सॉन्ग',
    description:
      'Explore popular Band Party Song Hindi lyrics for baraat, processions, and brass band performances sorted by Major, Minor, Sarang and tempo.',
  },
  'Orchestra Collection': {
    displayTitle: 'Orchestra Collection Hindi Lyrics',
    hindiLabel: 'ऑर्केस्ट्रा कलेक्शन',
    description:
      'Read stage-ready Orchestra Collection Hindi lyrics with Major, Minor, and Sarang scale tags and Fast, Medium, Slow tempo classification.',
  },
  'Mayra Songs': {
    displayTitle: 'Mayra Songs Hindi Lyrics',
    hindiLabel: 'मायरा सॉन्ग्स',
    description:
      'Traditional and performing Mayra Songs Hindi lyrics for wedding functions and Rajasthani ceremonies, organized cleanly for live singers.',
  },
  'Rajasthani Mand': {
    displayTitle: 'Rajasthani Mand Songs Hindi Lyrics',
    hindiLabel: 'राजस्थानी मांड',
    description:
      'Authentic Rajasthani Mand folk songs Hindi lyrics for cultural programs, stage shows, and live singing arranged by raga and tempo.',
  },
  'Garba , Dandiya Songs': {
    displayTitle: 'Garba & Dandiya Songs Hindi Lyrics',
    hindiLabel: 'गरबा और डांडिया सॉन्ग्स',
    description:
      'Energetic Garba and Dandiya Songs Hindi lyrics for Navratri nights, dandiya raas, and orchestra shows arranged by scale and speed.',
  },
  'Jain songs': {
    displayTitle: 'Jain Songs & Stavan Hindi Lyrics',
    hindiLabel: 'जैन सॉन्ग्स',
    description:
      'Devotional Jain Songs and Bhajan Hindi lyrics for bhakti sandhya, paryushan, and live spiritual performances on My Songs Lyrics.',
  },
  'Hindi bhajan': {
    displayTitle: 'Hindi Bhajan Lyrics Collection',
    hindiLabel: 'हिंदी भजन',
    description:
      'Read soulful Hindi Bhajan lyrics for jagran, bhajan sandhya, and mandali performances sorted by Major, Minor, Sarang scale and speed.',
  },
  'Bollywood songs': {
    displayTitle: 'Bollywood Songs Hindi Lyrics',
    hindiLabel: 'बॉलीवुड सॉन्ग्स',
    description:
      'Explore evergreen and hit Bollywood Songs Hindi lyrics for live singers, stage shows, and orchestra parties organized by scale and speed.',
  },
  Qawwali: {
    displayTitle: 'Qawwali Hindi Lyrics Collection',
    hindiLabel: 'क़व्वाली',
    description:
      'Classic and Sufi Qawwali Hindi lyrics for live mehfils, stage programs, and orchestra performances arranged by Major, Minor, and Sarang.',
  },
  'My show playlist': {
    displayTitle: 'My Show Playlist',
    hindiLabel: 'मेरी शो प्लेलिस्ट',
    description: 'Private personal show playlist for signed-in performers.',
  },
};

export function getCategorySlug(category: SongCategory): string {
  return CATEGORY_TO_SLUG[category] || 'wedding-songs';
}

export function getCategoryBySlug(slug: string): SongCategory | null {
  const normalized = slug.trim().toLowerCase();
  for (const cat of PUBLIC_SEO_CATEGORIES) {
    if (CATEGORY_TO_SLUG[cat] === normalized) {
      return cat;
    }
  }
  return null;
}

const DEVANAGARI_CONSONANTS: Record<string, string> = {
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
  क़: 'q',
  ख़: 'kh',
  ग़: 'gh',
  ज़: 'z',
  ड़: 'r',
  ढ़: 'rh',
  फ़: 'f',
  ळ: 'l',
};

const DEVANAGARI_VOWELS: Record<string, string> = {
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

const DEVANAGARI_MATRAS: Record<string, string> = {
  'ा': 'a',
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
  'ं': 'n',
  'ँ': 'n',
  'ः': 'h',
  '्': '',
};

const DEVANAGARI_DIGITS: Record<string, string> = {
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

/**
 * Transliterates Hindi Devanagari characters into clean, readable ASCII for SEO URLs.
 */
export function transliterateDevanagari(input: string): string {
  const chars = Array.from(input.normalize('NFC'));
  let out = '';

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (DEVANAGARI_CONSONANTS[ch]) {
      out += DEVANAGARI_CONSONANTS[ch];
      if (next && next === '्') {
        i += 1; // Halant suppresses inherent 'a'
      } else if (next && DEVANAGARI_MATRAS[next] !== undefined) {
        out += DEVANAGARI_MATRAS[next];
        i += 1;
      } else if (next && (DEVANAGARI_CONSONANTS[next] || DEVANAGARI_VOWELS[next])) {
        out += 'a';
      }
      continue;
    }

    if (DEVANAGARI_VOWELS[ch]) {
      out += DEVANAGARI_VOWELS[ch];
      continue;
    }

    if (DEVANAGARI_MATRAS[ch] !== undefined) {
      out += DEVANAGARI_MATRAS[ch];
      continue;
    }

    if (DEVANAGARI_DIGITS[ch]) {
      out += DEVANAGARI_DIGITS[ch];
      continue;
    }

    out += ch;
  }

  return out;
}

/**
 * Generates a clean, lowercase, hyphen-separated ASCII SEO slug.
 */
export function sanitizeSeoSlug(raw: string): string {
  if (!raw) return '';
  const ascii = transliterateDevanagari(raw)
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, SONG_LIMITS.SEO_SLUG_MAX);
  return ascii.replace(/-+$/, '');
}

export function isPublishedPublicSong(song: {
  visibility?: SongVisibility | string;
  category?: string;
  title?: string;
  singer?: string;
}): boolean {
  if (song.visibility && song.visibility !== 'public') return false;
  if (song.category === 'My show playlist') return false;
  if (song.singer === '__RHYTHM_LIST__' || song.singer === '__AD_CONFIG__') return false;
  if (
    typeof song.title === 'string' &&
    (song.title.startsWith('__RHYTHM_LIST__::') || song.title === '__AD_CONFIG__::site')
  ) {
    return false;
  }
  return Boolean(song.title && song.title.trim().length > 0);
}

/**
 * Computes a stable, unique, SEO-friendly slug for a song.
 * Uses admin's custom seoSlug if provided, otherwise derives a readable slug from title
 * plus a short deterministic suffix from the song ID when needed to avoid duplicate URLs.
 */
export function getSongCanonicalSlug(
  song: Pick<Song, 'id' | 'title' | 'seoSlug'>,
  allSongs?: Pick<Song, 'id' | 'title' | 'seoSlug'>[]
): string {
  const custom = sanitizeSeoSlug(song.seoSlug || '');
  if (custom) return custom;

  const base = sanitizeSeoSlug(song.title) || 'hindi-song';
  const shortId = song.id
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(-6);

  if (allSongs && allSongs.length > 0) {
    const hasCollision = allSongs.some((other) => {
      if (other.id === song.id) return false;
      const otherSlug = sanitizeSeoSlug(other.seoSlug || '') || sanitizeSeoSlug(other.title);
      return otherSlug === base;
    });
    if (hasCollision && shortId) {
      return `${base.slice(0, SONG_LIMITS.SEO_SLUG_MAX - shortId.length - 1)}-${shortId}`;
    }
  }

  return base;
}

export function getSongPath(
  song: Pick<Song, 'id' | 'title' | 'seoSlug'>,
  allSongs?: Pick<Song, 'id' | 'title' | 'seoSlug'>[]
): string {
  return `/songs/${getSongCanonicalSlug(song, allSongs)}`;
}

export function getCategoryPath(category: SongCategory): string {
  return `/category/${getCategorySlug(category)}`;
}

export function findSongBySlug(songs: Song[], rawSlug: string): Song | null {
  const target = sanitizeSeoSlug(decodeURIComponentSafe(rawSlug));
  if (!target) return null;

  // 1. Exact match against explicit seoSlug or computed canonical slug
  for (const song of songs) {
    if (!isPublishedPublicSong(song)) continue;
    const canonical = getSongCanonicalSlug(song, songs);
    if (canonical === target) return song;
  }

  // 2. Match against base title slug or direct ID fallback
  for (const song of songs) {
    if (!isPublishedPublicSong(song)) continue;
    if (song.id.toLowerCase() === target) return song;
    const base = sanitizeSeoSlug(song.title);
    if (base === target) return song;
    const shortId = song.id
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(-6);
    if (shortId && `${base}-${shortId}` === target) return song;
  }

  return null;
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export interface SongSeoSuggestionInput {
  title: string;
  singer?: string;
  category: SongCategory;
  ragaGenre: RagaGenre;
  speed: SongSpeed;
  hindiLyrics?: string;
}

export interface SongSeoSuggestions {
  seoTitle: string;
  seoDescription: string;
  seoSlug: string;
}

/**
 * Automatically generates search-optimized SEO Title (30-60 chars ideal),
 * Meta Description (120-160 chars ideal), and readable slug for any song.
 */
export function generateSongSeoSuggestions(input: SongSeoSuggestionInput): SongSeoSuggestions {
  const title = input.title.trim() || 'Hindi Song';
  const singer = (input.singer || '').trim();
  const category = input.category;
  const raga = input.ragaGenre || 'Major';
  const speed = input.speed || 'Medium';

  // Unique SEO Title (target <= 60 chars when possible)
  const hasLyricsWord = /lyrics|लिरिक्स/i.test(title);
  const candidateFull = hasLyricsWord
    ? `${title} (${category}) – ${SITE_NAME}`
    : `${title} Hindi Lyrics – ${category} | ${SITE_NAME}`;
  const candidateShort = hasLyricsWord
    ? `${title} – ${SITE_NAME}`
    : `${title} Lyrics – ${SITE_NAME}`;
  const seoTitle = (
    candidateFull.length <= 65
      ? candidateFull
      : candidateShort.length <= 65
        ? candidateShort
        : `${title.slice(0, 42).trim()} Lyrics – ${SITE_NAME}`
  ).slice(0, SONG_LIMITS.SEO_TITLE_MAX);

  // Meta Description using song name, category, singer, raga/scale, speed & first lyric line
  const firstLyricLine = (input.hindiLyrics || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 6);

  const singerPart = singer ? ` sung by ${singer}` : '';
  let desc = `Read complete Hindi lyrics of ${title}${singerPart} in ${category} (${raga} scale, ${speed} tempo) on ${SITE_NAME}.`;
  if (firstLyricLine && desc.length < 120) {
    const snippet = firstLyricLine.slice(0, 46).trim();
    desc = `${desc} "${snippet}..."`;
  }
  const seoDescription = desc.slice(0, 160).trim();

  // Readable ASCII SEO slug
  const rawSlugSource = hasLyricsWord ? title : `${title} lyrics`;
  const seoSlug = sanitizeSeoSlug(rawSlugSource) || sanitizeSeoSlug(title) || 'hindi-song-lyrics';

  return {
    seoTitle,
    seoDescription,
    seoSlug,
  };
}

export function getEffectiveSongSeo(
  song: Song,
  allSongs?: Song[]
): {
  title: string;
  description: string;
  slug: string;
  path: string;
} {
  const auto = generateSongSeoSuggestions({
    title: song.title,
    singer: song.singer,
    category: song.category,
    ragaGenre: song.ragaGenre,
    speed: song.speed || 'Medium',
    hindiLyrics: song.hindiLyrics,
  });

  const title = (song.seoTitle || '').trim() || auto.seoTitle;
  const description = (song.seoDescription || '').trim() || auto.seoDescription;
  const slug = getSongCanonicalSlug(song, allSongs);
  const path = `/songs/${slug}`;

  return { title, description, slug, path };
}

export function buildWebsiteJsonLd(baseUrl: string): Record<string, unknown> {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    '@type': 'WebSite',
    '@id': `${normalizedBase}/#website`,
    name: SITE_NAME,
    alternateName: 'माय सॉन्ग्स लिरिक्स',
    url: `${normalizedBase}/`,
    inLanguage: ['hi', 'en'],
    description: SITE_DEFAULT_DESCRIPTION,
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; url: string }[]
): Record<string, unknown> {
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

export function buildSongPageJsonLd(
  song: Song,
  baseUrl: string,
  canonicalUrl: string,
  seoDescription: string
): Record<string, unknown> {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const categoryUrl = `${normalizedBase}${getCategoryPath(song.category)}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebsiteJsonLd(normalizedBase),
      buildBreadcrumbJsonLd([
        { name: 'Home', url: `${normalizedBase}/` },
        { name: song.category, url: categoryUrl },
        { name: song.title, url: canonicalUrl },
      ]),
      {
        '@type': 'MusicComposition',
        name: song.title,
        url: canonicalUrl,
        inLanguage: 'hi',
        genre: [song.category, song.ragaGenre],
        musicalKey: song.ragaGenre,
        description: seoDescription,
        ...(song.singer.trim()
          ? {
              composer: {
                '@type': 'Person',
                name: song.singer.trim(),
              },
            }
          : {}),
        dateModified: new Date(song.updatedAtMs || Date.now()).toISOString(),
        isPartOf: {
          '@id': `${normalizedBase}/#website`,
        },
      },
    ],
  };
}

export function buildCategoryPageJsonLd(
  category: SongCategory,
  baseUrl: string,
  canonicalUrl: string,
  description: string
): Record<string, unknown> {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebsiteJsonLd(normalizedBase),
      buildBreadcrumbJsonLd([
        { name: 'Home', url: `${normalizedBase}/` },
        { name: category, url: canonicalUrl },
      ]),
      {
        '@type': 'CollectionPage',
        name: CATEGORY_SEO_META[category]?.displayTitle || category,
        url: canonicalUrl,
        description,
        inLanguage: ['hi', 'en'],
        isPartOf: {
          '@id': `${normalizedBase}/#website`,
        },
      },
    ],
  };
}

export function buildHomepageJsonLd(baseUrl: string): Record<string, unknown> {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebsiteJsonLd(normalizedBase),
      buildBreadcrumbJsonLd([{ name: 'Home', url: `${normalizedBase}/` }]),
      {
        '@type': 'WebApplication',
        name: SITE_NAME,
        alternateName: 'माय सॉन्ग्स लिरिक्स',
        url: `${normalizedBase}/`,
        applicationCategory: 'MusicApplication',
        operatingSystem: 'All',
        inLanguage: ['hi', 'en'],
        description: SITE_DEFAULT_DESCRIPTION,
      },
    ],
  };
}
