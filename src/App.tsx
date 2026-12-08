import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Heart, Home, Library, Plus, Search } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createCloudSong,
  deleteCloudSong,
  importSongsToCloud,
  loadLocalSongs,
  saveLocalSongs,
  sanitizeSongDraft,
  subscribeUserSongs,
  toggleCloudFavourite,
  updateCloudSong,
} from './lib/songStorage';
import {
  copyTextToClipboard,
  exportSongAsPdf,
  exportSongAsTxt,
  formatSongAsText,
} from './lib/exportSong';
import { AppView, LyricTab, Song, SongDraft } from './types/song';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { SongLibraryView } from './components/SongLibraryView';
import { SearchSongsView } from './components/SearchSongsView';
import { SongDetailView } from './components/SongDetailView';
import { SongEditorView } from './components/SongEditorView';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, ToastState } from './components/Toast';

function MySongsLyricsApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [localSongs, setLocalSongs] = useState<Song[]>(() => loadLocalSongs());
  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [importingLocal, setImportingLocal] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<AppView>('home');
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [songPendingDelete, setSongPendingDelete] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Auth readiness subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Firestore live sync strictly gated on authReady and authenticated uid
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudSongs([]);
      setLoadingCloud(false);
      return;
    }

    setLoadingCloud(true);
    const unsubscribe = subscribeUserSongs(
      uid,
      (songs) => {
        setCloudSongs(songs);
        setLoadingCloud(false);
      },
      (error) => {
        setLoadingCloud(false);
        setFatalError(error);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  // Surface Firestore permission errors to ErrorBoundary
  if (fatalError) {
    throw fatalError;
  }

  const songs = useMemo(() => {
    return uid ? cloudSongs : localSongs;
  }, [uid, cloudSongs, localSongs]);

  const selectedSong = useMemo(() => {
    if (!selectedSongId) return null;
    return songs.find((s) => s.id === selectedSongId) ?? null;
  }, [songs, selectedSongId]);

  // Offer import if signed in and local device has non-imported songs
  const importableLocalSongs = useMemo(() => {
    if (!uid) return [];
    const existingTitles = new Set(cloudSongs.map((s) => s.title.trim().toLowerCase()));
    return localSongs.filter((s) => !existingTitles.has(s.title.trim().toLowerCase()));
  }, [uid, cloudSongs, localSongs]);

  const navigateTo = useCallback(
    (nextView: AppView) => {
      if (view === 'home' || view === 'library' || view === 'search' || view === 'favourites') {
        setPreviousView(view);
      }
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view]
  );

  const handleOpenSong = useCallback(
    (song: Song) => {
      if (view === 'home' || view === 'library' || view === 'search' || view === 'favourites') {
        setPreviousView(view);
      }
      setSelectedSongId(song.id);
      setView('detail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view]
  );

  const handleEditSong = useCallback(
    (song: Song) => {
      if (view === 'home' || view === 'library' || view === 'search' || view === 'favourites') {
        setPreviousView(view);
      }
      setSelectedSongId(song.id);
      setView('edit');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view]
  );

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google. Cloud sync is active.');
    } catch (err) {
      const errText = err instanceof Error ? err.message : String(err);
      let msg = 'Could not complete Google sign-in. Please try again.';
      if (errText.includes('popup-closed')) {
        msg = 'Sign-in was cancelled.';
      } else if (errText.includes('unauthorized-domain')) {
        msg = 'Add this app domain to Firebase Authentication → Settings → Authorized domains.';
      } else if (errText.includes('operation-not-allowed')) {
        msg = 'Enable Google sign-in under Firebase Authentication → Sign-in method.';
      }
      showToast(msg, 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setSelectedSongId(null);
      setView('home');
      showToast('Signed out. Switched to local device songbook.');
    } catch {
      showToast('Could not sign out right now.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleImportLocalSongs = async () => {
    if (!uid || importableLocalSongs.length === 0) return;
    setImportingLocal(true);
    try {
      const count = await importSongsToCloud(uid, importableLocalSongs);
      showToast(`Synced ${count} ${count === 1 ? 'song' : 'songs'} to your cloud library.`);
    } catch (error) {
      setFatalError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setImportingLocal(false);
    }
  };

  const handleSaveSong = async (draft: SongDraft) => {
    setSaving(true);
    const clean = sanitizeSongDraft(draft);

    try {
      if (uid) {
        if (view === 'edit' && selectedSong) {
          await updateCloudSong(selectedSong.id, clean);
          showToast('Song updated.');
          setView('detail');
        } else {
          const createdId = await createCloudSong(uid, clean);
          setSelectedSongId(createdId);
          showToast('New song saved to cloud.');
          setView('detail');
        }
      } else {
        const now = Date.now();
        if (view === 'edit' && selectedSong) {
          const updated = localSongs.map((s) =>
            s.id === selectedSong.id
              ? {
                  ...s,
                  ...clean,
                  updatedAtMs: now,
                }
              : s
          );
          updated.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
          setLocalSongs(updated);
          saveLocalSongs(updated);
          showToast('Song updated.');
          setView('detail');
        } else {
          const newSong: Song = {
            id: `song-${now}-${Math.random().toString(36).slice(2, 8)}`,
            ownerId: 'local',
            ...clean,
            createdAtMs: now,
            updatedAtMs: now,
          };
          const updated = [newSong, ...localSongs];
          setLocalSongs(updated);
          saveLocalSongs(updated);
          setSelectedSongId(newSong.id);
          showToast('New song saved.');
          setView('detail');
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setFatalError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavourite = async (song: Song) => {
    const nextValue = !song.isFavourite;
    try {
      if (uid) {
        await toggleCloudFavourite(song.id, nextValue);
      } else {
        const updated = localSongs.map((s) =>
          s.id === song.id ? { ...s, isFavourite: nextValue, updatedAtMs: Date.now() } : s
        );
        setLocalSongs(updated);
        saveLocalSongs(updated);
      }
      showToast(nextValue ? 'Added to Favourite Songs.' : 'Removed from Favourite Songs.');
    } catch (error) {
      setFatalError(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const handleConfirmDelete = async () => {
    if (!songPendingDelete) return;
    setDeleting(true);
    const target = songPendingDelete;

    try {
      if (uid) {
        await deleteCloudSong(target.id);
      } else {
        const updated = localSongs.filter((s) => s.id !== target.id);
        setLocalSongs(updated);
        saveLocalSongs(updated);
      }

      if (selectedSongId === target.id) {
        setSelectedSongId(null);
        setView(previousView === 'detail' || previousView === 'edit' ? 'library' : previousView);
      }
      setSongPendingDelete(null);
      showToast(`Deleted "${target.title}".`);
    } catch (error) {
      setFatalError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setDeleting(false);
    }
  };

  const handleCopySong = async (song: Song, section: LyricTab = 'all') => {
    const text = formatSongAsText(song, section);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      const label =
        section === 'all'
          ? 'Song lyrics & notes copied.'
          : section === 'hindi'
            ? 'Hindi lyrics copied.'
            : section === 'english'
              ? 'English lyrics copied.'
              : 'Musical notes copied.';
      showToast(label);
    } else {
      showToast('Could not access clipboard on this device.', 'error');
    }
  };

  const handleExportTxt = (song: Song) => {
    try {
      exportSongAsTxt(song);
      showToast('TXT file downloaded.');
    } catch {
      showToast('Could not export TXT file.', 'error');
    }
  };

  const handleExportPdf = async (song: Song) => {
    setExportingPdf(true);
    try {
      await exportSongAsPdf(song);
      showToast('PDF file downloaded.');
    } catch {
      showToast('Could not export PDF file.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const isEditorView = view === 'add' || view === 'edit';
  const navItems: { id: 'home' | 'library' | 'search' | 'favourites'; label: string; mobileLabel: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
    { id: 'library', label: 'My Songs', mobileLabel: 'My Songs', icon: Library },
    { id: 'search', label: 'Search', mobileLabel: 'Search', icon: Search },
    { id: 'favourites', label: 'Favourites', mobileLabel: 'Favourites', icon: Heart },
  ];

  const activeNavId =
    view === 'home' || view === 'library' || view === 'search' || view === 'favourites'
      ? view
      : previousView;

  return (
    <div className="min-h-screen bg-[#FAF9FC] text-[#1A132B] flex flex-col">
      {/* Desktop Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E9E3F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1A132B] hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-lg"
          >
            My Songs Lyrics
          </button>

          {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5D5275]"
          >
            {navItems.map((item) => {
              const isActive = activeNavId === item.id && !isEditorView;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#6D28D9] font-semibold'
                      : 'text-[#5D5275] hover:text-[#1A132B]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-[1.15rem] h-0.5 bg-[#6D28D9] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('add')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-xs sm:text-sm font-semibold hover:bg-[#5B21B6] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Song</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ${
          isEditorView ? 'pb-24 md:pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        {view === 'home' && (
          <HomeView
            songs={songs}
            user={user}
            authBusy={authBusy}
            localImportCount={importableLocalSongs.length}
            importingLocal={importingLocal}
            onNavigate={navigateTo}
            onOpenSong={handleOpenSong}
            onToggleFavourite={handleToggleFavourite}
            onEditSong={handleEditSong}
            onDeleteSong={setSongPendingDelete}
            onCopySong={(s) => handleCopySong(s, 'all')}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onImportLocalSongs={handleImportLocalSongs}
          />
        )}

        {(view === 'library' || view === 'favourites') && (
          <SongLibraryView
            mode={view}
            songs={songs}
            loading={Boolean(uid) && loadingCloud}
            onAddNew={() => navigateTo('add')}
            onOpenSong={handleOpenSong}
            onToggleFavourite={handleToggleFavourite}
            onEditSong={handleEditSong}
            onDeleteSong={setSongPendingDelete}
            onCopySong={(s) => handleCopySong(s, 'all')}
          />
        )}

        {view === 'search' && (
          <SearchSongsView
            songs={songs}
            onOpenSong={handleOpenSong}
            onToggleFavourite={handleToggleFavourite}
            onEditSong={handleEditSong}
            onDeleteSong={setSongPendingDelete}
            onCopySong={(s) => handleCopySong(s, 'all')}
          />
        )}

        {view === 'detail' && selectedSong && (
          <SongDetailView
            song={selectedSong}
            exportingPdf={exportingPdf}
            onBack={() =>
              navigateTo(
                previousView === 'detail' || previousView === 'edit' ? 'library' : previousView
              )
            }
            onEdit={handleEditSong}
            onDelete={setSongPendingDelete}
            onToggleFavourite={handleToggleFavourite}
            onCopy={handleCopySong}
            onExportPdf={handleExportPdf}
            onExportTxt={handleExportTxt}
          />
        )}

        {view === 'detail' && !selectedSong && (
          <div className="bg-white border border-[#E9E3F5] rounded-2xl p-8 text-center max-w-md mx-auto">
            <p className="font-display text-lg font-bold text-[#1A132B]">Song not found</p>
            <p className="mt-1 text-sm text-[#5D5275]">
              This song may have been removed or moved.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('library')}
              className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] transition-colors"
            >
              Back to My Songs
            </button>
          </div>
        )}

        {view === 'add' && (
          <SongEditorView
            key="add-song"
            mode="add"
            saving={saving}
            onSave={handleSaveSong}
            onCancel={() => navigateTo(previousView === 'add' ? 'home' : previousView)}
          />
        )}

        {view === 'edit' && selectedSong && (
          <SongEditorView
            key={`edit-${selectedSong.id}`}
            mode="edit"
            initialSong={selectedSong}
            saving={saving}
            onSave={handleSaveSong}
            onCancel={() => setView('detail')}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#ECE6F7] bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between text-xs text-[#6E6189]">
          <span>My Songs Lyrics · Personal Hindi, English &amp; Musical Notes Songbook</span>
          <span className="tabular-nums">
            {songs.length} {songs.length === 1 ? 'Song' : 'Songs'} Saved
          </span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Navigation, hidden while editing so Save bar has room) */}
      {!isEditorView && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E9E3F5] pb-safe"
        >
          <div className="grid grid-cols-4 items-center h-15">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNavId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    isActive ? 'text-[#6D28D9]' : 'text-[#6E6189] hover:text-[#1A132B]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${
                      isActive && item.id === 'favourites' ? 'fill-[#6D28D9]' : ''
                    }`}
                  />
                  <span className={`text-[11px] leading-tight tracking-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(songPendingDelete)}
        title="Delete this song?"
        description={
          songPendingDelete
            ? `"${songPendingDelete.title}" and all of its Hindi lyrics, English lyrics, and musical notes will be permanently deleted.`
            : ''
        }
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setSongPendingDelete(null)}
      />

      {/* Toast Notifications */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MySongsLyricsApp />
    </ErrorBoundary>
  );
}
