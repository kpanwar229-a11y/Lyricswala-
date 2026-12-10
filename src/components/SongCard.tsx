import { Edit3, Trash2 } from 'lucide-react';
import { Translations } from '../lib/i18n';
import { Song } from '../types/song';

interface SongCardProps {
  song: Song;
  songHref?: string;
  t: Translations;
  canEdit: boolean;
  canDelete: boolean;
  matchHint?: string;
  onOpen: (song: Song) => void;
  onEdit: (song: Song) => void;
  onDelete: (song: Song) => void;
}

export function SongCard({
  song,
  songHref,
  t,
  canEdit,
  canDelete,
  matchHint,
  onOpen,
  onEdit,
  onDelete,
}: SongCardProps) {
  const previewText = song.hindiLyrics.trim() || t.noHindiYet;
  const isHiddenStatus = song.visibility === 'draft' || song.visibility === 'private';

  const handleOpenLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onOpen(song);
  };

  return (
    <article
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="select-none bg-[#160D2B]/90 border border-[#322154] hover:border-[#FBBF4A]/60 rounded-2xl p-4 sm:p-5 transition-colors flex flex-col justify-between gap-3.5"
    >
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
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-white tracking-wide truncate">
            {songHref ? (
              <a
                href={songHref}
                onClick={handleOpenLinkClick}
                className="hover:text-[#FBBF4A] transition-colors"
              >
                {song.title}
              </a>
            ) : (
              song.title
            )}
          </h3>
          {isHiddenStatus && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-300">
              {song.visibility}
            </span>
          )}
        </div>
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
        {songHref ? (
          <a
            href={songHref}
            onClick={handleOpenLinkClick}
            className="inline-flex items-center min-h-[42px] px-3 -ml-1.5 rounded-xl text-xs font-semibold text-[#FBBF4A] hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
          >
            {t.readLyrics}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(song)}
            className="min-h-[42px] px-3 -ml-1.5 rounded-xl text-xs font-semibold text-[#FBBF4A] hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
          >
            {t.readLyrics}
          </button>
        )}

        {(canEdit || canDelete) && (
          <div className="flex items-center gap-0.5">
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
        )}
      </div>
    </article>
  );
}
