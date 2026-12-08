import React, { useState } from 'react';
import { ArrowLeft, Heart, Save } from 'lucide-react';
import { Song, SONG_CATEGORIES, SONG_LIMITS, SongCategory, SongDraft } from '../types/song';
import { validateSongDraft } from '../lib/songStorage';

interface SongEditorViewProps {
  mode: 'add' | 'edit';
  initialSong?: Song | null;
  saving: boolean;
  onSave: (draft: SongDraft) => void;
  onCancel: () => void;
}

const NOTE_SNIPPETS = [
  { label: 'Sargam', text: 'Sa  Re  Ga  Ma  Pa  Dha  Ni  Sa\'' },
  { label: 'Scale & Taal', text: 'Scale: C Major | Taal: Keherwa | Tempo: 90 BPM' },
  { label: 'Chords', text: '[C]  [G]  [Am]  [F]' },
  { label: 'Sthayi / Antara', text: 'Sthayi:\n\nAntara:\n' },
];

export function SongEditorView({
  mode,
  initialSong,
  saving,
  onSave,
  onCancel,
}: SongEditorViewProps) {
  const [title, setTitle] = useState(initialSong?.title ?? '');
  const [singer, setSinger] = useState(initialSong?.singer ?? '');
  const [category, setCategory] = useState<SongCategory>(initialSong?.category ?? 'Bollywood');
  const [hindiLyrics, setHindiLyrics] = useState(initialSong?.hindiLyrics ?? '');
  const [englishLyrics, setEnglishLyrics] = useState(initialSong?.englishLyrics ?? '');
  const [musicalNotes, setMusicalNotes] = useState(initialSong?.musicalNotes ?? '');
  const [isFavourite, setIsFavourite] = useState(initialSong?.isFavourite ?? false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const draft: SongDraft = {
      title,
      singer,
      category,
      hindiLyrics,
      englishLyrics,
      musicalNotes,
      isFavourite,
    };

    const validationError = validateSongDraft(draft);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    onSave(draft);
  };

  const appendNoteSnippet = (snippet: string) => {
    setMusicalNotes((prev) => {
      const prefix = prev.trim().length > 0 ? `${prev.trimEnd()}\n` : '';
      return `${prefix}${snippet}`.slice(0, SONG_LIMITS.MUSICAL_NOTES_MAX);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto pb-20 md:pb-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#4A3F63] hover:text-[#1A132B] hover:bg-[#F1ECF9] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="hidden md:inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Save Song'}
        </button>
      </div>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A132B]">
          {mode === 'edit' ? 'Edit Song' : 'Add New Song'}
        </h1>
        <p className="mt-1 text-sm text-[#5D5275]">
          Fill in the song details, Hindi lyrics, English lyrics, and musical notes below.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Basic Details */}
      <section className="bg-white border border-[#E9E3F5] rounded-3xl p-5 sm:p-7 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#1A132B]">Song Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="song-title" className="text-sm font-semibold text-[#2B1F47]">
                Song Title <span className="text-red-600">*</span>
              </label>
              <span className="text-xs text-[#7A6E94] tabular-nums">
                {title.length}/{SONG_LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              id="song-title"
              type="text"
              required
              maxLength={SONG_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Payoji Maine Ram Ratan Dhan Payo"
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#DFD6F2] bg-[#FAF9FC] text-base text-[#1A132B] placeholder:text-[#8E82A8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="song-singer" className="text-sm font-semibold text-[#2B1F47]">
                Singer Name
              </label>
              <span className="text-xs text-[#7A6E94] tabular-nums">
                {singer.length}/{SONG_LIMITS.SINGER_MAX}
              </span>
            </div>
            <input
              id="song-singer"
              type="text"
              maxLength={SONG_LIMITS.SINGER_MAX}
              value={singer}
              onChange={(e) => setSinger(e.target.value)}
              placeholder="e.g., Lata Mangeshkar, Arijit Singh"
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-[#DFD6F2] bg-[#FAF9FC] text-base text-[#1A132B] placeholder:text-[#8E82A8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="song-category" className="block text-sm font-semibold text-[#2B1F47]">
            Category
          </label>
          <div className="flex flex-wrap gap-2">
            {SONG_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={category === cat}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-[#6D28D9] text-white'
                    : 'bg-[#F7F4FD] text-[#4A3F63] hover:bg-[#EFE9FA]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <select
            id="song-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as SongCategory)}
            className="sr-only"
          >
            {SONG_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setIsFavourite((prev) => !prev)}
            aria-pressed={isFavourite}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors ${
              isFavourite
                ? 'border-[#CBB9F2] bg-[#F4EEFF] text-[#6D28D9]'
                : 'border-[#DFD6F2] bg-white text-[#4A3F63] hover:bg-[#F7F4FD]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavourite ? 'fill-[#6D28D9]' : ''}`} />
            {isFavourite ? 'Marked as Favourite' : 'Add to Favourite Songs'}
          </button>
        </div>
      </section>

      {/* Hindi & English Lyrics */}
      <section className="bg-white border border-[#E9E3F5] rounded-3xl p-5 sm:p-7 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="hindi-lyrics" className="font-display text-lg font-bold text-[#1A132B]">
              Hindi Lyrics
            </label>
            <span className="text-xs text-[#7A6E94] tabular-nums">
              {hindiLyrics.length.toLocaleString()}/{SONG_LIMITS.HINDI_LYRICS_MAX.toLocaleString()}
            </span>
          </div>
          <textarea
            id="hindi-lyrics"
            rows={7}
            maxLength={SONG_LIMITS.HINDI_LYRICS_MAX}
            value={hindiLyrics}
            onChange={(e) => setHindiLyrics(e.target.value)}
            placeholder="यहाँ हिंदी गीत के बोल लिखें..."
            className="w-full p-4 rounded-2xl border border-[#DFD6F2] bg-[#FAF9FC] font-devanagari text-base text-[#1A132B] leading-relaxed placeholder:text-[#8E82A8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9] resize-y"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="english-lyrics"
              className="font-display text-lg font-bold text-[#1A132B]"
            >
              English Lyrics
            </label>
            <span className="text-xs text-[#7A6E94] tabular-nums">
              {englishLyrics.length.toLocaleString()}/{SONG_LIMITS.ENGLISH_LYRICS_MAX.toLocaleString()}
            </span>
          </div>
          <textarea
            id="english-lyrics"
            rows={7}
            maxLength={SONG_LIMITS.ENGLISH_LYRICS_MAX}
            value={englishLyrics}
            onChange={(e) => setEnglishLyrics(e.target.value)}
            placeholder="Write English lyrics or Romanized Hindi transliteration here..."
            className="w-full p-4 rounded-2xl border border-[#DFD6F2] bg-[#FAF9FC] text-base text-[#1A132B] leading-relaxed placeholder:text-[#8E82A8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9] resize-y"
          />
        </div>
      </section>

      {/* Musical Notes */}
      <section className="bg-white border border-[#E9E3F5] rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label
              htmlFor="musical-notes"
              className="font-display text-lg font-bold text-[#1A132B]"
            >
              Musical Notes &amp; Chords
            </label>
            <p className="text-xs text-[#5D5275] mt-0.5">
              Save Sargam notation, guitar/piano chords, scale, raag, or taal notes.
            </p>
          </div>
          <span className="text-xs text-[#7A6E94] tabular-nums">
            {musicalNotes.length.toLocaleString()}/{SONG_LIMITS.MUSICAL_NOTES_MAX.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {NOTE_SNIPPETS.map((snippet) => (
            <button
              key={snippet.label}
              type="button"
              onClick={() => appendNoteSnippet(snippet.text)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E3DAF5] bg-[#FAF8FF] text-xs font-semibold text-[#5B21B6] hover:bg-[#F0E8FF] transition-colors whitespace-nowrap"
            >
              + {snippet.label}
            </button>
          ))}
        </div>

        <textarea
          id="musical-notes"
          rows={6}
          maxLength={SONG_LIMITS.MUSICAL_NOTES_MAX}
          value={musicalNotes}
          onChange={(e) => setMusicalNotes(e.target.value)}
          placeholder="Scale: C Major | Taal: Keherwa&#10;Sa Re Ga Ma Pa Dha Ni Sa'&#10;[C] Verse line..."
          className="w-full p-4 rounded-2xl border border-[#DFD6F2] bg-[#FAF9FC] font-notes text-sm text-[#2B1F47] leading-relaxed placeholder:text-[#8E82A8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9] resize-y"
        />
      </section>

      {/* Desktop Bottom Save Bar */}
      <div className="hidden md:flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#DFD6F2] bg-white text-sm font-semibold text-[#3C2F59] hover:bg-[#F7F4FD] transition-colors whitespace-nowrap"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 min-h-[46px] px-7 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Save Song'}
        </button>
      </div>

      {/* Mobile Sticky Bottom Save CTA */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pt-3 pb-safe bg-white/95 backdrop-blur-md border-t border-[#E9E3F5]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] px-4 rounded-xl border border-[#DFD6F2] bg-white text-sm font-semibold text-[#3C2F59] whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] active:scale-[0.98] disabled:opacity-60 transition-all whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Save Song'}
          </button>
        </div>
      </div>
    </form>
  );
}
