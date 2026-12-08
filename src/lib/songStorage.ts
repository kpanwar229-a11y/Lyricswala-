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
import { Song, SONG_CATEGORIES, SONG_LIMITS, SongCategory, SongDraft } from '../types/song';

const LOCAL_STORAGE_KEY = 'my_songs_lyrics_local_v1';
const SONGS_COLLECTION = 'songs';

export const STARTER_SONGS: Song[] = [
  {
    id: 'starter-payoji-maine',
    ownerId: 'local',
    title: 'Payoji Maine Ram Ratan Dhan Payo',
    singer: 'Meera Bai (Traditional)',
    category: 'Bhakti',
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
Raag: Pilu / Bhairavi Blend

Sthayi (Chorus):
Pa  Pa  Ma  Ga  Re  Sa  |  Re  Ga  Ma  Pa  Dha  Pa
Pa  yo  ji  mai ne  Raam   Ra  tan dhan pa  yo

Chords Progression:
[C#] Payoji maine [F#] Ram ratan [G#] dhan [C#] payo
[C#] Vastu amolak [Bbm] di mere [G#] Satguru
[F#] Kripa kari [G#] apnayo [C#]`,
    isFavourite: true,
    createdAtMs: Date.now() - 86400000 * 3,
    updatedAtMs: Date.now() - 86400000 * 1,
  },
  {
    id: 'starter-chandni-raat',
    ownerId: 'local',
    title: 'Chandni Raat Aur Sitar',
    singer: 'Acoustic Original',
    category: 'Ghazal',
    hindiLyrics: `चाँदनी रात में जब भी सितार बजता है
ख़ामोश दिल में कोई गीत नया सजता है

हवा के झोंकों में खुशबू है आज यादों की
हर एक सुर में तेरा नाम ही महकता है

न कोई शोर है गलियों में, न कोई हलचल
बस एक दीप सुकूँ का यहाँ जलता है`,
    englishLyrics: `Chandni raat mein jab bhi sitar bajta hai
Khamosh dil mein koi geet naya sajta hai

Hawa ke jhonkon mein khushboo hai aaj yaadon ki
Har ek sur mein tera naam hi mehakta hai

Na koi shor hai galiyon mein, na koi halchal
Bas ek deep sukoon ka yahan jalta hai`,
    musicalNotes: `Scale: A Minor | Tempo: 78 BPM | Time: 4/4 (Dadra feel)
Capo: 2nd Fret (Play in G Minor shapes or open Am)

Intro Plucking:
Am -> Fmaj7 -> G -> Em7 -> Am

Sargam Alap:
Ni(l) Sa Ga Ma Pa | Dha Pa Ma Ga Re Sa
Ga Ma Pa Ni Sa'  | Ni Dha Pa Ma Ga Re Sa`,
    isFavourite: true,
    createdAtMs: Date.now() - 86400000 * 2,
    updatedAtMs: Date.now() - 3600000 * 6,
  },
  {
    id: 'starter-saanjh-ki-dhun',
    ownerId: 'local',
    title: 'Saanjh Ki Dhun (Evening Melody)',
    singer: 'Indie Studio Session',
    category: 'Sufi',
    hindiLyrics: `साँझ ढले जब अंबर में रंग बिखरते हैं
मन के पंछी धीरे-धीरे घर को लौटते हैं

थाम ले तू इस पल को, गीत गुनगुना ले
सारे ग़म इन सुरों की छाँव में पिघलते हैं`,
    englishLyrics: `Saanjh dhale jab ambar mein rang bikharte hain
Man ke panchhi dheere-dheere ghar ko lautte hain

Thaam le tu is pal ko, geet gunguna le
Saare gham in suron ki chhaanv mein pighalte hain`,
    musicalNotes: `Scale: D Major | Tempo: 92 BPM | Strumming: D - D U - U D U

Verse:
[D] Saanjh dhale jab [Bm] ambar mein [G] rang bikharte [A] hain
[D] Man ke panchhi [Bm] dheere-dheere [G] ghar ko [A] lautte [D] hain

Harmonium / Keyboard Interlude:
D - E - F# - A | B - A - F# - E - D
F# - A - B - D' | C# - B - A - F# - E`,
    isFavourite: false,
    createdAtMs: Date.now() - 86400000,
    updatedAtMs: Date.now() - 3600000 * 2,
  },
];

export function sanitizeCategory(value: string): SongCategory {
  if ((SONG_CATEGORIES as readonly string[]).includes(value)) {
    return value as SongCategory;
  }
  return 'Other';
}

export function sanitizeSongDraft(draft: SongDraft): SongDraft {
  return {
    title: draft.title.trim().slice(0, SONG_LIMITS.TITLE_MAX),
    singer: draft.singer.trim().slice(0, SONG_LIMITS.SINGER_MAX),
    category: sanitizeCategory(draft.category),
    hindiLyrics: draft.hindiLyrics.slice(0, SONG_LIMITS.HINDI_LYRICS_MAX),
    englishLyrics: draft.englishLyrics.slice(0, SONG_LIMITS.ENGLISH_LYRICS_MAX),
    musicalNotes: draft.musicalNotes.slice(0, SONG_LIMITS.MUSICAL_NOTES_MAX),
    isFavourite: Boolean(draft.isFavourite),
  };
}

export function validateSongDraft(draft: SongDraft): string | null {
  const title = draft.title.trim();
  if (title.length < SONG_LIMITS.TITLE_MIN) {
    return 'Please enter a song title.';
  }
  if (title.length > SONG_LIMITS.TITLE_MAX) {
    return `Song title must be ${SONG_LIMITS.TITLE_MAX} characters or fewer.`;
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
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(STARTER_SONGS));
      return STARTER_SONGS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return STARTER_SONGS;
    return parsed.filter(
      (item): item is Song =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string'
    );
  } catch {
    return STARTER_SONGS;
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

export function subscribeUserSongs(
  uid: string,
  onData: (songs: Song[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(
    collection(db, SONGS_COLLECTION),
    where('ownerId', '==', uid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const songs: Song[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
          title: typeof data.title === 'string' ? data.title : 'Untitled Song',
          singer: typeof data.singer === 'string' ? data.singer : '',
          category: sanitizeCategory(typeof data.category === 'string' ? data.category : 'Other'),
          hindiLyrics: typeof data.hindiLyrics === 'string' ? data.hindiLyrics : '',
          englishLyrics: typeof data.englishLyrics === 'string' ? data.englishLyrics : '',
          musicalNotes: typeof data.musicalNotes === 'string' ? data.musicalNotes : '',
          isFavourite: Boolean(data.isFavourite),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      songs.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(songs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SONGS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudSong(uid: string, draft: SongDraft): Promise<string> {
  const clean = sanitizeSongDraft(draft);
  try {
    const docRef = await addDoc(collection(db, SONGS_COLLECTION), {
      ownerId: uid,
      title: clean.title,
      singer: clean.singer,
      category: clean.category,
      hindiLyrics: clean.hindiLyrics,
      englishLyrics: clean.englishLyrics,
      musicalNotes: clean.musicalNotes,
      isFavourite: clean.isFavourite,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
        hindiLyrics: clean.hindiLyrics,
        englishLyrics: clean.englishLyrics,
        musicalNotes: clean.musicalNotes,
        isFavourite: clean.isFavourite,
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
