import { useState } from 'react';
import {
  ArrowRight,
  Cloud,
  Heart,
  Library,
  LogIn,
  LogOut,
  Music2,
  Plus,
  Search,
  UploadCloud,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AppView, Song } from '../types/song';
import { SongCard } from './SongCard';

const HERO_IMAGE_PATH = '/src/assets/images/hero_music_studio_1796714617974.jpg';

interface HomeViewProps {
  songs: Song[];
  user: User | null;
  authBusy: boolean;
  localImportCount: number;
  importingLocal: boolean;
  onNavigate: (view: AppView) => void;
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (song: Song) => void;
  onEditSong: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onCopySong: (song: Song) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onImportLocalSongs: () => void;
}

export function HomeView({
  songs,
  user,
  authBusy,
  localImportCount,
  importingLocal,
  onNavigate,
  onOpenSong,
  onToggleFavourite,
  onEditSong,
  onDeleteSong,
  onCopySong,
  onSignIn,
  onSignOut,
  onImportLocalSongs,
}: HomeViewProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  const favouriteCount = songs.filter((s) => s.isFavourite).length;
  const recentSongs = songs.slice(0, 6);

  return (
    <div className="space-y-8 md:space-y-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E9E3F5] rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-[#6D28D9]">
              Personal Lyrics &amp; Music Notebook
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#1A132B] leading-[1.12] [text-wrap:balance]">
              Write, organize, and export your songs in Hindi and English.
            </h1>
            <p className="mt-4 text-base text-[#5D5275] leading-relaxed max-w-xl">
              Keep song titles, singer names, categories, Hindi lyrics, English lyrics, and musical
              notes together in one fast mobile songbook with instant Copy, PDF, and TXT exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add New Song
            </button>

            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#DFD6F2] bg-white text-[#2B1F47] text-sm font-semibold hover:bg-[#F7F4FD] transition-colors whitespace-nowrap shrink-0"
            >
              Browse My Songs
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Account / Cloud Sync Strip */}
          <div className="pt-5 border-t border-[#F1ECF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {user ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cloud className="w-4 h-4 text-[#6D28D9] shrink-0" />
                  <p className="text-xs sm:text-sm text-[#5D5275] truncate">
                    Synced as{' '}
                    <span className="font-semibold text-[#1A132B]">
                      {user.displayName || user.email}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {localImportCount > 0 && (
                    <button
                      type="button"
                      onClick={onImportLocalSongs}
                      disabled={importingLocal}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4EEFF] text-[#5B21B6] text-xs font-semibold hover:bg-[#EAE0FF] transition-colors whitespace-nowrap"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      {importingLocal
                        ? 'Importing...'
                        : `Import ${localImportCount} Local ${localImportCount === 1 ? 'Song' : 'Songs'}`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    disabled={authBusy}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#5D5275] hover:text-[#1A132B] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cloud className="w-4 h-4 text-[#6D28D9] shrink-0" />
                  <p className="text-xs sm:text-sm text-[#5D5275]">
                    Saved on this device. Sign in with Google to sync across phones and browsers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD6F2] bg-[#FAF8FF] text-[#5B21B6] text-xs font-semibold hover:bg-[#F1EAFF] transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {authBusy ? 'Signing in...' : 'Sign in with Google'}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#E9E3F5] bg-[#F5F1FC] min-h-[220px] sm:min-h-[280px] lg:min-h-0">
          {!heroImgError ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Bright white and violet music composition desk with an open lyrics notebook and white studio headphones"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[240px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F7F4FD] to-[#EAE0FF]">
              <Music2 className="w-12 h-12 text-[#6D28D9] mb-3" />
              <p className="font-display text-lg font-semibold text-[#1A132B]">My Songs Lyrics</p>
              <p className="text-xs text-[#5D5275] mt-1">Hindi, English &amp; Musical Notes</p>
            </div>
          )}
        </div>
      </section>

      {/* Primary Home Navigation Grid: Add New Song, My Songs, Search Songs, Favourite Songs */}
      <section aria-label="Quick navigation">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="text-left bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-2xl p-5 sm:p-6 transition-colors active:scale-[0.99] flex flex-col justify-between min-h-[136px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <h2 className="font-display text-base sm:text-lg font-bold">Add New Song</h2>
              <p className="mt-1 text-xs sm:text-sm text-white/80">
                Write lyrics &amp; musical notes
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-left bg-white hover:border-[#CBB9F2] border border-[#E9E3F5] rounded-2xl p-5 sm:p-6 transition-colors active:scale-[0.99] flex flex-col justify-between min-h-[136px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-[#F4EEFF] text-[#6D28D9] flex items-center justify-center">
                <Library className="w-5 h-5" />
              </div>
              <span className="font-display text-2xl font-bold text-[#1A132B] tabular-nums">
                {songs.length}
              </span>
            </div>
            <div className="mt-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#1A132B]">
                My Songs
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5D5275]">
                All saved titles &amp; categories
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="text-left bg-white hover:border-[#CBB9F2] border border-[#E9E3F5] rounded-2xl p-5 sm:p-6 transition-colors active:scale-[0.99] flex flex-col justify-between min-h-[136px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
          >
            <div className="w-11 h-11 rounded-xl bg-[#F4EEFF] text-[#6D28D9] flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#1A132B]">
                Search Songs
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5D5275]">
                Find by title, singer, or verse
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('favourites')}
            className="text-left bg-white hover:border-[#CBB9F2] border border-[#E9E3F5] rounded-2xl p-5 sm:p-6 transition-colors active:scale-[0.99] flex flex-col justify-between min-h-[136px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="w-11 h-11 rounded-xl bg-[#F4EEFF] text-[#6D28D9] flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
              <span className="font-display text-2xl font-bold text-[#1A132B] tabular-nums">
                {favouriteCount}
              </span>
            </div>
            <div className="mt-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#1A132B]">
                Favourite Songs
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5D5275]">
                Your starred go-to song list
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Recently Updated Songs */}
      <section aria-labelledby="recent-songs-heading">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2
              id="recent-songs-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#1A132B]"
            >
              Recently Updated
            </h2>
            <p className="text-sm text-[#5D5275] mt-0.5">
              Tap any song to read lyrics, edit notes, or export as PDF and TXT.
            </p>
          </div>
          {songs.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#6D28D9] hover:bg-[#F5F1FC] transition-colors whitespace-nowrap shrink-0"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {recentSongs.length === 0 ? (
          <div className="bg-white border border-[#E9E3F5] rounded-3xl p-8 text-center">
            <p className="font-display text-lg font-semibold text-[#1A132B]">
              Your songbook is ready for its first song
            </p>
            <p className="mt-1 text-sm text-[#5D5275] max-w-md mx-auto">
              Save Hindi lyrics, English lyrics, singer details, and musical notes in seconds.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="mt-5 inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add New Song
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {recentSongs.map((song) => (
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
      </section>
    </div>
  );
}
