import { Copy, Edit3, Heart, Music2, Trash2 } from 'lucide-react';
import { Song } from '../types/song';

interface SongCardProps {
  song: Song;
  matchHint?: string;
  onOpen: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onEdit: (song: Song) => void;
  onDelete: (song: Song) => void;
  onCopy: (song: Song) => void;
}

export function SongCard({
  song,
  matchHint,
  onOpen,
  onToggleFavourite,
  onEdit,
  onDelete,
  onCopy,
}: SongCardProps) {
  const previewText =
    song.hindiLyrics.trim() ||
    song.englishLyrics.trim() ||
    song.musicalNotes.trim() ||
    'Open to add Hindi lyrics, English lyrics, or musical notes.';

  const contentSections: string[] = [];
  if (song.hindiLyrics.trim()) contentSections.push('Hindi');
  if (song.englishLyrics.trim()) contentSections.push('English');
  if (song.musicalNotes.trim()) contentSections.push('Notes');

  const updatedLabel = new Date(song.updatedAtMs).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <article className="group bg-white border border-[#E9E3F5] rounded-2xl p-5 hover:border-[#CBB9F2] transition-colors flex flex-col justify-between gap-4">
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
        className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-xl text-left"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-semibold text-[#1A132B] group-hover:text-[#6D28D9] transition-colors truncate">
              {song.title}
            </h3>
            <p className="mt-1 text-xs text-[#5D5275] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="font-medium text-[#3D3159] truncate max-w-[180px]">
                {song.singer || 'Unknown Singer'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{song.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{updatedLabel}</span>
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#F5F1FC] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Music2 className="w-4 h-4" />
          </div>
        </div>

        <p className="mt-3 text-sm text-[#4A3F63] line-clamp-2 leading-relaxed font-devanagari whitespace-pre-line">
          {previewText}
        </p>

        {(contentSections.length > 0 || matchHint) && (
          <p className="mt-3 text-xs text-[#6E6189]">
            {matchHint ? matchHint : contentSections.join(' · ')}
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-[#F1ECF9] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpen(song)}
          className="min-h-[44px] px-3.5 -ml-1.5 rounded-xl text-xs font-semibold text-[#6D28D9] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap shrink-0"
        >
          Read Lyrics
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleFavourite(song)}
            aria-label={song.isFavourite ? `Remove ${song.title} from favourites` : `Add ${song.title} to favourites`}
            aria-pressed={song.isFavourite}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              song.isFavourite
                ? 'text-[#6D28D9] bg-[#F4EEFF] hover:bg-[#EAE0FF]'
                : 'text-[#6E6189] hover:text-[#6D28D9] hover:bg-[#F5F1FC]'
            }`}
          >
            <Heart className={`w-4 h-4 ${song.isFavourite ? 'fill-[#6D28D9]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onCopy(song)}
            aria-label={`Copy ${song.title}`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6E6189] hover:text-[#1A132B] hover:bg-[#F5F1FC] transition-colors"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onEdit(song)}
            aria-label={`Edit ${song.title}`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6E6189] hover:text-[#1A132B] hover:bg-[#F5F1FC] transition-colors"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(song)}
            aria-label={`Delete ${song.title}`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6E6189] hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
