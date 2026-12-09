import { useMemo, useState } from 'react';
import { Check, ChevronDown, ListChecks, Search, X } from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import { Song, SONG_CATEGORIES, SongCategory } from '../types/song';

interface ShowPlaylistPickerProps {
  lang: AppLanguage;
  t: Translations;
  allSongs: Song[];
  selectedSongIds: Set<string>;
  open: boolean;
  onToggleOpen: () => void;
  onToggleSong: (song: Song) => void;
  onDone: () => void;
}

export function ShowPlaylistPicker({
  lang,
  t,
  allSongs,
  selectedSongIds,
  open,
  onToggleOpen,
  onToggleSong,
  onDone,
}: ShowPlaylistPickerProps) {
  const isHi = lang === 'hi';
  const [searchText, setSearchText] = useState('');
  const [filterCat, setFilterCat] = useState<'ALL' | SongCategory>('ALL');

  const selectedCount = useMemo(
    () => allSongs.filter((s) => selectedSongIds.has(s.id)).length,
    [allSongs, selectedSongIds]
  );

  const filteredSongs = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allSongs.filter((song) => {
      if (filterCat !== 'ALL' && song.category !== filterCat) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.singer.toLowerCase().includes(q) ||
        song.category.toLowerCase().includes(q)
      );
    });
  }, [allSongs, filterCat, searchText]);

  return (
    <div className="bg-[#160D2B]/90 border border-[#FBBF4A]/45 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#FBBF4A]/15 border border-[#FBBF4A]/45 text-[#FBBF4A] flex items-center justify-center shrink-0">
            <ListChecks className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold text-white font-devanagari">
              {isHi
                ? `मेरी शो प्लेलिस्ट (${selectedCount})`
                : `My Show Playlist (${selectedCount})`}
            </h3>
            <p className="text-xs text-[#C8BBE2] font-devanagari">
              {isHi
                ? 'अपनी पसंद के गानों पर टिक करें — वे केवल आपकी शो प्लेलिस्ट में हमेशा सेव रहेंगे'
                : 'Tick any songs below — they stay saved privately in your My Show Playlist'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={open ? onDone : onToggleOpen}
          className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-devanagari ${
            open
              ? 'bg-[#FF3B7F] hover:bg-[#E62E6E] text-white'
              : 'bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B]'
          }`}
        >
          {open ? (
            <>
              <Check className="w-4 h-4 shrink-0" />
              {isHi ? 'हो गया (प्लेलिस्ट देखें)' : 'Done (View Playlist)'}
            </>
          ) : (
            <>
              <ListChecks className="w-4 h-4 shrink-0" />
              {isHi ? 'गाने चुनें (टिक करें)' : 'Select Songs'}
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="pt-3.5 border-t border-[#2E1E50] space-y-3">
          {allSongs.length === 0 ? (
            <p className="text-sm text-[#B8AACF] text-center py-4 font-devanagari">
              {isHi
                ? 'अभी वेबसाइट पर कोई गाना उपलब्ध नहीं है।'
                : 'No songs available to select yet.'}
            </p>
          ) : (
            <>
              {/* Search + Category Filter Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8E7FB0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={isHi ? 'गाने का नाम खोजें...' : 'Search song name...'}
                    className="w-full min-h-[46px] pl-10 pr-10 py-2 rounded-xl border border-[#3B2B61] bg-[#110824] text-sm text-white placeholder:text-[#8E7FB0] focus:outline-none focus:border-[#FBBF4A] font-devanagari"
                  />
                  {searchText && (
                    <button
                      type="button"
                      onClick={() => setSearchText('')}
                      aria-label={t.clearSearch}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#B8AACF] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <select
                    aria-label={isHi ? 'कैटेगरी फ़िल्टर' : 'Filter by category'}
                    value={filterCat}
                    onChange={(e) => setFilterCat(e.target.value as 'ALL' | SongCategory)}
                    className="w-full appearance-none min-h-[46px] pl-3.5 pr-10 py-2 rounded-xl border border-[#3B2B61] bg-[#110824] text-sm font-semibold text-white focus:outline-none focus:border-[#FBBF4A] cursor-pointer font-devanagari"
                  >
                    <option value="ALL" className="bg-[#160D2B] text-white">
                      {isHi
                        ? `सभी कैटेगरी (${allSongs.length})`
                        : `All Categories (${allSongs.length})`}
                    </option>
                    {SONG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                        {t.categories[cat]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Scrollable Tickable Song Checklist */}
              {filteredSongs.length === 0 ? (
                <p className="text-sm text-[#B8AACF] text-center py-4 font-devanagari">
                  {isHi ? 'इस खोज में कोई गाना नहीं मिला।' : 'No matching songs found.'}
                </p>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-[#281A45] rounded-xl border border-[#322154] bg-[#100821]">
                  {filteredSongs.map((song) => {
                    const checked = selectedSongIds.has(song.id);
                    return (
                      <button
                        key={song.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onToggleSong(song)}
                        className={`w-full flex items-center gap-3 px-3.5 py-3 text-left transition-colors cursor-pointer ${
                          checked ? 'bg-[#FBBF4A]/10 hover:bg-[#FBBF4A]/15' : 'hover:bg-white/5'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                            checked
                              ? 'bg-[#FBBF4A] border-[#FBBF4A] text-[#170C2B]'
                              : 'border-[#533D80] bg-[#180D30] text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm sm:text-base font-semibold text-white truncate font-devanagari">
                            {song.title}
                          </p>
                          <p className="text-xs text-[#B8AACF] flex flex-wrap items-center gap-x-1.5 mt-0.5 font-devanagari">
                            <span>{t.categories[song.category]}</span>
                            <span aria-hidden="true" className="text-[#6F5C99]">
                              ·
                            </span>
                            <span className="text-[#FF85B0]">{t.ragaGenres[song.ragaGenre]}</span>
                            <span aria-hidden="true" className="text-[#6F5C99]">
                              ·
                            </span>
                            <span className="text-[#FBBF4A]">
                              {t.speeds[song.speed] ?? t.speeds.Medium}
                            </span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
