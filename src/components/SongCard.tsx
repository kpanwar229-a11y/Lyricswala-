import { Copy, Download, Edit3, FileText, Heart, Trash2 } from 'lucide-react';
import { Translations } from '../lib/i18n';
import { Song } from '../types/song';

interface SongCardProps {
  song: Song;
  t: Translations;
  canEdit: boolean;
  canDelete: boolean;
  matchHint?: string;
  onOpen: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onEdit: (song: Song) => void;
  onDelete: (song: Song) => void;
  onCopy: (song: Song) => void;
  onExportPdf: (song: Song) => void;
  onExportTxt: (song: Song) => void;
}

export function SongCard({
  song,
  t,
  canEdit,
  canDelete,
  matchHint,
  onOpen,
  onToggleFavourite,
  onEdit,
  onDelete,
  onCopy,
  onExportPdf,
  onExportTxt,
}: SongCardProps) {
  const previewText = song.hindiLyrics.trim() || t.noHindiYet;

  return (
    <article className="bg-[#160D2B]/90 border border-[#322154] hover:border-[#FBBF4A]/60 rounded-2xl p-4 sm:p-5 transition-colors flex flex-col justify-between gap-3.5">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(song)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(song);
          }
        }}
        className="cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF4A] rounded-xl"
      >
        <h3 className="font-display text-lg font-semibold text-white tracking-wide truncate">
          {song.title}
        </h3>
        <p className="mt-1 text-xs text-[#C8BBE2] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span>{t.categories[song.category]}</span>
          <span aria-hidden="true" className="text-[#8E7FB0]">
            ·
          </span>
          <span className="text-[#FF85B0]">{t.ragaGenres[song.ragaGenre]}</span>
          <span aria-hidden="true" className="text-[#8E7FB0]">
            ·
          </span>
          <span className="text-[#FBBF4A]">{t.speeds[song.speed] ?? t.speeds.Medium}</span>
        </p>

        <p className="mt-2.5 text-sm text-[#DDD4F0] line-clamp-2 leading-relaxed font-devanagari whitespace-pre-line">
          {previewText}
        </p>

        {matchHint && <p className="mt-2 text-xs text-[#FBBF4A]/90">{matchHint}</p>}
      </div>

      <div className="pt-3 border-t border-[#281A45] flex flex-wrap items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onOpen(song)}
          className="min-h-[42px] px-3 -ml-1.5 rounded-xl text-xs font-semibold text-[#FBBF4A] hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
        >
          {t.readLyrics}
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleFavourite(song)}
            aria-label={song.isFavourite ? t.favourited : t.markFavourite}
            title={song.isFavourite ? t.favourited : t.markFavourite}
            aria-pressed={song.isFavourite}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              song.isFavourite
                ? 'text-[#FF3B7F] bg-[#FF3B7F]/15 border border-[#FF3B7F]/35'
                : 'text-[#C8BBE2] hover:text-[#FF3B7F] hover:bg-white/5 border border-transparent'
            }`}
          >
            <Heart className={`w-4 h-4 shrink-0 ${song.isFavourite ? 'fill-[#FF3B7F]' : ''}`} />
            <span>{song.isFavourite ? t.favourited : t.favourite}</span>
          </button>

          <button
            type="button"
            onClick={() => onCopy(song)}
            aria-label={t.copyAll}
            title={t.copyAll}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#A89AC4] hover:text-white hover:bg-white/5 transition-colors"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onExportPdf(song)}
            aria-label={t.exportPdf}
            title={t.exportPdf}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#A89AC4] hover:text-[#FBBF4A] hover:bg-white/5 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onExportTxt(song)}
            aria-label={t.exportTxt}
            title={t.exportTxt}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#A89AC4] hover:text-white hover:bg-white/5 transition-colors"
          >
            <FileText className="w-4 h-4" />
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit(song)}
              aria-label={t.edit}
              title={t.edit}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#A89AC4] hover:text-white hover:bg-white/5 transition-colors"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(song)}
              aria-label={t.delete}
              title={t.delete}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#A89AC4] hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
