import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ChevronDown, LogOut, Search, Shield, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  CloudSyncMode,
  createCloudSong,
  deleteCloudSong,
  isAdminAccount,
  loadLocalSongs,
  sanitizeSongDraft,
  saveLocalSongs,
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
import { AppLanguage, loadSavedLanguage, saveLanguage, TRANSLATIONS } from './lib/i18n';
import { LyricTab, Song, SONG_CATEGORIES, SongCategory, SongDraft } from './types/song';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SongCard } from './components/SongCard';
import { SongDetailModal } from './components/SongDetailModal';
import { SongEditorModal } from './components/SongEditorModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, ToastState } from './components/Toast';
import { GoogleAdSlot } from './components/GoogleAdSlot';

type CategorySelection = '' | 'ALL' | 'FAVOURITES' | SongCategory;

const SELECTED_CATEGORY_STORAGE_KEY = 'my_songs_lyrics_selected_category_v1';

function loadSavedCategory(): CategorySelection {
  try {
    const saved = window.localStorage.getItem(SELECTED_CATEGORY_STORAGE_KEY);
    if (!saved) return '';
    if (saved === 'ALL' || saved === 'FAVOURITES') return saved;
    if ((SONG_CATEGORIES as readonly string[]).includes(saved)) {
      return saved as SongCategory;
    }
    return '';
  } catch {
    return '';
  }
}

function saveSelectedCategory(value: CategorySelection): void {
  try {
    window.localStorage.setItem(SELECTED_CATEGORY_STORAGE_KEY, value);
  } catch {
    // Ignore storage quota errors
  }
}

function buildGoogleLyricsQuery(raw: string, lang: AppLanguage): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/lyrics|लिरिक्स/i.test(trimmed)) return trimmed;
  return `${trimmed} ${lang === 'hi' ? 'hindi lyrics' : 'lyrics'}`;
}

function MySongsLyricsApp() {
  const [lang, setLang] = useState<AppLanguage>(() => loadSavedLanguage());
  const t = TRANSLATIONS[lang];

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [localSongs, setLocalSongs] = useState<Song[]>(() => loadLocalSongs());
  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [cloudMode, setCloudMode] = useState<CloudSyncMode>('local');
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [selectedCategory, setSelectedCategoryState] = useState<CategorySelection>(() =>
    loadSavedCategory()
  );
  const [googleSearchText, setGoogleSearchText] = useState('');
  const googleInputRef = useRef<HTMLInputElement | null>(null);

  const setSelectedCategory = useCallback((next: CategorySelection) => {
    setSelectedCategoryState(next);
    saveSelectedCategory(next);
  }, []);

  const [readerSongId, setReaderSongId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);

  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [songPendingDelete, setSongPendingDelete] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    setLang(nextLang);
    saveLanguage(nextLang);
  };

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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const isAdmin = isAdminAccount(user?.email, user?.emailVerified);

  useEffect(() => {
    if (!authReady || !uid) {
      setCloudSongs([]);
      setCloudMode('local');
      setLoadingCloud(false);
      return;
    }

    setLoadingCloud(true);
    const unsubscribe = subscribeUserSongs(
      uid,
      (songs, mode) => {
        setCloudSongs(songs);
        setCloudMode(mode);
        setLoadingCloud(false);
      },
      () => {
        setCloudMode('local');
        setLoadingCloud(false);
      },
      (error) => {
        setCloudMode('local');
        setLoadingCloud(false);
        setFatalError(error);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  if (fatalError) {
    throw fatalError;
  }

  const useCloudStorage = Boolean(uid && cloudMode !== 'local');
  const cloudSongIds = useMemo(() => new Set(cloudSongs.map((s) => s.id)), [cloudSongs]);

  const songs = useMemo(() => {
    if (!useCloudStorage) return localSongs;
    const merged = [...cloudSongs];
    for (const localSong of localSongs) {
      if (!cloudSongIds.has(localSong.id) && !localSong.id.startsWith('starter-')) {
        merged.push(localSong);
      }
    }
    if (merged.length === 0) return localSongs;
    merged.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return merged;
  }, [useCloudStorage, cloudSongs, localSongs, cloudSongIds]);

  const handleAdminSignIn = async () => {
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (isAdminAccount(result.user.email, result.user.emailVerified)) {
        showToast(t.toastSignedIn);
      } else {
        showToast(t.adminNotAllowedToast);
      }
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast(t.toastSignInCancelled);
      } else if (code === 'auth/unauthorized-domain') {
        showToast(t.toastUnauthorizedDomain, 'error');
      } else if (code === 'auth/operation-not-allowed') {
        showToast(t.toastGoogleDisabled, 'error');
      } else {
        showToast(t.toastSignInError, 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setSongPendingDelete(null);
      showToast(t.toastSignedOut);
    } catch {
      showToast(t.toastSignOutError, 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of SONG_CATEGORIES) {
      map[cat] = 0;
    }
    for (const song of songs) {
      map[song.category] = (map[song.category] || 0) + 1;
    }
    return map;
  }, [songs]);

  const favouriteCount = useMemo(() => songs.filter((s) => s.isFavourite).length, [songs]);

  const readerSong = useMemo(() => {
    if (!readerSongId) return null;
    return songs.find((s) => s.id === readerSongId) ?? null;
  }, [songs, readerSongId]);

  const shouldShowSongs = selectedCategory !== '';

  const visibleSongs = useMemo(() => {
    if (!shouldShowSongs) return [];
    return songs.filter((song) => {
      if (selectedCategory === 'FAVOURITES') return song.isFavourite;
      if (selectedCategory !== 'ALL') {
        return song.category === selectedCategory;
      }
      return true;
    });
  }, [shouldShowSongs, songs, selectedCategory]);

  const handleFullPageRefresh = () => {
    try {
      window.localStorage.removeItem(SELECTED_CATEGORY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSelectedCategoryState('');
    setGoogleSearchText('');
    setReaderSongId(null);
    setEditorOpen(false);
    setEditingSong(null);
    setSongPendingDelete(null);
    window.scrollTo(0, 0);
    window.location.reload();
  };

  const handleOpenAddModal = () => {
    setEditingSong(null);
    setReaderSongId(null);
    setEditorOpen(true);
  };

  const handleOpenEditModal = (song: Song) => {
    setReaderSongId(null);
    setEditingSong(song);
    setEditorOpen(true);
  };

  const saveLocally = useCallback(
    (clean: SongDraft, existingToEdit: Song | null) => {
      const now = Date.now();
      if (existingToEdit) {
        const existsInLocal = localSongs.some((s) => s.id === existingToEdit.id);
        const updated = existsInLocal
          ? localSongs.map((s) =>
              s.id === existingToEdit.id ? { ...s, ...clean, updatedAtMs: now } : s
            )
          : [{ ...existingToEdit, ...clean, updatedAtMs: now }, ...localSongs];
        updated.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setLocalSongs(updated);
        saveLocalSongs(updated);
        setEditingSong(null);
        showToast(t.toastSongUpdated);
      } else {
        const newSong: Song = {
          id: `song-${now}-${Math.random().toString(36).slice(2, 8)}`,
          ownerId: uid ?? 'local',
          ...clean,
          createdAtMs: now,
          updatedAtMs: now,
        };
        const updated = [newSong, ...localSongs];
        setLocalSongs(updated);
        saveLocalSongs(updated);
        showToast(t.toastSongSavedLocal);
      }
    },
    [localSongs, uid, showToast, t.toastSongUpdated, t.toastSongSavedLocal]
  );

  const handleSaveSong = async (draft: SongDraft): Promise<boolean> => {
    setSaving(true);
    const clean = sanitizeSongDraft(draft);

    try {
      const isEditingCloudSong = Boolean(editingSong && cloudSongIds.has(editingSong.id));

      if (useCloudStorage && uid && (!editingSong || isEditingCloudSong)) {
        try {
          if (editingSong) {
            await updateCloudSong(editingSong.id, clean);
            setEditingSong(null);
            showToast(t.toastSongUpdated);
          } else {
            await createCloudSong(uid, clean, cloudMode === 'shared');
            showToast(t.toastSongSavedCloud);
          }
        } catch {
          // Guarantee the song is saved immediately even if cloud rules or network reject it
          saveLocally(clean, editingSong);
        }
      } else {
        saveLocally(clean, editingSong);
      }

      // Immediately open the song's category so the saved song is visible right away
      setSelectedCategory(clean.category);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavourite = async (song: Song) => {
    const nextValue = !song.isFavourite;
    const isCloudSong = useCloudStorage && uid && cloudSongIds.has(song.id);

    if (isCloudSong) {
      try {
        await toggleCloudFavourite(song.id, nextValue);
        showToast(nextValue ? t.toastFavAdded : t.toastFavRemoved);
        return;
      } catch {
        // Fall back to local toggle if cloud update fails
      }
    }

    const updated = localSongs.map((s) =>
      s.id === song.id ? { ...s, isFavourite: nextValue, updatedAtMs: Date.now() } : s
    );
    setLocalSongs(updated);
    saveLocalSongs(updated);
    showToast(nextValue ? t.toastFavAdded : t.toastFavRemoved);
  };

  const handleRequestDelete = (song: Song) => {
    if (!isAdmin) {
      showToast(t.adminOnlyDeleteToast, 'error');
      return;
    }
    setSongPendingDelete(song);
  };

  const handleConfirmDelete = async () => {
    if (!songPendingDelete || !isAdmin) return;
    setDeleting(true);
    const target = songPendingDelete;

    try {
      if (useCloudStorage && uid && cloudSongIds.has(target.id)) {
        await deleteCloudSong(target.id);
      }
      if (localSongs.some((s) => s.id === target.id)) {
        const updated = localSongs.filter((s) => s.id !== target.id);
        setLocalSongs(updated);
        saveLocalSongs(updated);
      }

      if (readerSongId === target.id) setReaderSongId(null);
      if (editingSong?.id === target.id) {
        setEditingSong(null);
        setEditorOpen(false);
      }
      setSongPendingDelete(null);
      showToast(t.toastSongDeleted(target.title));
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
      const msg =
        section === 'all'
          ? t.toastCopiedAll
          : section === 'hindi'
            ? t.toastCopiedHindi
            : section === 'english'
              ? t.toastCopiedEnglish
              : t.toastCopiedNotes;
      showToast(msg);
    } else {
      showToast(t.toastCopyError, 'error');
    }
  };

  const handleExportTxt = (song: Song) => {
    try {
      exportSongAsTxt(song);
      showToast(t.toastTxtDownloaded);
    } catch {
      showToast(t.toastTxtError, 'error');
    }
  };

  const handleExportPdf = async (song: Song) => {
    setExportingPdf(true);
    try {
      await exportSongAsPdf(song);
      showToast(t.toastPdfDownloaded);
    } catch {
      showToast(t.toastPdfError, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const defaultEditorCategory: SongCategory =
    selectedCategory && selectedCategory !== 'ALL' && selectedCategory !== 'FAVOURITES'
      ? selectedCategory
      : 'Wedding Songs';

  return (
    <div className="min-h-screen text-white flex flex-col bg-[radial-gradient(ellipse_85%_48%_at_50%_6%,#311459_0%,#160A29_46%,#0B0615_100%)]">
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-7 pb-14">
        {/* Top Utility Bar: Admin Control (left) & Bilingual Switcher (right) */}
        <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
          <div className="flex items-center gap-1.5">
            {!user ? (
              <button
                type="button"
                onClick={handleAdminSignIn}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#1C1034]/80 border border-[#3E2A66] text-xs font-semibold text-[#B8AACF] hover:text-white hover:border-[#FBBF4A] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 text-[#FBBF4A]" />
                {authBusy ? t.adminLoggingIn : t.adminLoginBtn}
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                {isAdmin && (
                  <span className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-[#FBBF4A]/15 border border-[#FBBF4A]/60 text-xs font-bold text-[#FBBF4A] whitespace-nowrap">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t.adminActiveLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authBusy}
                  aria-label={t.signOut}
                  title={t.signOut}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-[#1C1034]/80 border border-[#3E2A66] text-xs font-semibold text-[#B8AACF] hover:text-white hover:border-[#FF3B7F] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.signOut}</span>
                </button>
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5" role="group" aria-label="Language">
            <button
              type="button"
              onClick={() => handleChangeLanguage('hi')}
              aria-pressed={lang === 'hi'}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-sm font-semibold font-devanagari transition-colors whitespace-nowrap ${
                lang === 'hi'
                  ? 'bg-[#FBBF4A] text-[#170C2B]'
                  : 'bg-[#1C1034]/80 border border-[#3E2A66] text-[#B8AACF] hover:text-white'
              }`}
            >
              हिंदी
            </button>
            <button
              type="button"
              onClick={() => handleChangeLanguage('en')}
              aria-pressed={lang === 'en'}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[#FBBF4A] text-[#170C2B]'
                  : 'bg-[#1C1034]/80 border border-[#3E2A66] text-[#B8AACF] hover:text-white'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Brand Title (Tap for Full Page Refresh) & Subtitle */}
        <header className="mb-6">
          <h1 className="font-display text-[2.45rem] sm:text-5xl font-semibold tracking-tight text-white leading-[1.08]">
            <button
              type="button"
              onClick={handleFullPageRefresh}
              className="text-left hover:text-[#FBBF4A] active:opacity-80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF4A] rounded-lg cursor-pointer"
            >
              {t.brandName}
            </button>
          </h1>
          <p className="mt-1.5 text-base sm:text-lg font-medium text-[#FBBF4A]">{t.subtitle}</p>
        </header>

        {/* Primary Action Button */}
        <section aria-label="Primary actions" className="mb-7">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] active:scale-[0.98] text-white text-base font-bold transition-all whitespace-nowrap shrink-0"
          >
            {t.newSongBtn}
          </button>
        </section>

        {/* H2 Songs category Selector */}
        <section aria-label="Filter songs by category" className="space-y-3.5 mb-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#FBBF4A]">
              <label htmlFor="songs-category-select">{t.songsCategoryLabel}</label>
            </h2>
            {shouldShowSongs && (
              <span className="text-xs font-medium text-[#B8AACF] tabular-nums">
                {t.songCountLabel(visibleSongs.length)}
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="songs-category-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as CategorySelection)}
              className="w-full appearance-none min-h-[52px] pl-4 pr-11 py-3 rounded-xl border border-[#3B2B61] bg-[#130C24]/90 text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer"
            >
              <option value="" className="bg-[#160D2B] text-white">
                {t.selectCategoryPlaceholder}
              </option>
              <option value="ALL" className="bg-[#160D2B] text-white">
                {t.optionAllSongs} ({songs.length})
              </option>
              <option value="FAVOURITES" className="bg-[#160D2B] text-white">
                ★ {t.optionFavourites} ({favouriteCount})
              </option>
              {SONG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                  {t.categories[cat]} ({categoryCounts[cat] || 0})
                </option>
              ))}
            </select>
            <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </section>

        {/* Search by Google Lyrics Bar */}
        <section aria-label={t.googleSearchHeading} className="mb-7 space-y-2.5">
          <h2 className="font-display text-lg font-bold text-[#FBBF4A]">
            <label htmlFor="google-lyrics-search-input">{t.googleSearchHeading}</label>
          </h2>
          <form
            action="https://www.google.com/search"
            method="get"
            target="_blank"
            rel="noopener noreferrer"
            onSubmit={(event) => {
              if (!googleSearchText.trim()) {
                event.preventDefault();
                googleInputRef.current?.focus();
              }
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="hidden"
              name="q"
              value={buildGoogleLyricsQuery(googleSearchText, lang)}
            />
            <div className="relative flex-1 flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 flex items-center justify-center w-6 h-6 rounded-full bg-white/95 shadow-xs"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
              </span>
              <input
                ref={googleInputRef}
                id="google-lyrics-search-input"
                type="search"
                value={googleSearchText}
                onChange={(e) => setGoogleSearchText(e.target.value)}
                placeholder={t.googleSearchPlaceholder}
                enterKeyHint="search"
                className="w-full min-h-[52px] pl-12 pr-12 py-3 rounded-xl border border-[#3B2B61] bg-[#130C24]/90 text-base text-white placeholder:text-[#8E7FB0] focus:outline-none focus:border-[#FBBF4A] transition-colors"
              />
              {googleSearchText && (
                <button
                  type="button"
                  onClick={() => {
                    setGoogleSearchText('');
                    googleInputRef.current?.focus();
                  }}
                  aria-label={t.clearSearch}
                  className="absolute right-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B8AACF] hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] active:scale-[0.98] text-[#170C2B] text-base font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              {t.googleSearchBtn}
            </button>
          </form>
        </section>

        {/* Songs Results Area */}
        <section aria-label="Songs list">
          {!shouldShowSongs ? (
            <div className="pt-2 space-y-6">
              <div className="space-y-3">
                <p className="text-base sm:text-lg text-[#9B8DB8]">{t.selectCategoryHint}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('ALL')}
                    className="min-h-[40px] text-[#FBBF4A] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    {t.showAllQuickLink} ({songs.length})
                  </button>
                  <span aria-hidden="true" className="text-[#59477D]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('FAVOURITES')}
                    className="min-h-[40px] text-[#FF6DA0] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    {t.showFavouritesQuickLink} ({favouriteCount})
                  </button>
                </div>
              </div>

              {/* Mid-page Google Ad Placement filling open home space */}
              <GoogleAdSlot
                slotId={import.meta.env.VITE_ADSENSE_SLOT_MID}
                label={t.adLabel}
                placeholderTitle={t.adPlaceholderTitle}
                placeholderSub={t.adPlaceholderSub}
                variant="rectangle"
              />
            </div>
          ) : Boolean(uid) && loadingCloud ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 space-y-3 animate-pulse"
                >
                  <div className="h-5 w-2/3 bg-[#2B1B4C] rounded-lg" />
                  <div className="h-3.5 w-1/2 bg-[#231540] rounded-lg" />
                  <div className="h-10 w-full bg-[#1C1134] rounded-lg" />
                </div>
              ))}
            </div>
          ) : visibleSongs.length === 0 ? (
            <div className="bg-[#160D2B]/80 border border-[#322154] rounded-2xl p-7 text-center">
              <h2 className="font-display text-lg font-bold text-white">{t.emptyCategoryTitle}</h2>
              <p className="mt-1 text-sm text-[#B4A6D1]">{t.emptyCategoryDesc}</p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-sm font-bold transition-colors whitespace-nowrap"
                >
                  {t.newSongBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleSongs.map((song) => (
                <SongCard
                  key={song.id}
                  song={song}
                  t={t}
                  canDelete={isAdmin}
                  onOpen={(s) => setReaderSongId(s.id)}
                  onToggleFavourite={handleToggleFavourite}
                  onEdit={handleOpenEditModal}
                  onDelete={handleRequestDelete}
                  onCopy={(s) => handleCopySong(s, 'hindi')}
                  onExportPdf={handleExportPdf}
                  onExportTxt={handleExportTxt}
                />
              ))}
            </div>
          )}
        </section>

        {/* Bottom Responsive Google Ad Placement */}
        <div className="mt-8">
          <GoogleAdSlot
            slotId={import.meta.env.VITE_ADSENSE_SLOT_BOTTOM}
            label={t.adLabel}
            placeholderTitle={t.adPlaceholderTitle}
            placeholderSub={t.adPlaceholderSub}
            variant="banner"
          />
        </div>
      </main>

      {/* Add / Edit Song Modal */}
      <SongEditorModal
        open={editorOpen}
        editingSong={editingSong}
        defaultCategory={defaultEditorCategory}
        saving={saving}
        t={t}
        onSave={handleSaveSong}
        onClose={() => {
          setEditorOpen(false);
          setEditingSong(null);
        }}
      />

      {/* Lyrics & Musical Notes Reader Modal */}
      <SongDetailModal
        song={readerSong}
        t={t}
        canDelete={isAdmin}
        exportingPdf={exportingPdf}
        onClose={() => setReaderSongId(null)}
        onEdit={handleOpenEditModal}
        onDelete={handleRequestDelete}
        onToggleFavourite={handleToggleFavourite}
        onCopy={handleCopySong}
        onExportPdf={handleExportPdf}
        onExportTxt={handleExportTxt}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(songPendingDelete)}
        title={t.deleteModalTitle}
        description={songPendingDelete ? t.deleteModalDesc(songPendingDelete.title) : ''}
        confirmLabel={deleting ? t.deletingBtn : t.deleteConfirmBtn}
        cancelLabel={t.cancelBtn}
        isBusy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setSongPendingDelete(null)}
      />

      {/* Toast Feedback */}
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
