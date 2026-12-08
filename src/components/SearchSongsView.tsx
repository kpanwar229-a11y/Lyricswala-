import { useMemo, useState } from 'react';
import { Heart, Search, X } from 'lucide-react';
import { Song, SONG_CATEGORIES, SongCategory } from '../types/song';
import { SongCard } from './SongCard';

interface SearchSongsViewProps {
  songs: Song[];
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onEditSong: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onCopySong: (song: Song) => void;
}

export function SearchSongsView({
  songs,
  onOpenSong,
  onToggleFavourite,
  onEditSong,
  onDeleteSong,
  onCopySong,
}: SearchSongsViewProps) {
  const [queryText, setQueryText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SongCategory>('All');
  const [favouritesOnly, setFavouritesOnly] = useState(false);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();

    return songs
      .filter((song) => {
        if (favouritesOnly && !song.isFavourite) return false;
        if (selectedCategory !== 'All' && song.category !== selectedCategory) return false;
        return true;
      })
      .map((song) => {
        if (!q) {
          return { song, matchHint: undefined };
        }
        const matchedAreas: string[] = [];
        if (song.title.toLowerCase().includes(q)) matchedAreas.push('Title');
        if (song.singer.toLowerCase().includes(q)) matchedAreas.push('Singer');
        if (song.category.toLowerCase().includes(q)) matchedAreas.push('Category');
        if (song.hindiLyrics.toLowerCase().includes(q)) matchedAreas.push('Hindi lyrics');
        if (song.englishLyrics.toLowerCase().includes(q)) matchedAreas.push('English lyrics');
        if (song.musicalNotes.toLowerCase().includes(q)) matchedAreas.push('Musical notes');

        return {
          song,
          matchHint: matchedAreas.length > 0 ? `Matched in ${matchedAreas.join(' · ')}` : null,
        };
      })
      .filter((entry) => entry.matchHint !== null);
  }, [songs, queryText, selectedCategory, favouritesOnly]);

  const hasActiveFilters =
    queryText.trim().length > 0 || selectedCategory !== 'All' || favouritesOnly;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A132B]">
          Search Songs
        </h1>
        <p className="mt-1 text-sm text-[#5D5275]">
          Search instantly across song titles, singers, categories, Hindi lyrics, English lyrics,
          and musical notes.
        </p>
      </div>

      {/* Search Input & Quick Toggles */}
      <div className="bg-white border border-[#E9E3F5] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-[#6E6189] absolute left-4 pointer-events-none" />
          <label htmlFor="song-search-input" className="sr-only">
            Search songs by title, singer, lyrics, or notes
          </label>
          <input
            id="song-search-input"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Type title, singer, Hindi/English line, or chord..."
            className="w-full min-h-[48px] pl-12 pr-12 py-3 rounded-xl border border-[#DFD6F2] bg-[#FAF9FC] text-base text-[#1A132B] placeholder:text-[#8679A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => setQueryText('')}
              aria-label="Clear search query"
              className="absolute right-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5D5275] hover:bg-[#EFE9FA] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFavouritesOnly((prev) => !prev)}
            aria-pressed={favouritesOnly}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              favouritesOnly
                ? 'bg-[#6D28D9] text-white'
                : 'bg-[#F7F4FD] text-[#4A3F63] hover:bg-[#EFE9FA]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favouritesOnly ? 'fill-white' : ''}`} />
            Favourites Only
          </button>

          <select
            aria-label="Filter search by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'All' | SongCategory)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#DFD6F2] bg-white text-xs font-semibold text-[#3C2F59] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          >
            <option value="All">All Categories</option>
            {SONG_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setSelectedCategory('All');
                setFavouritesOnly(false);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#6D28D9] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap"
            >
              Reset Filters
            </button>
          )}

          <span className="ml-auto text-xs text-[#6E6189] tabular-nums">
            {results.length} {results.length === 1 ? 'match' : 'matches'}
          </span>
        </div>
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <div className="bg-white border border-[#E9E3F5] rounded-2xl p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#1A132B]">
            No matching songs found
          </p>
          <p className="mt-1 text-sm text-[#5D5275]">
            Try a shorter keyword, singer name, or clear your category filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {results.map(({ song, matchHint }) => (
            <SongCard
              key={song.id}
              song={song}
              matchHint={matchHint || undefined}
              onOpen={onOpenSong}
              onToggleFavourite={onToggleFavourite}
              onEdit={onEditSong}
              onDelete={onDeleteSong}
              onCopy={onCopySong}
            />
          ))}
        </div>
      )}
    </div>
  );
}
