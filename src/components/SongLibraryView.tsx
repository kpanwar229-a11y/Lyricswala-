import { useMemo, useState } from 'react';
import { Heart, Music2, Plus } from 'lucide-react';
import { Song, SONG_CATEGORIES, SongCategory } from '../types/song';
import { SongCard } from './SongCard';

const EMPTY_SONGBOOK_IMAGE = '/src/assets/images/empty_songbook_art_1796714618262.jpg';

type SortOption = 'recent' | 'title' | 'singer';

interface SongLibraryViewProps {
  mode: 'library' | 'favourites';
  songs: Song[];
  loading: boolean;
  onAddNew: () => void;
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onEditSong: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onCopySong: (song: Song) => void;
}

export function SongLibraryView({
  mode,
  songs,
  loading,
  onAddNew,
  onOpenSong,
  onToggleFavourite,
  onEditSong,
  onDeleteSong,
  onCopySong,
}: SongLibraryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SongCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [emptyImgError, setEmptyImgError] = useState(false);

  const baseSongs = useMemo(() => {
    return mode === 'favourites' ? songs.filter((s) => s.isFavourite) : songs;
  }, [mode, songs]);

  const activeCategories = useMemo(() => {
    const present = new Set(baseSongs.map((s) => s.category));
    return SONG_CATEGORIES.filter((cat) => present.has(cat));
  }, [baseSongs]);

  const filteredSongs = useMemo(() => {
    const byCategory =
      selectedCategory === 'All'
        ? baseSongs
        : baseSongs.filter((s) => s.category === selectedCategory);

    return [...byCategory].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'singer') return (a.singer || 'zzz').localeCompare(b.singer || 'zzz');
      return b.updatedAtMs - a.updatedAtMs;
    });
  }, [baseSongs, selectedCategory, sortBy]);

  const title = mode === 'favourites' ? 'Favourite Songs' : 'My Songs';
  const subtitle =
    mode === 'favourites'
      ? 'Your starred collection ready for quick singing and rehearsal.'
      : 'Browse, filter by category, edit, or export your entire lyrics library.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A132B]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#5D5275]">
            {subtitle}{' '}
            <span className="font-semibold text-[#1A132B] tabular-nums">
              ({filteredSongs.length} {filteredSongs.length === 1 ? 'song' : 'songs'})
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="sr-only" htmlFor="library-sort-select">
            Sort songs
          </label>
          <select
            id="library-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFD6F2] bg-white text-sm font-medium text-[#2B1F47] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          >
            <option value="recent">Recently Updated</option>
            <option value="title">Title (A–Z)</option>
            <option value="singer">Singer (A–Z)</option>
          </select>

          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Song
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      {activeCategories.length > 0 && (
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          role="tablist"
          aria-label="Filter songs by category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => setSelectedCategory('All')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'All'
                ? 'bg-[#6D28D9] text-white'
                : 'bg-white border border-[#E9E3F5] text-[#4A3F63] hover:bg-[#F5F1FC]'
            }`}
          >
            All Categories
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#6D28D9] text-white'
                  : 'bg-white border border-[#E9E3F5] text-[#4A3F63] hover:bg-[#F5F1FC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="bg-white border border-[#E9E3F5] rounded-2xl p-5 space-y-3 animate-pulse"
            >
              <div className="h-5 w-2/3 bg-[#F1ECF9] rounded-lg" />
              <div className="h-3.5 w-1/2 bg-[#F5F1FC] rounded-lg" />
              <div className="h-10 w-full bg-[#FAF8FF] rounded-lg" />
            </div>
          ))}
        </div>
      ) : filteredSongs.length === 0 ? (
        <div className="bg-white border border-[#E9E3F5] rounded-3xl p-6 sm:p-10 text-center max-w-xl mx-auto">
          <div className="w-full max-w-[260px] aspect-[4/3] rounded-2xl overflow-hidden mx-auto mb-6 border border-[#EFE9FA] bg-[#F7F4FD]">
            {!emptyImgError ? (
              <img
                src={EMPTY_SONGBOOK_IMAGE}
                alt="Minimalist white and purple lyrics notebook with fountain pen and tuning fork"
                referrerPolicy="no-referrer"
                onError={() => setEmptyImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#6D28D9]">
                {mode === 'favourites' ? (
                  <Heart className="w-10 h-10" />
                ) : (
                  <Music2 className="w-10 h-10" />
                )}
              </div>
            )}
          </div>

          <h2 className="font-display text-xl font-bold text-[#1A132B]">
            {mode === 'favourites'
              ? 'No favourite songs yet'
              : selectedCategory !== 'All'
                ? `No songs in ${selectedCategory}`
                : 'No songs saved yet'}
          </h2>
          <p className="mt-2 text-sm text-[#5D5275] leading-relaxed">
            {mode === 'favourites'
              ? 'Tap the heart icon on any song in your library to keep it pinned here.'
              : selectedCategory !== 'All'
                ? 'Try selecting another category or add a new song to this collection.'
                : 'Start building your songbook with Hindi lyrics, English lyrics, and musical notes.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#DFD6F2] bg-white text-sm font-semibold text-[#3C2F59] hover:bg-[#F7F4FD] transition-colors whitespace-nowrap"
              >
                Show All Categories
              </button>
            )}
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add New Song
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredSongs.map((song) => (
            <SongCard
              key={song.id}
              song={song}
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
