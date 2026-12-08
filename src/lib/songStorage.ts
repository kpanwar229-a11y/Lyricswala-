import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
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
  SongCategory,
  SongDraft,
} from '../types/song';

import { CATALOG_SONGS } from '../data/catalogSongs';

const LOCAL_STORAGE_KEY = 'my_songs_lyrics_local_v1';
const LATA_SEED_FLAG = 'my_songs_lyrics_seed_lata_v1';
const ALL_CATEGORIES_SEED_FLAG = 'my_songs_lyrics_seed_all_categories_v2';
const SONGS_COLLECTION = 'songs';

export const STARTER_SONGS: Song[] = [
  {
    id: 'starter-payoji-maine',
    ownerId: 'local',
    title: 'Payoji Maine Ram Ratan Dhan Payo',
    singer: 'Meera Bai (Traditional)',
    category: 'Hindi bhajan',
    ragaGenre: 'Major',
    hindiLyrics: `पायो जी मैंने राम रतन धन पायो
वस्तु अमोलक दी मेरे सतगुरु
कृपा करि अपनायो

जनम जनम की पूंजी पाई
जग में सभी खोवायो
खरचै न खूटै, चोर न लूटै
दिन दिन बढ़त सवायो

सत की नाव खेवटिया सतगुरु
भवसागर तर आयो
मीरा के प्रभु गिरिधर नागर
हरख हरख जस गायो`,
    englishLyrics: `Payoji maine Ram ratan dhan payo
Vastu amolak di mere Satguru
Kripa kari apnayo

Janam janam ki poonji paayi
Jag mein sabhi khovayo
Kharchai na khootai, chor na lootai
Din din badhat savayo

Sat ki naav khevatiya Satguru
Bhavsagar tar aayo
Meera ke Prabhu Giridhar Nagar
Harakh harakh jas gaayo`,
    musicalNotes: `Scale: C# Major (Kali 1) | Taal: Keherwa (8 beats)
Sthayi:
Pa  Pa  Ma  Ga  Re  Sa  |  Re  Ga  Ma  Pa  Dha  Pa
Chords:
[C#] Payoji maine [F#] Ram ratan [G#] dhan [C#] payo`,
    isFavourite: true,
    createdAtMs: Date.now() - 86400000 * 3,
    updatedAtMs: Date.now() - 86400000 * 1,
  },
  {
    id: 'starter-kesariya-balam',
    ownerId: 'local',
    title: 'Kesariya Balam Padharo Mhare Desh',
    singer: 'Traditional Rajasthani',
    category: 'Rajasthani Mand',
    ragaGenre: 'Sarang',
    hindiLyrics: `केसरिया बालम आओ नी
पधारो म्हारे देश रे
पधारो म्हारे देश

अल्लाह जिलाई बाई री तान में
गूंजे मरुधरा रो संदेश रे
पधारो म्हारे देश`,
    englishLyrics: `Kesariya balam aao ni
Padharo mhare desh re
Padharo mhare desh`,
    musicalNotes: `Scale: D / Sarang Feel | Taal: Keherwa / Dadra
Sargam Alap:
Ni(l) Sa Re Ma Pa Ni Sa' | Sa' Ni Pa Ma Re Sa`,
    isFavourite: true,
    createdAtMs: Date.now() - 86400000 * 2,
    updatedAtMs: Date.now() - 3600000 * 5,
  },
  {
    id: 'starter-baraat-dhol-dhun',
    ownerId: 'local',
    title: 'Shaadi Baraat Welcome Dhun',
    singer: 'Band Party Set',
    category: 'Band Party Song',
    ragaGenre: 'Minor',
    hindiLyrics: `बजे शहनाई आज आँगन में
सजी है बारात सुहानी
नाचो गाओ मिलके सब यारों
आई है रूत मस्तानी`,
    englishLyrics: `Baje shehnai aaj aangan mein
Saji hai baraat suhani
Nacho gaao milke sab yaaron
Aayi hai rut mastani`,
    musicalNotes: `Scale: A Minor | Tempo: 122 BPM | Brass + Dhol Beat
Intro Riff: Am - G - F - E7 - Am`,
    isFavourite: false,
    createdAtMs: Date.now() - 86400000,
    updatedAtMs: Date.now() - 3600000 * 2,
  },
];

const LATA_BASE_TIME = Date.now() - 1000 * 60 * 30;

export const LATA_BOLLYWOOD_SONGS: Song[] = [
  {
    id: 'catalog-lata-lag-jaa-gale',
    ownerId: 'local',
    title: 'लग जा गले (Lag Jaa Gale)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Minor',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Woh Kaun Thi (1964) | Scale: C# Minor / Pahadi Ang | Taal: Dadra (6 beats)',
    isFavourite: true,
    createdAtMs: LATA_BASE_TIME + 10,
    updatedAtMs: LATA_BASE_TIME + 10,
  },
  {
    id: 'catalog-lata-ajeeb-dastan',
    ownerId: 'local',
    title: 'अजीब दास्ताँ है ये (Ajeeb Dastan Hai Yeh)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Major',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Dil Apna Aur Preet Parai (1960) | Scale: C Major | Rhythm: Waltz (3/4)',
    isFavourite: true,
    createdAtMs: LATA_BASE_TIME + 9,
    updatedAtMs: LATA_BASE_TIME + 9,
  },
  {
    id: 'catalog-lata-ek-pyar-ka-nagma',
    ownerId: 'local',
    title: 'एक प्यार का नग़मा है (Ek Pyar Ka Nagma Hai)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Major',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Shor (1972) | Scale: G Major | Taal: Keherwa (8 beats)',
    isFavourite: true,
    createdAtMs: LATA_BASE_TIME + 8,
    updatedAtMs: LATA_BASE_TIME + 8,
  },
  {
    id: 'catalog-lata-tere-bina-zindagi',
    ownerId: 'local',
    title: 'तेरे बिना ज़िंदगी से (Tere Bina Zindagi Se)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Minor',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Aandhi (1975) | Scale: F# Minor | Taal: Dadra (6 beats)',
    isFavourite: false,
    createdAtMs: LATA_BASE_TIME + 7,
    updatedAtMs: LATA_BASE_TIME + 7,
  },
  {
    id: 'catalog-lata-tujhe-dekha-to',
    ownerId: 'local',
    title: 'तुझे देखा तो ये जाना सनम (Tujhe Dekha To Ye Jaana Sanam)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Major',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: DDLJ (1995) | Scale: E Major | Taal: Keherwa',
    isFavourite: true,
    createdAtMs: LATA_BASE_TIME + 6,
    updatedAtMs: LATA_BASE_TIME + 6,
  },
  {
    id: 'catalog-lata-mera-saaya',
    ownerId: 'local',
    title: 'मेरा साया साथ होगा (Mera Saaya Saath Hoga)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Minor',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Mera Saaya (1966) | Scale: D Minor | Taal: Keherwa',
    isFavourite: false,
    createdAtMs: LATA_BASE_TIME + 5,
    updatedAtMs: LATA_BASE_TIME + 5,
  },
  {
    id: 'catalog-lata-yeh-galiyan-yeh-chaubara',
    ownerId: 'local',
    title: 'ये गलियाँ ये चौबारा (Yeh Galiyan Yeh Chaubara)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Major',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Prem Rog (1982) | Scale: F Major | Taal: Keherwa',
    isFavourite: false,
    createdAtMs: LATA_BASE_TIME + 4,
    updatedAtMs: LATA_BASE_TIME + 4,
  },
  {
    id: 'catalog-lata-bahon-mein-chale-aao',
    ownerId: 'local',
    title: 'बाहों में चले आओ (Bahon Mein Chale Aao)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Minor',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Anamika (1973) | Scale: G Minor | Taal: Keherwa',
    isFavourite: false,
    createdAtMs: LATA_BASE_TIME + 3,
    updatedAtMs: LATA_BASE_TIME + 3,
  },
  {
    id: 'catalog-lata-jadugar-saiyan',
    ownerId: 'local',
    title: 'जादूगर सैयाँ छोड़ो मोरी बैयाँ (Jadugar Saiyan Chhodo Mori Baiyan)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Sarang',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Nagin (1954) | Raag: Brindavani Sarang | Taal: Keherwa',
    isFavourite: false,
    createdAtMs: LATA_BASE_TIME + 2,
    updatedAtMs: LATA_BASE_TIME + 2,
  },
  {
    id: 'catalog-lata-sawan-ka-mahina',
    ownerId: 'local',
    title: 'सावन का महीना पवन करे सोर (Sawan Ka Mahina Pawan Kare Sor)',
    singer: 'Lata Mangeshkar',
    category: 'Bollywood songs',
    ragaGenre: 'Sarang',
    hindiLyrics: '',
    englishLyrics: '',
    musicalNotes: 'Film: Milan (1967) | Raag: Sarang Ang | Taal: Keherwa',
    isFavourite: false,
    createdAtMs: LATA_BASE_TIME + 1,
    updatedAtMs: LATA_BASE_TIME + 1,
  },
];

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

export function sanitizeSongDraft(draft: SongDraft): SongDraft {
  return {
    title: draft.title.trim().slice(0, SONG_LIMITS.TITLE_MAX),
    singer: draft.singer.trim().slice(0, SONG_LIMITS.SINGER_MAX),
    category: sanitizeCategory(draft.category),
    ragaGenre: sanitizeRagaGenre(draft.ragaGenre),
    hindiLyrics: draft.hindiLyrics.slice(0, SONG_LIMITS.HINDI_LYRICS_MAX),
    englishLyrics: draft.englishLyrics.slice(0, SONG_LIMITS.ENGLISH_LYRICS_MAX),
    musicalNotes: draft.musicalNotes.slice(0, SONG_LIMITS.MUSICAL_NOTES_MAX),
    isFavourite: Boolean(draft.isFavourite),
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
  return null;
}

export function loadLocalSongs(): Song[] {
  const initialDefaultSongs = [...CATALOG_SONGS, ...LATA_BOLLYWOOD_SONGS, ...STARTER_SONGS];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initialDefaultSongs));
      window.localStorage.setItem(LATA_SEED_FLAG, '1');
      window.localStorage.setItem(ALL_CATEGORIES_SEED_FLAG, '1');
      return initialDefaultSongs;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return initialDefaultSongs;
    let songs: Song[] = parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Record<string, unknown>).id === 'string' &&
          typeof (item as Record<string, unknown>).title === 'string'
      )
      .map((item) => ({
        id: String(item.id),
        ownerId: typeof item.ownerId === 'string' ? item.ownerId : 'local',
        title: String(item.title),
        singer: typeof item.singer === 'string' ? item.singer : '',
        category: sanitizeCategory(typeof item.category === 'string' ? item.category : ''),
        ragaGenre: sanitizeRagaGenre(typeof item.ragaGenre === 'string' ? item.ragaGenre : 'Major'),
        hindiLyrics: typeof item.hindiLyrics === 'string' ? item.hindiLyrics : '',
        englishLyrics: typeof item.englishLyrics === 'string' ? item.englishLyrics : '',
        musicalNotes: typeof item.musicalNotes === 'string' ? item.musicalNotes : '',
        isFavourite: Boolean(item.isFavourite),
        createdAtMs: typeof item.createdAtMs === 'number' ? item.createdAtMs : Date.now(),
        updatedAtMs: typeof item.updatedAtMs === 'number' ? item.updatedAtMs : Date.now(),
      }));

    let modified = false;

    if (!window.localStorage.getItem(LATA_SEED_FLAG)) {
      const existingIds = new Set(songs.map((s) => s.id));
      const missingLata = LATA_BOLLYWOOD_SONGS.filter((s) => !existingIds.has(s.id));
      songs = [...missingLata, ...songs];
      window.localStorage.setItem(LATA_SEED_FLAG, '1');
      modified = true;
    }

    if (!window.localStorage.getItem(ALL_CATEGORIES_SEED_FLAG)) {
      const existingIds = new Set(songs.map((s) => s.id));
      const missingCatalog = CATALOG_SONGS.filter((s) => !existingIds.has(s.id));
      songs = [...songs, ...missingCatalog];
      window.localStorage.setItem(ALL_CATEGORIES_SEED_FLAG, '1');
      modified = true;
    }

    if (modified) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(songs));
    }

    return songs;
  } catch {
    return initialDefaultSongs;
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

function mapSongDocs(
  docs: { id: string; data: () => Record<string, unknown> }[],
  fallbackUid: string
): Song[] {
  const songs: Song[] = docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : fallbackUid,
      title: typeof data.title === 'string' ? data.title : 'Untitled Song',
      singer: typeof data.singer === 'string' ? data.singer : '',
      category: sanitizeCategory(typeof data.category === 'string' ? data.category : ''),
      ragaGenre: sanitizeRagaGenre(typeof data.ragaGenre === 'string' ? data.ragaGenre : 'Major'),
      hindiLyrics: typeof data.hindiLyrics === 'string' ? data.hindiLyrics : '',
      englishLyrics: typeof data.englishLyrics === 'string' ? data.englishLyrics : '',
      musicalNotes: typeof data.musicalNotes === 'string' ? data.musicalNotes : '',
      isFavourite: Boolean(data.isFavourite),
      createdAtMs: timestampToMs(data.createdAt),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  });
  songs.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  return songs;
}

function isPermissionDeniedError(error: unknown): boolean {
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
  onError: (err: Error) => void
): () => void {
  let active = true;
  let unsubscribeCurrent: (() => void) | null = null;

  const startOwnerSubscription = () => {
    if (!active) return;
    const ownerQuery = query(
      collection(db, SONGS_COLLECTION),
      where('ownerId', '==', uid),
      limit(200)
    );
    unsubscribeCurrent = onSnapshot(
      ownerQuery,
      (snapshot) => {
        if (!active) return;
        onData(mapSongDocs(snapshot.docs, uid), 'personal');
      },
      (error) => {
        if (!active) return;
        if (isPermissionDeniedError(error)) {
          onFallbackLocal();
          return;
        }
        try {
          handleFirestoreError(error, OperationType.LIST, SONGS_COLLECTION);
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  };

  const sharedQuery = query(
    collection(db, SONGS_COLLECTION),
    where('visibility', '==', 'public'),
    limit(200)
  );

  unsubscribeCurrent = onSnapshot(
    sharedQuery,
    (snapshot) => {
      if (!active) return;
      onData(mapSongDocs(snapshot.docs, uid), 'shared');
    },
    (error) => {
      if (!active) return;
      if (isPermissionDeniedError(error)) {
        if (unsubscribeCurrent) {
          unsubscribeCurrent();
          unsubscribeCurrent = null;
        }
        startOwnerSubscription();
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, SONGS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    active = false;
    if (unsubscribeCurrent) {
      unsubscribeCurrent();
      unsubscribeCurrent = null;
    }
  };
}

export async function createCloudSong(
  uid: string,
  draft: SongDraft,
  includeVisibility = true
): Promise<string> {
  const clean = sanitizeSongDraft(draft);
  const payload: Record<string, unknown> = {
    ownerId: uid,
    title: clean.title,
    singer: clean.singer,
    category: clean.category,
    ragaGenre: clean.ragaGenre,
    hindiLyrics: clean.hindiLyrics,
    englishLyrics: clean.englishLyrics,
    musicalNotes: clean.musicalNotes,
    isFavourite: clean.isFavourite,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (includeVisibility) {
    payload.visibility = 'public';
  }
  try {
    const docRef = await addDoc(collection(db, SONGS_COLLECTION), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, SONGS_COLLECTION);
  }
}

export async function updateCloudSong(songId: string, draft: SongDraft): Promise<void> {
  const clean = sanitizeSongDraft(draft);
  const path = `${SONGS_COLLECTION}/${songId}`;
  try {
    await updateDoc(doc(db, SONGS_COLLECTION, songId), {
      title: clean.title,
      singer: clean.singer,
      category: clean.category,
      ragaGenre: clean.ragaGenre,
      hindiLyrics: clean.hindiLyrics,
      englishLyrics: clean.englishLyrics,
      musicalNotes: clean.musicalNotes,
      isFavourite: clean.isFavourite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCloudFavourite(songId: string, isFavourite: boolean): Promise<void> {
  const path = `${SONGS_COLLECTION}/${songId}`;
  try {
    await updateDoc(doc(db, SONGS_COLLECTION, songId), {
      isFavourite: Boolean(isFavourite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudSong(songId: string): Promise<void> {
  const path = `${SONGS_COLLECTION}/${songId}`;
  try {
    await deleteDoc(doc(db, SONGS_COLLECTION, songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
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
        hindiLyrics: clean.hindiLyrics,
        englishLyrics: clean.englishLyrics,
        musicalNotes: clean.musicalNotes,
        isFavourite: clean.isFavourite,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return batchSongs.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SONGS_COLLECTION);
  }
}
