import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  RAGA_GENRES,
  RagaGenre,
  Song,
  SONG_CATEGORIES,
  SONG_LIMITS,
  SONG_SPEEDS,
  SongCategory,
  SongDraft,
  SongSpeed,
  SONG_VISIBILITIES,
  SongVisibility,
} from '../types/song';
import { sanitizeSeoSlug } from './seo';

import {
  createEmptyRhythmLists,
  isValidSpecialRhythmId,
  parseRhythmSongLines,
  RhythmSongLists,
  SPECIAL_RHYTHMS,
  SpecialRhythmId,
} from '../types/rhythm';

const LOCAL_STORAGE_KEY = 'my_songs_lyrics_local_v1';
const LOCAL_SPEED_FALLBACK_KEY = 'my_songs_lyrics_speed_map_v1';
const LOCAL_SEO_FALLBACK_KEY = 'my_songs_lyrics_seo_map_v1';
const LOCAL_RHYTHM_LISTS_KEY = 'my_songs_lyrics_rhythm_lists_v1';
const USER_SHOW_PLAYLIST_KEY_PREFIX = 'my_songs_lyrics_user_show_playlist_v1::';
const LEGACY_LATA_SEED_FLAG = 'my_songs_lyrics_seed_lata_v1';
const LEGACY_ALL_CATEGORIES_SEED_FLAG = 'my_songs_lyrics_seed_all_categories_v2';
const SONGS_COLLECTION = 'songs';
const USERS_COLLECTION = 'users';
const USER_SHOW_PLAYLIST_SUBCOLLECTION = 'showPlaylist';
const RHYTHM_LIST_SINGER_MARKER = '__RHYTHM_LIST__';
const RHYTHM_LIST_TITLE_PREFIX = '__RHYTHM_LIST__::';
const AD_CONFIG_SINGER_MARKER = '__AD_CONFIG__';
const AD_CONFIG_TITLE = '__AD_CONFIG__::site';

export function isBundledPreloadedSongId(id: string): boolean {
  return id.startsWith('cat-') || id.startsWith('catalog-') || id.startsWith('starter-');
}

function isRhythmListDoc(data: Record<string, unknown>): boolean {
  return (
    data.singer === RHYTHM_LIST_SINGER_MARKER ||
    (typeof data.title === 'string' && data.title.startsWith(RHYTHM_LIST_TITLE_PREFIX))
  );
}

function extractRhythmId(data: Record<string, unknown>): SpecialRhythmId | null {
  if (typeof data.title !== 'string') return null;
  if (!data.title.startsWith(RHYTHM_LIST_TITLE_PREFIX)) return null;
  const raw = data.title.slice(RHYTHM_LIST_TITLE_PREFIX.length).trim();
  return isValidSpecialRhythmId(raw) ? raw : null;
}

export function loadLocalRhythmLists(): RhythmSongLists {
  const empty = createEmptyRhythmLists();
  try {
    const raw = window.localStorage.getItem(LOCAL_RHYTHM_LISTS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty;
    const record = parsed as Record<string, unknown>;
    for (const item of SPECIAL_RHYTHMS) {
      const val = record[item.id];
      if (Array.isArray(val)) {
        empty[item.id] = val
          .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
          .map((entry) => entry.trim().slice(0, 180));
      }
    }
    return empty;
  } catch {
    return empty;
  }
}

export function saveLocalRhythmLists(lists: RhythmSongLists): void {
  try {
    window.localStorage.setItem(LOCAL_RHYTHM_LISTS_KEY, JSON.stringify(lists));
  } catch {
    // Ignore storage quota issues
  }
}

function isAdConfigDoc(data: Record<string, unknown>): boolean {
  return data.singer === AD_CONFIG_SINGER_MARKER || data.title === AD_CONFIG_TITLE;
}

function loadSpeedFallbackMap(): Record<string, SongSpeed> {
  try {
    const raw = window.localStorage.getItem(LOCAL_SPEED_FALLBACK_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, SongSpeed> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && (SONG_SPEEDS as readonly string[]).includes(v)) {
        out[k] = v as SongSpeed;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveSpeedFallback(songId: string, speed: SongSpeed): void {
  try {
    const current = loadSpeedFallbackMap();
    current[songId] = speed;
    window.localStorage.setItem(LOCAL_SPEED_FALLBACK_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

interface SongSeoFallbackEntry {
  seoTitle?: string;
  seoDescription?: string;
  seoSlug?: string;
  visibility?: SongVisibility;
}

function loadSeoFallbackMap(): Record<string, SongSeoFallbackEntry> {
  try {
    const raw = window.localStorage.getItem(LOCAL_SEO_FALLBACK_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, SongSeoFallbackEntry>;
  } catch {
    return {};
  }
}

function saveSeoFallback(songId: string, entry: SongSeoFallbackEntry): void {
  try {
    const current = loadSeoFallbackMap();
    current[songId] = entry;
    window.localStorage.setItem(LOCAL_SEO_FALLBACK_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}


const LEGACY_CATEGORY_MAP: Record<string, SongCategory> = {
  Bollywood: 'Bollywood songs',
  Bhakti: 'Hindi bhajan',
  Folk: 'Rajasthani Mand',
  Ghazal: 'Orchestra Collection',
  Sufi: 'Orchestra Collection',
  Romantic: 'Bollywood songs',
  Classical: 'Rajasthani Mand',
  Pop: 'Band Party Song',
  Indie: 'My show playlist',
  Other: 'My show playlist',
};

export function sanitizeCategory(value: string): SongCategory {
  if ((SONG_CATEGORIES as readonly string[]).includes(value)) {
    return value as SongCategory;
  }
  const trimmed = value.trim();
  if ((SONG_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed as SongCategory;
  }
  if (trimmed in LEGACY_CATEGORY_MAP) {
    return LEGACY_CATEGORY_MAP[trimmed];
  }
  return 'My show playlist';
}

export function sanitizeRagaGenre(value: string): RagaGenre {
  if ((RAGA_GENRES as readonly string[]).includes(value)) {
    return value as RagaGenre;
  }
  const trimmed = value.trim();
  if ((RAGA_GENRES as readonly string[]).includes(trimmed)) {
    return trimmed as RagaGenre;
  }
  return 'Major';
}

export function sanitizeSongSpeed(value: string): SongSpeed {
  if ((SONG_SPEEDS as readonly string[]).includes(value)) {
    return value as SongSpeed;
  }
  const trimmed = value.trim().toLowerCase();
  if (trimmed === 'fast') return 'Fast';
  if (trimmed === 'slow') return 'Slow';
  if (trimmed === 'medium') return 'Medium';
  return 'Medium';
}

export function sanitizeSongVisibility(value: unknown): SongVisibility {
  if (typeof value === 'string' && (SONG_VISIBILITIES as readonly string[]).includes(value)) {
    return value as SongVisibility;
  }
  return 'public';
}

export function sanitizeSongDraft(draft: SongDraft): SongDraft {
  const cleanSlug = sanitizeSeoSlug(draft.seoSlug || '');
  return {
    title: draft.title.trim().slice(0, SONG_LIMITS.TITLE_MAX),
    singer: draft.singer.trim().slice(0, SONG_LIMITS.SINGER_MAX),
    category: sanitizeCategory(draft.category),
    ragaGenre: sanitizeRagaGenre(draft.ragaGenre),
    speed: sanitizeSongSpeed(draft.speed),
    hindiLyrics: draft.hindiLyrics.slice(0, SONG_LIMITS.HINDI_LYRICS_MAX),
    englishLyrics: draft.englishLyrics.slice(0, SONG_LIMITS.ENGLISH_LYRICS_MAX),
    musicalNotes: draft.musicalNotes.slice(0, SONG_LIMITS.MUSICAL_NOTES_MAX),
    isFavourite: Boolean(draft.isFavourite),
    visibility: sanitizeSongVisibility(draft.visibility),
    seoTitle: (draft.seoTitle || '').trim().slice(0, SONG_LIMITS.SEO_TITLE_MAX),
    seoDescription: (draft.seoDescription || '').trim().slice(0, SONG_LIMITS.SEO_DESCRIPTION_MAX),
    seoSlug: cleanSlug,
  };
}

export function validateSongDraft(draft: SongDraft): string | null {
  const title = draft.title.trim();
  if (title.length < SONG_LIMITS.TITLE_MIN) {
    return 'Please enter a song name.';
  }
  if (title.length > SONG_LIMITS.TITLE_MAX) {
    return `Song name must be ${SONG_LIMITS.TITLE_MAX} characters or fewer.`;
  }
  if (draft.singer.trim().length > SONG_LIMITS.SINGER_MAX) {
    return `Singer name must be ${SONG_LIMITS.SINGER_MAX} characters or fewer.`;
  }
  if (draft.hindiLyrics.length > SONG_LIMITS.HINDI_LYRICS_MAX) {
    return `Hindi lyrics exceed the ${SONG_LIMITS.HINDI_LYRICS_MAX.toLocaleString()} character limit.`;
  }
  if (draft.englishLyrics.length > SONG_LIMITS.ENGLISH_LYRICS_MAX) {
    return `English lyrics exceed the ${SONG_LIMITS.ENGLISH_LYRICS_MAX.toLocaleString()} character limit.`;
  }
  if (draft.musicalNotes.length > SONG_LIMITS.MUSICAL_NOTES_MAX) {
    return `Musical notes exceed the ${SONG_LIMITS.MUSICAL_NOTES_MAX.toLocaleString()} character limit.`;
  }
  if ((draft.seoTitle || '').trim().length > SONG_LIMITS.SEO_TITLE_MAX) {
    return `SEO title must be ${SONG_LIMITS.SEO_TITLE_MAX} characters or fewer.`;
  }
  if ((draft.seoDescription || '').trim().length > SONG_LIMITS.SEO_DESCRIPTION_MAX) {
    return `Meta description must be ${SONG_LIMITS.SEO_DESCRIPTION_MAX} characters or fewer.`;
  }
  return null;
}

export function loadLocalSongs(): Song[] {
  try {
    // Clean up legacy auto-seed flags
    window.localStorage.removeItem(LEGACY_LATA_SEED_FLAG);
    window.localStorage.removeItem(LEGACY_ALL_CATEGORIES_SEED_FLAG);

    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validItems = parsed.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).id === 'string' &&
        typeof (item as Record<string, unknown>).title === 'string'
    );

    // Permanently purge any preloaded catalog/starter songs; keep ONLY admin-added songs
    const cleanedSongs: Song[] = validItems
      .filter((item) => !isBundledPreloadedSongId(String(item.id)))
      .map((item) => ({
        id: String(item.id),
        ownerId: typeof item.ownerId === 'string' ? item.ownerId : 'local',
        title: String(item.title),
        singer: typeof item.singer === 'string' ? item.singer : '',
        category: sanitizeCategory(typeof item.category === 'string' ? item.category : ''),
        ragaGenre: sanitizeRagaGenre(typeof item.ragaGenre === 'string' ? item.ragaGenre : 'Major'),
        speed: sanitizeSongSpeed(typeof item.speed === 'string' ? item.speed : 'Medium'),
        hindiLyrics: typeof item.hindiLyrics === 'string' ? item.hindiLyrics : '',
        englishLyrics: typeof item.englishLyrics === 'string' ? item.englishLyrics : '',
        musicalNotes: typeof item.musicalNotes === 'string' ? item.musicalNotes : '',
        isFavourite: Boolean(item.isFavourite),
        visibility: sanitizeSongVisibility(item.visibility),
        seoTitle: typeof item.seoTitle === 'string' ? item.seoTitle : undefined,
        seoDescription: typeof item.seoDescription === 'string' ? item.seoDescription : undefined,
        seoSlug: typeof item.seoSlug === 'string' ? item.seoSlug : undefined,
        createdAtMs: typeof item.createdAtMs === 'number' ? item.createdAtMs : Date.now(),
        updatedAtMs: typeof item.updatedAtMs === 'number' ? item.updatedAtMs : Date.now(),
      }));

    if (cleanedSongs.length !== validItems.length) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cleanedSongs));
    }

    return cleanedSongs;
  } catch {
    return [];
  }
}

export function saveLocalSongs(songs: Song[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(songs));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (typeof ts === 'number') {
    return ts;
  }
  return Date.now();
}

export const ADMIN_EMAIL = 'kpanwar229@gmail.com';

export type CloudSyncMode = 'shared' | 'personal' | 'local';

export function isAdminAccount(email: string | null | undefined, emailVerified?: boolean): boolean {
  if (!email) return false;
  return Boolean(emailVerified) && email.trim().toLowerCase() === ADMIN_EMAIL;
}

interface RhythmDocRecord {
  docId: string;
  songs: string[];
  updatedAtMs: number;
}

function partitionSongAndRhythmDocs(
  docs: { id: string; data: () => Record<string, unknown> }[],
  fallbackUid: string
): {
  songs: Song[];
  rhythms: Partial<Record<SpecialRhythmId, RhythmDocRecord>>;
} {
  const speedFallback = loadSpeedFallbackMap();
  const seoFallback = loadSeoFallbackMap();
  const songs: Song[] = [];
  const rhythms: Partial<Record<SpecialRhythmId, RhythmDocRecord>> = {};

  for (const docSnap of docs) {
    const data = docSnap.data();
    if (isAdConfigDoc(data)) {
      continue;
    }

    if (isRhythmListDoc(data)) {
      const rhythmId = extractRhythmId(data);
      if (rhythmId) {
        const updatedAtMs = timestampToMs(data.updatedAt);
        const existing = rhythms[rhythmId];
        if (!existing || updatedAtMs >= existing.updatedAtMs) {
          const rawText = typeof data.hindiLyrics === 'string' ? data.hindiLyrics : '';
          rhythms[rhythmId] = {
            docId: docSnap.id,
            songs: parseRhythmSongLines(rawText),
            updatedAtMs,
          };
        }
      }
      continue;
    }

    const rawSpeed =
      typeof data.speed === 'string'
        ? data.speed
        : speedFallback[docSnap.id] ?? 'Medium';
    const localSeo = seoFallback[docSnap.id];
    const resolvedVisibility =
      typeof data.visibility === 'string'
        ? sanitizeSongVisibility(data.visibility)
        : localSeo?.visibility ?? 'public';

    songs.push({
      id: docSnap.id,
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : fallbackUid,
      title: typeof data.title === 'string' ? data.title : 'Untitled Song',
      singer: typeof data.singer === 'string' ? data.singer : '',
      category: sanitizeCategory(typeof data.category === 'string' ? data.category : ''),
      ragaGenre: sanitizeRagaGenre(typeof data.ragaGenre === 'string' ? data.ragaGenre : 'Major'),
      speed: sanitizeSongSpeed(rawSpeed),
      hindiLyrics: typeof data.hindiLyrics === 'string' ? data.hindiLyrics : '',
      englishLyrics: typeof data.englishLyrics === 'string' ? data.englishLyrics : '',
      musicalNotes: typeof data.musicalNotes === 'string' ? data.musicalNotes : '',
      isFavourite: Boolean(data.isFavourite),
      visibility: resolvedVisibility,
      seoTitle:
        typeof data.seoTitle === 'string' && data.seoTitle.trim()
          ? data.seoTitle.trim()
          : localSeo?.seoTitle || undefined,
      seoDescription:
        typeof data.seoDescription === 'string' && data.seoDescription.trim()
          ? data.seoDescription.trim()
          : localSeo?.seoDescription || undefined,
      seoSlug:
        typeof data.seoSlug === 'string' && data.seoSlug.trim()
          ? sanitizeSeoSlug(data.seoSlug) || undefined
          : localSeo?.seoSlug || undefined,
      createdAtMs: timestampToMs(data.createdAt),
      updatedAtMs: timestampToMs(data.updatedAt),
    });
  }

  songs.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  return { songs, rhythms };
}

export class FirestorePermissionError extends Error {
  readonly operationType: OperationType;
  readonly path: string;

  constructor(operationType: OperationType, path: string) {
    super(`Firestore permission denied for ${operationType} on ${path}`);
    this.name = 'FirestorePermissionError';
    this.operationType = operationType;
    this.path = path;
  }
}

export function isPermissionDeniedError(error: unknown): boolean {
  if (error instanceof FirestorePermissionError) return true;
  const code = (error as { code?: string })?.code ?? '';
  const message = error instanceof Error ? error.message : String(error);
  return (
    code === 'permission-denied' ||
    message.toLowerCase().includes('missing or insufficient permissions')
  );
}

export function subscribeUserSongs(
  uid: string,
  onData: (songs: Song[], mode: Exclude<CloudSyncMode, 'local'>) => void,
  onFallbackLocal: () => void,
  onError: (err: Error) => void,
  isAdmin = false,
  onRhythmLists?: (
    lists: RhythmSongLists,
    docIds: Partial<Record<SpecialRhythmId, string>>
  ) => void
): () => void {
  let active = true;
  let unsubscribeShared: (() => void) | null = null;
  let unsubscribeOwner: (() => void) | null = null;
  const healedIds = new Set<string>();

  let latestSharedSongs: Song[] = [];
  let latestOwnerSongs: Song[] = [];
  let latestSharedRhythms: Partial<Record<SpecialRhythmId, RhythmDocRecord>> = {};
  let latestOwnerRhythms: Partial<Record<SpecialRhythmId, RhythmDocRecord>> = {};
  let sharedReady = false;
  let ownerReady = false;
  let currentMode: Exclude<CloudSyncMode, 'local'> = 'shared';

  const emitRhythms = () => {
    if (!onRhythmLists) return;
    const lists = createEmptyRhythmLists();
    const docIds: Partial<Record<SpecialRhythmId, string>> = {};
    const sources = isAdmin
      ? [latestSharedRhythms, latestOwnerRhythms]
      : [currentMode === 'shared' ? latestSharedRhythms : latestOwnerRhythms];

    for (const item of SPECIAL_RHYTHMS) {
      let best: RhythmDocRecord | undefined;
      for (const src of sources) {
        const rec = src[item.id];
        if (rec && (!best || rec.updatedAtMs >= best.updatedAtMs)) {
          best = rec;
        }
      }
      if (best) {
        lists[item.id] = best.songs;
        docIds[item.id] = best.docId;
      }
    }
    onRhythmLists(lists, docIds);
  };

  const emitMerged = () => {
    if (!active) return;
    emitRhythms();
    if (!isAdmin) {
      onData(currentMode === 'shared' ? latestSharedSongs : latestOwnerSongs, currentMode);
      return;
    }
    const byId = new Map<string, Song>();
    for (const s of latestSharedSongs) byId.set(s.id, s);
    for (const s of latestOwnerSongs) byId.set(s.id, s);
    const merged = Array.from(byId.values());
    merged.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    onData(merged, currentMode);
  };

  const healMissingVisibility = (
    docs: { id: string; data: () => Record<string, unknown> }[]
  ) => {
    if (!isAdmin) return;
    for (const docSnap of docs) {
      if (healedIds.has(docSnap.id)) continue;
      const data = docSnap.data();
      // Preserve intentional draft/private visibility; only heal legacy docs missing visibility completely
      if (typeof data.visibility !== 'string' || !data.visibility) {
        healedIds.add(docSnap.id);
        void updateDoc(doc(db, SONGS_COLLECTION, docSnap.id), {
          visibility: 'public',
          englishLyrics: deleteField(),
          musicalNotes: deleteField(),
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Ignore if legacy rules block visibility healing
        });
      }
    }
  };

  const startOwnerSubscription = (asPrimary: boolean) => {
    if (!active || unsubscribeOwner) return;
    const ownerQuery = query(
      collection(db, SONGS_COLLECTION),
      where('ownerId', '==', uid),
      limit(250)
    );
    unsubscribeOwner = onSnapshot(
      ownerQuery,
      (snapshot) => {
        if (!active) return;
        ownerReady = true;
        healMissingVisibility(snapshot.docs);
        const partitioned = partitionSongAndRhythmDocs(snapshot.docs, uid);
        latestOwnerSongs = partitioned.songs;
        latestOwnerRhythms = partitioned.rhythms;
        if (asPrimary) {
          currentMode = 'personal';
        }
        emitMerged();
      },
      (error) => {
        if (!active) return;
        if (asPrimary) {
          if (isPermissionDeniedError(error)) {
            onFallbackLocal();
            return;
          }
          onError(error instanceof Error ? error : new Error(String(error)));
        }
      }
    );
  };

  const sharedQuery = query(
    collection(db, SONGS_COLLECTION),
    where('visibility', '==', 'public'),
    limit(250)
  );

  unsubscribeShared = onSnapshot(
    sharedQuery,
    (snapshot) => {
      if (!active) return;
      sharedReady = true;
      currentMode = 'shared';
      const partitioned = partitionSongAndRhythmDocs(snapshot.docs, uid);
      latestSharedSongs = partitioned.songs;
      latestSharedRhythms = partitioned.rhythms;
      emitMerged();
    },
    (error) => {
      if (!active) return;
      if (isPermissionDeniedError(error)) {
        if (unsubscribeShared) {
          unsubscribeShared();
          unsubscribeShared = null;
        }
        if (ownerReady) {
          currentMode = 'personal';
          emitMerged();
        } else {
          startOwnerSubscription(true);
        }
        return;
      }
      if (!sharedReady && !ownerReady) {
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  );

  // For admin, also listen to ownerId docs so any legacy doc missing `visibility: 'public'` is recovered & healed
  if (isAdmin) {
    startOwnerSubscription(false);
  }

  return () => {
    active = false;
    if (unsubscribeShared) {
      unsubscribeShared();
      unsubscribeShared = null;
    }
    if (unsubscribeOwner) {
      unsubscribeOwner();
      unsubscribeOwner = null;
    }
  };
}

export async function saveCloudRhythmList(
  uid: string,
  rhythmId: SpecialRhythmId,
  songs: string[],
  existingDocId?: string,
  includeVisibility = true
): Promise<string> {
  const joinedList = songs.join('\n').slice(0, SONG_LIMITS.HINDI_LYRICS_MAX);
  const draft: SongDraft = {
    title: `${RHYTHM_LIST_TITLE_PREFIX}${rhythmId}`,
    singer: RHYTHM_LIST_SINGER_MARKER,
    category: 'My show playlist',
    ragaGenre: 'Major',
    speed: 'Medium',
    hindiLyrics: joinedList,
    englishLyrics: '',
    musicalNotes: '',
    isFavourite: false,
  };

  if (existingDocId) {
    await updateCloudSong(existingDocId, draft);
    return existingDocId;
  }
  return createCloudSong(uid, draft, includeVisibility);
}

export async function syncUnsyncedLocalSongsToCloud(
  uid: string,
  localSongs: Song[],
  cloudSongs: Song[]
): Promise<string[]> {
  const candidates = localSongs.filter((s) => !isBundledPreloadedSongId(s.id));
  if (candidates.length === 0) return [];

  const existingKeys = new Set(
    cloudSongs.map((s) => `${s.category.trim().toLowerCase()}::${s.title.trim().toLowerCase()}`)
  );
  const existingIds = new Set(cloudSongs.map((s) => s.id));
  const syncedLocalIds: string[] = [];

  for (const song of candidates) {
    const key = `${song.category.trim().toLowerCase()}::${song.title.trim().toLowerCase()}`;
    if (existingIds.has(song.id) || existingKeys.has(key)) {
      syncedLocalIds.push(song.id);
      continue;
    }
    try {
      await createCloudSong(
        uid,
        {
          title: song.title,
          singer: song.singer,
          category: song.category,
          ragaGenre: song.ragaGenre,
          speed: song.speed || 'Medium',
          hindiLyrics: song.hindiLyrics,
          englishLyrics: '',
          musicalNotes: '',
          isFavourite: song.isFavourite,
        },
        true
      );
      existingKeys.add(key);
      syncedLocalIds.push(song.id);
    } catch {
      // Stop trying if cloud write is currently rejected
      break;
    }
  }

  return syncedLocalIds;
}

function buildCreateSongPayload(
  uid: string,
  clean: SongDraft,
  includeVisibility: boolean,
  includeSpeed = true,
  includeSeo = true
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    title: clean.title,
    singer: clean.singer,
    category: clean.category,
    ragaGenre: clean.ragaGenre,
    hindiLyrics: clean.hindiLyrics,
    isFavourite: clean.isFavourite,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (includeSpeed) {
    payload.speed = clean.speed;
  }
  if (includeVisibility) {
    payload.visibility = includeSeo ? sanitizeSongVisibility(clean.visibility) : 'public';
  }
  if (includeSeo) {
    if (clean.seoTitle) payload.seoTitle = clean.seoTitle;
    if (clean.seoDescription) payload.seoDescription = clean.seoDescription;
    if (clean.seoSlug) payload.seoSlug = clean.seoSlug;
  }
  return payload;
}

export async function createCloudSong(
  uid: string,
  draft: SongDraft,
  includeVisibility = true
): Promise<string> {
  const clean = sanitizeSongDraft(draft);
  const songsCol = collection(db, SONGS_COLLECTION);
  const seoEntry: SongSeoFallbackEntry = {
    seoTitle: clean.seoTitle || undefined,
    seoDescription: clean.seoDescription || undefined,
    seoSlug: clean.seoSlug || undefined,
    visibility: clean.visibility || 'public',
  };

  try {
    const docRef = await addDoc(
      songsCol,
      buildCreateSongPayload(uid, clean, includeVisibility, true, true)
    );
    saveSeoFallback(docRef.id, seoEntry);
    return docRef.id;
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      // Fallback 1: Save without optional SEO fields if deployed Firestore rules aren't updated yet
      try {
        const refNoSeo = await addDoc(
          songsCol,
          buildCreateSongPayload(uid, clean, includeVisibility, true, false)
        );
        saveSeoFallback(refNoSeo.id, seoEntry);
        return refNoSeo.id;
      } catch (noSeoError) {
        if (isPermissionDeniedError(noSeoError)) {
          // Fallback 2: Legacy rules without `speed`
          try {
            const legacyRef = await addDoc(
              songsCol,
              buildCreateSongPayload(uid, clean, includeVisibility, false, false)
            );
            saveSpeedFallback(legacyRef.id, clean.speed);
            saveSeoFallback(legacyRef.id, seoEntry);
            return legacyRef.id;
          } catch (legacyError) {
            if (isPermissionDeniedError(legacyError)) {
              try {
                const retryRef = await addDoc(
                  songsCol,
                  buildCreateSongPayload(uid, clean, !includeVisibility, false, false)
                );
                saveSpeedFallback(retryRef.id, clean.speed);
                saveSeoFallback(retryRef.id, seoEntry);
                return retryRef.id;
              } catch (retryError) {
                if (isPermissionDeniedError(retryError)) {
                  throw new FirestorePermissionError(OperationType.CREATE, SONGS_COLLECTION);
                }
                handleFirestoreError(retryError, OperationType.CREATE, SONGS_COLLECTION);
              }
            }
            handleFirestoreError(legacyError, OperationType.CREATE, SONGS_COLLECTION);
          }
        }
        handleFirestoreError(noSeoError, OperationType.CREATE, SONGS_COLLECTION);
      }
    }
    handleFirestoreError(error, OperationType.CREATE, SONGS_COLLECTION);
  }
}

export async function updateCloudSong(songId: string, draft: SongDraft): Promise<void> {
  const clean = sanitizeSongDraft(draft);
  const path = `${SONGS_COLLECTION}/${songId}`;
  const seoEntry: SongSeoFallbackEntry = {
    seoTitle: clean.seoTitle || undefined,
    seoDescription: clean.seoDescription || undefined,
    seoSlug: clean.seoSlug || undefined,
    visibility: clean.visibility || 'public',
  };

  const basePayload = {
    title: clean.title,
    singer: clean.singer,
    category: clean.category,
    ragaGenre: clean.ragaGenre,
    hindiLyrics: clean.hindiLyrics,
    englishLyrics: deleteField(),
    musicalNotes: deleteField(),
    isFavourite: clean.isFavourite,
    visibility: 'public',
    updatedAt: serverTimestamp(),
  };

  const fullSeoPayload: Record<string, unknown> = {
    ...basePayload,
    speed: clean.speed,
    visibility: sanitizeSongVisibility(clean.visibility),
    seoTitle: clean.seoTitle ? clean.seoTitle : deleteField(),
    seoDescription: clean.seoDescription ? clean.seoDescription : deleteField(),
    seoSlug: clean.seoSlug ? clean.seoSlug : deleteField(),
  };

  try {
    await updateDoc(doc(db, SONGS_COLLECTION, songId), fullSeoPayload);
    saveSeoFallback(songId, seoEntry);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      // Fallback 1: Save without optional SEO fields if deployed Firestore rules aren't updated yet
      try {
        await updateDoc(doc(db, SONGS_COLLECTION, songId), {
          ...basePayload,
          speed: clean.speed,
        });
        saveSeoFallback(songId, seoEntry);
        return;
      } catch (noSeoError) {
        if (isPermissionDeniedError(noSeoError)) {
          // Fallback 2: Legacy rules without `speed`
          try {
            await updateDoc(doc(db, SONGS_COLLECTION, songId), basePayload);
            saveSpeedFallback(songId, clean.speed);
            saveSeoFallback(songId, seoEntry);
            return;
          } catch (retryError) {
            if (isPermissionDeniedError(retryError)) {
              throw new FirestorePermissionError(OperationType.UPDATE, path);
            }
            handleFirestoreError(retryError, OperationType.UPDATE, path);
          }
        }
        handleFirestoreError(noSeoError, OperationType.UPDATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function loadUserShowPlaylistIds(uid: string): string[] {
  if (!uid) return [];
  try {
    const raw = window.localStorage.getItem(`${USER_SHOW_PLAYLIST_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      )
    );
  } catch {
    return [];
  }
}

export function saveUserShowPlaylistIds(uid: string, songIds: string[]): void {
  if (!uid) return;
  try {
    const unique = Array.from(new Set(songIds.filter(Boolean)));
    window.localStorage.setItem(
      `${USER_SHOW_PLAYLIST_KEY_PREFIX}${uid}`,
      JSON.stringify(unique)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeUserShowPlaylist(
  uid: string,
  onData: (songIds: string[]) => void,
  onFallbackLocal?: () => void
): () => void {
  if (!uid) return () => {};
  const playlistQuery = query(
    collection(db, USERS_COLLECTION, uid, USER_SHOW_PLAYLIST_SUBCOLLECTION),
    limit(500)
  );
  return onSnapshot(
    playlistQuery,
    (snapshot) => {
      const ids: string[] = [];
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        const sid = typeof data.songId === 'string' && data.songId ? data.songId : docSnap.id;
        if (sid) ids.push(sid);
      }
      onData(ids);
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        onFallbackLocal?.();
        return;
      }
      onFallbackLocal?.();
    }
  );
}

export async function setCloudUserShowPlaylistSong(
  uid: string,
  songId: string,
  included: boolean
): Promise<boolean> {
  if (!uid || !songId) return false;
  const itemRef = doc(db, USERS_COLLECTION, uid, USER_SHOW_PLAYLIST_SUBCOLLECTION, songId);
  try {
    if (included) {
      await setDoc(itemRef, {
        songId,
        ownerId: uid,
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(itemRef);
    }
    return true;
  } catch {
    return false;
  }
}

export async function syncLocalShowPlaylistToCloud(
  uid: string,
  localIds: string[],
  cloudIds: string[]
): Promise<void> {
  if (!uid || localIds.length === 0) return;
  const cloudSet = new Set(cloudIds);
  const missing = localIds.filter((id) => !cloudSet.has(id));
  if (missing.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const songId of missing.slice(0, 200)) {
      const itemRef = doc(db, USERS_COLLECTION, uid, USER_SHOW_PLAYLIST_SUBCOLLECTION, songId);
      batch.set(itemRef, {
        songId,
        ownerId: uid,
        addedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch {
    // Gracefully skip if cloud user showPlaylist rules are not yet enabled
  }
}

export async function deleteCloudSong(songId: string): Promise<void> {
  const path = `${SONGS_COLLECTION}/${songId}`;
  try {
    await deleteDoc(doc(db, SONGS_COLLECTION, songId));
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new FirestorePermissionError(OperationType.DELETE, path);
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteManyCloudSongs(songIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(songIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
      const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, SONGS_COLLECTION, id));
      }
      await batch.commit();
    }
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new FirestorePermissionError(OperationType.DELETE, SONGS_COLLECTION);
    }
    handleFirestoreError(error, OperationType.DELETE, SONGS_COLLECTION);
  }
}

export interface BulkSongPatch {
  category?: SongCategory;
  ragaGenre?: RagaGenre;
  speed?: SongSpeed;
}

export async function bulkUpdateCloudSongs(
  songIds: string[],
  patch: BulkSongPatch
): Promise<void> {
  const uniqueIds = Array.from(new Set(songIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;

  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.category !== undefined) {
    updatePayload.category = sanitizeCategory(patch.category);
  }
  if (patch.ragaGenre !== undefined) {
    updatePayload.ragaGenre = sanitizeRagaGenre(patch.ragaGenre);
  }
  if (patch.speed !== undefined) {
    updatePayload.speed = sanitizeSongSpeed(patch.speed);
  }

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
      const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.update(doc(db, SONGS_COLLECTION, id), updatePayload);
      }
      await batch.commit();
    }
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      if (patch.speed !== undefined) {
        const cleanSpeed = sanitizeSongSpeed(patch.speed);
        for (const id of uniqueIds) {
          saveSpeedFallback(id, cleanSpeed);
        }
      }
      throw new FirestorePermissionError(OperationType.UPDATE, SONGS_COLLECTION);
    }
    handleFirestoreError(error, OperationType.UPDATE, SONGS_COLLECTION);
  }
}


export async function importSongsToCloud(uid: string, songs: Song[]): Promise<number> {
  const batchSongs = songs.slice(0, 25);
  if (batchSongs.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const song of batchSongs) {
      const clean = sanitizeSongDraft({
        title: song.title,
        singer: song.singer,
        category: song.category,
        ragaGenre: song.ragaGenre,
        speed: song.speed || 'Medium',
        hindiLyrics: song.hindiLyrics,
        englishLyrics: song.englishLyrics,
        musicalNotes: song.musicalNotes,
        isFavourite: song.isFavourite,
      });
      if (!clean.title) continue;
      const newRef = doc(collection(db, SONGS_COLLECTION));
      batch.set(newRef, {
        ownerId: uid,
        title: clean.title,
        singer: clean.singer,
        category: clean.category,
        ragaGenre: clean.ragaGenre,
        speed: clean.speed,
        hindiLyrics: clean.hindiLyrics,
        isFavourite: clean.isFavourite,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return batchSongs.length;
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw new FirestorePermissionError(OperationType.WRITE, SONGS_COLLECTION);
    }
    handleFirestoreError(error, OperationType.WRITE, SONGS_COLLECTION);
  }
}
