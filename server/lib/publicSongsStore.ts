import fs from 'node:fs';
import path from 'node:path';
import {
  RAGA_GENRES,
  SONG_CATEGORIES,
  SONG_LIMITS,
  SONG_SPEEDS,
  type RagaGenre,
  type Song,
  type SongCategory,
  type SongSpeed,
} from '../../src/types/song.ts';
import {
  isPublishedPublicSong,
  sanitizeSeoSlug,
} from '../../src/lib/seo.ts';

const FIREBASE_PROJECT_ID = (process.env.FIREBASE_PROJECT_ID || 'my-songs-lyrics').trim();
const SEO_CACHE_FILE = path.resolve(process.cwd(), '.data', 'seo-public-songs.json');
const FIRESTORE_CACHE_TTL_MS = 60 * 1000;
const MAX_PUBLIC_SONGS = 1000;

interface FirestoreValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
}

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

function readString(fields: Record<string, FirestoreValue>, key: string): string {
  const val = fields[key];
  return typeof val?.stringValue === 'string' ? val.stringValue : '';
}

function readBool(fields: Record<string, FirestoreValue>, key: string): boolean {
  return fields[key]?.booleanValue === true;
}

function readTimestampMs(
  fields: Record<string, FirestoreValue>,
  key: string,
  fallbackIso?: string
): number {
  const raw = fields[key]?.timestampValue || fallbackIso;
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

function safeCategory(value: string): SongCategory {
  return (SONG_CATEGORIES as readonly string[]).includes(value)
    ? (value as SongCategory)
    : 'Wedding Songs';
}

function safeRaga(value: string): RagaGenre {
  return (RAGA_GENRES as readonly string[]).includes(value)
    ? (value as RagaGenre)
    : 'Major';
}

function safeSpeed(value: string): SongSpeed {
  return (SONG_SPEEDS as readonly string[]).includes(value)
    ? (value as SongSpeed)
    : 'Medium';
}

function sanitizeSyncedSong(raw: unknown): Song | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const id = typeof rec.id === 'string' ? rec.id.trim().slice(0, 128) : '';
  const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, SONG_LIMITS.TITLE_MAX) : '';
  if (!id || !title) return null;

  const visibility =
    rec.visibility === 'draft' || rec.visibility === 'private' ? rec.visibility : 'public';
  const category = safeCategory(typeof rec.category === 'string' ? rec.category : '');
  const singer =
    typeof rec.singer === 'string' ? rec.singer.trim().slice(0, SONG_LIMITS.SINGER_MAX) : '';

  // Strictly refuse non-public, draft, private, My show playlist, or internal utility records
  if (!isPublishedPublicSong({ visibility, category, title, singer })) {
    return null;
  }

  return {
    id,
    ownerId: 'public',
    title,
    singer,
    category,
    ragaGenre: safeRaga(typeof rec.ragaGenre === 'string' ? rec.ragaGenre : 'Major'),
    speed: safeSpeed(typeof rec.speed === 'string' ? rec.speed : 'Medium'),
    hindiLyrics:
      typeof rec.hindiLyrics === 'string'
        ? rec.hindiLyrics.slice(0, SONG_LIMITS.HINDI_LYRICS_MAX)
        : '',
    englishLyrics: '',
    musicalNotes: '',
    isFavourite: Boolean(rec.isFavourite),
    visibility: 'public',
    seoTitle:
      typeof rec.seoTitle === 'string'
        ? rec.seoTitle.trim().slice(0, SONG_LIMITS.SEO_TITLE_MAX)
        : undefined,
    seoDescription:
      typeof rec.seoDescription === 'string'
        ? rec.seoDescription.trim().slice(0, SONG_LIMITS.SEO_DESCRIPTION_MAX)
        : undefined,
    seoSlug:
      typeof rec.seoSlug === 'string'
        ? sanitizeSeoSlug(rec.seoSlug) || undefined
        : undefined,
    createdAtMs: typeof rec.createdAtMs === 'number' && Number.isFinite(rec.createdAtMs)
      ? rec.createdAtMs
      : Date.now(),
    updatedAtMs: typeof rec.updatedAtMs === 'number' && Number.isFinite(rec.updatedAtMs)
      ? rec.updatedAtMs
      : Date.now(),
  };
}

function loadSyncedCacheFromDisk(): Song[] {
  try {
    if (!fs.existsSync(SEO_CACHE_FILE)) return [];
    const raw = fs.readFileSync(SEO_CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => sanitizeSyncedSong(item))
      .filter((item): item is Song => item !== null)
      .slice(0, MAX_PUBLIC_SONGS);
  } catch {
    return [];
  }
}

let syncedAdminSongs: Song[] = loadSyncedCacheFromDisk();
let firestoreCache: { songs: Song[]; fetchedAtMs: number } | null = null;

function saveSyncedCacheToDisk(): void {
  try {
    fs.mkdirSync(path.dirname(SEO_CACHE_FILE), { recursive: true });
    fs.writeFileSync(SEO_CACHE_FILE, JSON.stringify(syncedAdminSongs, null, 2), 'utf8');
  } catch {
    // Keep in-memory cache active even if disk is read-only
  }
}

/**
 * Updates the server-side SEO index with verified admin-published public songs.
 * Automatically filters out drafts, private songs, and My show playlist entries.
 */
export function updateAdminSyncedPublicSongs(rawSongs: unknown[]): number {
  const byId = new Map<string, Song>();
  for (const item of rawSongs) {
    const clean = sanitizeSyncedSong(item);
    if (clean) {
      byId.set(clean.id, clean);
    }
  }
  syncedAdminSongs = Array.from(byId.values())
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    .slice(0, MAX_PUBLIC_SONGS);
  saveSyncedCacheToDisk();
  // Invalidate Firestore cache so updated SEO metadata reflects immediately
  firestoreCache = null;
  return syncedAdminSongs.length;
}

/**
 * Fetches published public songs directly from Firebase Firestore REST API
 * using only the public project ID (never requires or exposes private Firebase secrets).
 * Respects Firestore Security Rules (`visibility == 'public'`).
 */
async function fetchPublishedSongsFromFirestoreRest(): Promise<Song[]> {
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

    if (!response.ok) {
      return [];
    }

    const rows = (await response.json()) as { document?: FirestoreDocument }[];
    if (!Array.isArray(rows)) return [];

    const results: Song[] = [];
    for (const row of rows) {
      const doc = row.document;
      if (!doc?.name || !doc.fields) continue;
      const segments = doc.name.split('/');
      const docId = segments[segments.length - 1] || '';
      if (!docId) continue;

      const fields = doc.fields;
      const title = readString(fields, 'title').trim().slice(0, SONG_LIMITS.TITLE_MAX);
      const singer = readString(fields, 'singer').trim().slice(0, SONG_LIMITS.SINGER_MAX);
      const category = safeCategory(readString(fields, 'category'));
      const visibility = readString(fields, 'visibility') || 'public';

      if (!isPublishedPublicSong({ visibility, category, title, singer })) {
        continue;
      }

      const seoSlug = sanitizeSeoSlug(readString(fields, 'seoSlug'));
      results.push({
        id: docId,
        ownerId: 'public',
        title,
        singer,
        category,
        ragaGenre: safeRaga(readString(fields, 'ragaGenre')),
        speed: safeSpeed(readString(fields, 'speed') || 'Medium'),
        hindiLyrics: readString(fields, 'hindiLyrics').slice(0, SONG_LIMITS.HINDI_LYRICS_MAX),
        englishLyrics: '',
        musicalNotes: '',
        isFavourite: readBool(fields, 'isFavourite'),
        visibility: 'public',
        seoTitle: readString(fields, 'seoTitle').trim().slice(0, SONG_LIMITS.SEO_TITLE_MAX) || undefined,
        seoDescription:
          readString(fields, 'seoDescription').trim().slice(0, SONG_LIMITS.SEO_DESCRIPTION_MAX) ||
          undefined,
        seoSlug: seoSlug || undefined,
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

/**
 * Returns all published public songs from live Firebase Firestore merged with
 * the verified Admin SEO metadata cache (never includes drafts, private songs, or PII).
 */
export async function getPublishedPublicSongs(): Promise<Song[]> {
  const now = Date.now();
  let liveSongs: Song[] = [];

  if (firestoreCache && now - firestoreCache.fetchedAtMs < FIRESTORE_CACHE_TTL_MS) {
    liveSongs = firestoreCache.songs;
  } else {
    liveSongs = await fetchPublishedSongsFromFirestoreRest();
    firestoreCache = { songs: liveSongs, fetchedAtMs: now };
  }

  if (liveSongs.length === 0) {
    return syncedAdminSongs;
  }

  // Merge live Firestore songs with any locally synced SEO fields (in case Firestore rules aren't updated yet)
  const syncedById = new Map<string, Song>();
  for (const s of syncedAdminSongs) {
    syncedById.set(s.id, s);
  }

  const merged: Song[] = liveSongs.map((live) => {
    const synced = syncedById.get(live.id);
    if (!synced) return live;
    return {
      ...live,
      seoTitle: live.seoTitle || synced.seoTitle,
      seoDescription: live.seoDescription || synced.seoDescription,
      seoSlug: live.seoSlug || synced.seoSlug,
    };
  });

  merged.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  return merged;
}
