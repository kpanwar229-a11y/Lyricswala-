import { useEffect, useState } from 'react';
import {
  Edit3,
  ExternalLink,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '../lib/i18n';
import { getCategoryPath } from '../lib/seo';
import { Song } from '../types/song';

interface SongDetailModalProps {
  song: Song | null;
  songHref?: string;
  t: Translations;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onEdit: (song: Song) => void;
  onDelete: (song: Song) => void;
  onNavigate?: (path: string) => void;
}

const FONT_SIZES = ['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl'] as const;

export function SongDetailModal({
  song,
  songHref,
  t,
  canEdit,
  canDelete,
  onClose,
  onEdit,
  onDelete,
  onNavigate,
}: SongDetailModalProps) {
  const [fontSizeIdx, setFontSizeIdx] = useState(1);

  useEffect(() => {
    if (!song) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 's', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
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
        onCopy={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className="select-none w-full sm:max-w-3xl max-h-[92vh] bg-[#120A23] rounded-t-3xl sm:rounded-3xl border border-[#3B2861] shadow-2xl flex flex-col overflow-hidden"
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
                {song.category !== 'My show playlist' && onNavigate ? (
                  <a
                    href={getCategoryPath(song.category)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      onNavigate(getCategoryPath(song.category));
                    }}
                    className="text-[#FBBF4A] hover:underline underline-offset-4"
                  >
                    {t.categories[song.category]}
                  </a>
                ) : (
                  <span>{t.categories[song.category]}</span>
                )}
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
                {songHref && onNavigate && (
                  <>
                    <span aria-hidden="true" className="text-[#8E7FB0]">
                      ·
                    </span>
                    <a
                      href={songHref}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        onNavigate(songHref);
                      }}
                      className="text-xs text-[#C8BBE2] hover:text-[#FBBF4A] underline underline-offset-4"
                    >
                      SEO Page
                    </a>
                  </>
                )}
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

          {/* Font Size & Admin Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <div className="flex items-center gap-1">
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
