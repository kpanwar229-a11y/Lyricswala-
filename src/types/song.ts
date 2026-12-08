export const SONG_CATEGORIES = [
  'Wedding Songs',
  'Birthday songs',
  'Band Party Song',
  'Orchestra Collection',
  'Mayra Songs',
  'Rajasthani Mand',
  'Garba , Dandiya Songs',
  'Jain songs',
  'Hindi bhajan',
  'Bollywood songs',
  'Qawwali',
  'My show playlist',
] as const;

export type SongCategory = (typeof SONG_CATEGORIES)[number];

export const RAGA_GENRES = ['Major', 'Minor', 'Sarang'] as const;

export type RagaGenre = (typeof RAGA_GENRES)[number];

export const SONG_SPEEDS = ['Fast', 'Slow', 'Medium'] as const;

export type SongSpeed = (typeof SONG_SPEEDS)[number];

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json
 */
export const SONG_LIMITS = {
  OWNER_ID_MAX: 128,
  OWNER_ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TITLE_MIN: 1,
  TITLE_MAX: 160,
  SINGER_MAX: 120,
  CATEGORY_MAX: 60,
  RAGA_GENRE_MAX: 40,
  SPEED_MAX: 20,
  HINDI_LYRICS_MAX: 20000,
  ENGLISH_LYRICS_MAX: 20000,
  MUSICAL_NOTES_MAX: 15000,
} as const;

export interface Song {
  id: string;
  ownerId: string;
  title: string;
  singer: string;
  category: SongCategory;
  ragaGenre: RagaGenre;
  speed: SongSpeed;
  hindiLyrics: string;
  englishLyrics: string;
  musicalNotes: string;
  isFavourite: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SongDraft {
  title: string;
  singer: string;
  category: SongCategory;
  ragaGenre: RagaGenre;
  speed: SongSpeed;
  hindiLyrics: string;
  englishLyrics: string;
  musicalNotes: string;
  isFavourite: boolean;
}

export type LyricTab = 'all' | 'hindi' | 'english' | 'notes';
