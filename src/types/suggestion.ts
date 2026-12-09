import type { SongCategory } from './song.ts';

export type SuggestionStatus = 'pending' | 'added' | 'dismissed';

export const SUGGESTION_STATUSES: readonly SuggestionStatus[] = [
  'pending',
  'added',
  'dismissed',
] as const;

export const SUGGESTION_LIMITS = {
  SONG_NAME_MIN: 1,
  SONG_NAME_MAX: 160,
  NOTE_MAX: 300,
  SUGGESTED_BY_NAME_MAX: 80,
} as const;

export interface SongSuggestion {
  id: string;
  userId: string;
  suggestedByName: string;
  songName: string;
  category: SongCategory;
  singerOrNote: string;
  status: SuggestionStatus;
  createdAtMs: number;
  updatedAtMs: number;
  source: 'firestore' | 'server';
}

export interface SongSuggestionDraft {
  songName: string;
  category: SongCategory;
  singerOrNote: string;
}
