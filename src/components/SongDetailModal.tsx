import { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Heart,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '../lib/i18n';
import { LyricTab, Song } from '../types/song';

interface SongDetailModalProps {
  song: Song | null;
  t: Translations;
  canEdit: boolean;
  canDelete: boolean;
  exportingPdf: boolean;
  onClose: () => void;
  onEdit: (song: Song) => void;
  onDelete: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onCopy: (song: Song, section: LyricTab) => void;
  onExportPdf: (song: Song) => void;
  onExportTxt: (song: Song) => void;
}

const FONT_SIZES = ['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl'] as const;

export function SongDetailModal({
  song,
  t,
  canEdit,
  canDelete,
  exportingPdf,
  onClose,
  onEdit,
  onDelete,
  onToggleFavourite,
  onCopy,
  onExportPdf,
  onExportTxt,
}: SongDetailModalProps) {
  const [fontSizeIdx, setFontSizeIdx] = useState(1);

  useEffect(() => {
    if (!song) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [song, onClose]);

  if (!song) return null;

  const formattedDate = new Date(song.updatedAtMs).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const textSizeClass = FONT_SIZES[fontSizeIdx];
  const hasHindi = song.hindiLyrics.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-reader-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] bg-[#120A23] rounded-t-3xl sm:rounded-3xl border border-[#3B2861] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#190E30] border-b border-[#322154] px-5 sm:px-7 pt-3 sm:pt-5 pb-4 shrink-0">
          <div className="w-10 h-1.5 bg-[#46326E] rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2
                id="song-reader-title"
                className="font-display text-xl sm:text-2xl font-bold text-white leading-tight"
              >
                {song.title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#D4C7EC] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{t.categories[song.category]}</span>
                <span aria-hidden="true" className="text-[#8E7FB0]">
                  ·
                </span>
                <span className="text-[#FF85B0]">{t.ragaGenres[song.ragaGenre]}</span>
                <span aria-hidden="true" className="text-[#8E7FB0]">
                  ·
                </span>
                <span className="text-[#FBBF4A]">{t.speeds[song.speed] ?? t.speeds.Medium}</span>
                <span aria-hidden="true" className="text-[#8E7FB0]">
                  ·
                </span>
                <span className="text-[#A89AC4] tabular-nums">
                  {t.updatedLabel} {formattedDate}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#B9ACC9] hover:bg-white/10 hover:text-white transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Actions & Font Size */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCopy(song, 'hindi')}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FF3B7F] text-white text-xs sm:text-sm font-semibold hover:bg-[#E62E6E] transition-colors whitespace-nowrap"
            >
              <Copy className="w-4 h-4" />
              {t.copyAll}
            </button>

            <button
              type="button"
              onClick={() => onExportPdf(song)}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D8A33E] bg-[#21123D] text-[#FBBF4A] text-xs sm:text-sm font-semibold hover:bg-[#2C1850] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {exportingPdf ? t.creatingPdf : t.exportPdf}
            </button>

            <button
              type="button"
              onClick={() => onExportTxt(song)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#44316B] bg-[#140B26] text-[#E9E1F7] text-xs sm:text-sm font-semibold hover:bg-[#21143B] transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              {t.exportTxt}
            </button>

            <div className="flex items-center gap-1 ml-auto">
              <div className="flex items-center gap-0.5 bg-[#110921] border border-[#2F1E4F] rounded-xl p-1 mr-1">
                <button
                  type="button"
                  onClick={() => setFontSizeIdx((i) => Math.max(0, i - 1))}
                  disabled={fontSizeIdx === 0}
                  aria-label="Decrease text size"
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#D5C9EB] hover:bg-white/10 disabled:opacity-35"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-xs font-semibold text-[#FBBF4A] select-none">Aa</span>
                <button
                  type="button"
                  onClick={() => setFontSizeIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
                  disabled={fontSizeIdx === FONT_SIZES.length - 1}
                  aria-label="Increase text size"
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#D5C9EB] hover:bg-white/10 disabled:opacity-35"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onToggleFavourite(song)}
                aria-label={song.isFavourite ? t.markedFavourite : t.markFavourite}
                aria-pressed={song.isFavourite}
                className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  song.isFavourite
                    ? 'bg-[#FF3B7F]/20 text-[#FF3B7F] border border-[#FF3B7F]/45'
                    : 'border border-[#3D2B63] bg-[#140B26] text-[#E9E1F7] hover:text-[#FF3B7F] hover:border-[#FF3B7F]/60'
                }`}
              >
                <Heart className={`w-4 h-4 shrink-0 ${song.isFavourite ? 'fill-[#FF3B7F]' : ''}`} />
                <span>{song.isFavourite ? t.favourited : t.markFavourite}</span>
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(song)}
                  aria-label={t.edit}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#3D2B63] bg-[#140B26] text-[#E9E1F7] hover:bg-[#21143B] transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(song)}
                  aria-label={t.delete}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#3D2B63] bg-[#140B26] text-red-400 hover:bg-red-500/15 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Hindi Lyrics */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 pb-safe">
          <section className="bg-[#190F30] border border-[#322154] rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2C1C4B]">
              <h3 className="font-display text-base font-bold text-[#FBBF4A]">
                {t.fieldHindiLyrics}
              </h3>
              {hasHindi && (
                <button
                  type="button"
                  onClick={() => onCopy(song, 'hindi')}
                  className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#D5C9EB] hover:text-white hover:bg-white/10 whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {t.copyHindi}
                </button>
              )}
            </div>
            {hasHindi ? (
              <div
                className={`mt-4 font-devanagari ${textSizeClass} text-white leading-[1.9] tracking-[0.01em] whitespace-pre-wrap break-words`}
              >
                {song.hindiLyrics}
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <p className="text-sm text-[#9586B5]">{t.noHindiYet}</p>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(
                    `${song.title} hindi lyrics`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FBBF4A] text-[#170C2B] text-xs font-bold hover:bg-[#F3B034] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.googleSearchNoMatchBtn}
                </a>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
