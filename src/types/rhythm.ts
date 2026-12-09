export const SPECIAL_RHYTHMS = [
  {
    id: 'dadra',
    labelEn: 'Dadra',
    labelHi: 'दादरा',
  },
  {
    id: 'rupak',
    labelEn: 'Rupak',
    labelHi: 'रूपक',
  },
  {
    id: 'deepchandi',
    labelEn: 'Deepchandi',
    labelHi: 'दीपचंदी',
  },
  {
    id: 'vilmbit-kahrawa',
    labelEn: 'Vilmbit Kahrawa',
    labelHi: 'विलंबित कहरवा',
  },
  {
    id: 'teen-tal',
    labelEn: 'Teen Tal',
    labelHi: 'तीन ताल',
  },
  {
    id: 'japtal',
    labelEn: 'Japtal',
    labelHi: 'झपताल',
  },
] as const;

export type SpecialRhythmId = (typeof SPECIAL_RHYTHMS)[number]['id'];

export type RhythmSongLists = Record<SpecialRhythmId, string[]>;

export function isValidSpecialRhythmId(value: string): value is SpecialRhythmId {
  return SPECIAL_RHYTHMS.some((item) => item.id === value);
}

export function createEmptyRhythmLists(): RhythmSongLists {
  return {
    dadra: [],
    rupak: [],
    deepchandi: [],
    'vilmbit-kahrawa': [],
    'teen-tal': [],
    japtal: [],
  };
}

/**
 * Splits pasted text into clean song titles (one song per line),
 * removing empty lines and optional leading numbering/bullets (e.g. "1.", "2)", "•", "-").
 */
export function parseRhythmSongLines(rawText: string): string[] {
  if (!rawText) return [];
  const lines = rawText.split(/\r?\n/);
  const cleaned: string[] = [];

  for (const line of lines) {
    const trimmed = line
      .trim()
      .replace(/^(?:\d+[.)\-:]\s*|[•●▪◦\-–—*]+\s*)/, '')
      .trim();
    if (trimmed.length > 0) {
      cleaned.push(trimmed.slice(0, 180));
    }
  }

  return cleaned;
}
