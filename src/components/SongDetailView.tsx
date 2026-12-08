import { useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Download,
  Edit3,
  FileText,
  Heart,
  Minus,
  Music,
  Plus,
  Trash2,
} from 'lucide-react';
import { LyricTab, Song } from '../types/song';

interface SongDetailViewProps {
  song: Song;
  exportingPdf: boolean;
  onBack: () => void;
  onEdit: (song: Song) => void;
  onDelete: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onCopy: (song: Song, section: LyricTab) => void;
  onExportPdf: (song: Song) => void;
  onExportTxt: (song: Song) => void;
}

const FONT_SIZES = ['text-sm', 'text-base', 'text-lg', 'text-xl'] as const;

export function SongDetailView({
  song,
  exportingPdf,
  onBack,
  onEdit,
  onDelete,
  onToggleFavourite,
  onCopy,
  onExportPdf,
  onExportTxt,
}: SongDetailViewProps) {
  const [activeTab, setActiveTab] = useState<LyricTab>('all');
  const [fontSizeIdx, setFontSizeIdx] = useState(1);

  const formattedDate = new Date(song.updatedAtMs).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const textSizeClass = FONT_SIZES[fontSizeIdx];

  const hasHindi = song.hindiLyrics.trim().length > 0;
  const hasEnglish = song.englishLyrics.trim().length > 0;
  const hasNotes = song.musicalNotes.trim().length > 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Back & Action Row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#4A3F63] hover:text-[#1A132B] hover:bg-[#F1ECF9] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavourite(song)}
            aria-pressed={song.isFavourite}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
              song.isFavourite
                ? 'bg-[#F4EEFF] text-[#6D28D9]'
                : 'bg-white border border-[#E9E3F5] text-[#4A3F63] hover:bg-[#F7F4FD]'
            }`}
          >
            <Heart className={`w-4 h-4 ${song.isFavourite ? 'fill-[#6D28D9]' : ''}`} />
            <span className="hidden sm:inline">{song.isFavourite ? 'Favourited' : 'Favourite'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(song)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#E9E3F5] text-sm font-semibold text-[#2B1F47] hover:bg-[#F7F4FD] transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(song)}
            aria-label="Delete song"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:px-3.5 rounded-xl bg-white border border-[#E9E3F5] text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Song Header & Export Toolbar */}
      <section className="bg-white border border-[#E9E3F5] rounded-3xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A132B] leading-tight [text-wrap:balance]">
            {song.title}
          </h1>
          <p className="mt-2 text-sm text-[#5D5275] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-[#3B2C59]">
              {song.singer || 'Unknown Singer'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{song.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Updated {formattedDate}</span>
          </p>
        </div>

        {/* Copy, PDF & TXT Export Actions */}
        <div className="pt-5 border-t border-[#F1ECF9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCopy(song, activeTab)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] transition-colors whitespace-nowrap"
            >
              <Copy className="w-4 h-4" />
              {activeTab === 'all' ? 'Copy All' : `Copy ${activeTab === 'notes' ? 'Notes' : activeTab === 'hindi' ? 'Hindi' : 'English'}`}
            </button>

            <button
              type="button"
              onClick={() => onExportPdf(song)}
              disabled={exportingPdf}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD6F2] bg-[#FAF8FF] text-[#4C1D95] text-sm font-semibold hover:bg-[#F1EAFF] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {exportingPdf ? 'Creating PDF...' : 'Export PDF'}
            </button>

            <button
              type="button"
              onClick={() => onExportTxt(song)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD6F2] bg-white text-[#2B1F47] text-sm font-semibold hover:bg-[#F7F4FD] transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              Export TXT
            </button>
          </div>

          {/* Reading Text Size Adjuster */}
          <div className="flex items-center gap-1 bg-[#F7F4FD] rounded-xl p-1" aria-label="Text size">
            <button
              type="button"
              onClick={() => setFontSizeIdx((i) => Math.max(0, i - 1))}
              disabled={fontSizeIdx === 0}
              aria-label="Decrease lyrics text size"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#4A3F63] hover:bg-white disabled:opacity-40 transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-semibold text-[#4A3F63] select-none">Aa</span>
            <button
              type="button"
              onClick={() => setFontSizeIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
              disabled={fontSizeIdx === FONT_SIZES.length - 1}
              aria-label="Increase lyrics text size"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#4A3F63] hover:bg-white disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Section Segmented Tabs */}
      <div
        className="flex items-center gap-1 p-1 bg-[#EFEAF8] rounded-2xl overflow-x-auto"
        role="tablist"
        aria-label="Song content sections"
      >
        {(
          [
            { id: 'all', label: 'All Sections' },
            { id: 'hindi', label: 'Hindi Lyrics' },
            { id: 'english', label: 'English Lyrics' },
            { id: 'notes', label: 'Musical Notes' },
          ] as { id: LyricTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-white text-[#6D28D9] shadow-xs'
                : 'text-[#5D5275] hover:text-[#1A132B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lyrics & Notes Reader Content */}
      <div className="space-y-5">
        {(activeTab === 'all' || activeTab === 'hindi') && (
          <section className="bg-white border border-[#E9E3F5] rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F1ECF9]">
              <h2 className="font-display text-lg font-bold text-[#6D28D9]">Hindi Lyrics</h2>
              {hasHindi && (
                <button
                  type="button"
                  onClick={() => onCopy(song, 'hindi')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#5D5275] hover:text-[#6D28D9] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Hindi
                </button>
              )}
            </div>
            {hasHindi ? (
              <div
                className={`mt-5 font-devanagari ${textSizeClass} text-[#1A132B] leading-[1.85] whitespace-pre-wrap break-words`}
              >
                {song.hindiLyrics}
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#7A6E94]">
                No Hindi lyrics added yet. Tap Edit to write Hindi lyrics.
              </p>
            )}
          </section>
        )}

        {(activeTab === 'all' || activeTab === 'english') && (
          <section className="bg-white border border-[#E9E3F5] rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F1ECF9]">
              <h2 className="font-display text-lg font-bold text-[#6D28D9]">English Lyrics</h2>
              {hasEnglish && (
                <button
                  type="button"
                  onClick={() => onCopy(song, 'english')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#5D5275] hover:text-[#6D28D9] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy English
                </button>
              )}
            </div>
            {hasEnglish ? (
              <div
                className={`mt-5 ${textSizeClass} text-[#1A132B] leading-[1.8] whitespace-pre-wrap break-words`}
              >
                {song.englishLyrics}
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#7A6E94]">
                No English lyrics added yet. Tap Edit to write English lyrics or transliteration.
              </p>
            )}
          </section>
        )}

        {(activeTab === 'all' || activeTab === 'notes') && (
          <section className="bg-white border border-[#E9E3F5] rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F1ECF9]">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#6D28D9]" />
                <h2 className="font-display text-lg font-bold text-[#6D28D9]">
                  Musical Notes &amp; Chords
                </h2>
              </div>
              {hasNotes && (
                <button
                  type="button"
                  onClick={() => onCopy(song, 'notes')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#5D5275] hover:text-[#6D28D9] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Notes
                </button>
              )}
            </div>
            {hasNotes ? (
              <pre
                className={`mt-5 font-notes ${fontSizeIdx >= 2 ? 'text-base' : 'text-sm'} text-[#2F214D] bg-[#FAF8FF] border border-[#EFE9FA] rounded-2xl p-4 sm:p-5 leading-relaxed whitespace-pre-wrap overflow-x-auto`}
              >
                {song.musicalNotes}
              </pre>
            ) : (
              <p className="mt-5 text-sm text-[#7A6E94]">
                No musical notes added yet. Tap Edit to save Sargam, chords, scale, or taal notes.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
