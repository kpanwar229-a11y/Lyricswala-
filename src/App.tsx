import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ChevronDown, FileText, Heart, LogOut, Search, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  BulkSongPatch,
  bulkUpdateCloudSongs,
  CloudSyncMode,
  createCloudSong,
  deleteCloudSong,
  deleteManyCloudSongs,
  isAdminAccount,
  isBundledPreloadedSongId,
  isPermissionDeniedError,
  loadLocalRhythmLists,
  loadLocalSongs,
  loadUserFavouriteIds,
  loadUserShowPlaylistIds,
  sanitizeSongDraft,
  saveCloudRhythmList,
  saveLocalRhythmLists,
  saveLocalSongs,
  saveUserFavouriteIds,
  saveUserShowPlaylistIds,
  setCloudUserFavourite,
  setCloudUserShowPlaylistSong,
  subscribeUserFavourites,
  subscribeUserShowPlaylist,
  subscribeUserSongs,
  syncLocalFavouritesToCloud,
  syncLocalShowPlaylistToCloud,
  syncUnsyncedLocalSongsToCloud,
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
import {
  LyricTab,
  RAGA_GENRES,
  RagaGenre,
  Song,
  SONG_CATEGORIES,
  SONG_SPEEDS,
  SongCategory,
  SongDraft,
  SongSpeed,
} from './types/song';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SongCard } from './components/SongCard';
import { SongDetailModal } from './components/SongDetailModal';
import { SongEditorModal } from './components/SongEditorModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, ToastState } from './components/Toast';
import { InfoPageId, InfoPageModal } from './components/InfoPageModal';
import { PaidPdfStoreSection } from './components/PaidPdfStoreSection';
import { SpecialRhythmSection } from './components/SpecialRhythmSection';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ShowPlaylistPicker } from './components/ShowPlaylistPicker';
import {
  createEmptyRhythmLists,
  RhythmSongLists,
  SPECIAL_RHYTHMS,
  SpecialRhythmId,
} from './types/rhythm';

type CategorySelection = '' | 'ALL' | 'FAVOURITES' | SongCategory;

const SELECTED_CATEGORY_STORAGE_KEY = 'my_songs_lyrics_selected_category_v1';
const SELECTED_RAGA_STORAGE_KEY = 'my_songs_lyrics_selected_raga_v1';
const SELECTED_SPEED_STORAGE_KEY = 'my_songs_lyrics_selected_speed_v1';

function loadSavedRaga(): RagaGenre {
  try {
    const saved = window.localStorage.getItem(SELECTED_RAGA_STORAGE_KEY);
    if (saved && (RAGA_GENRES as readonly string[]).includes(saved)) {
      return saved as RagaGenre;
    }
    return 'Major';
  } catch {
    return 'Major';
  }
}

function saveSelectedRaga(value: RagaGenre): void {
  try {
    window.localStorage.setItem(SELECTED_RAGA_STORAGE_KEY, value);
  } catch {
    // Ignore storage quota errors
  }
}

function loadSavedSpeed(): SongSpeed {
  try {
    const saved = window.localStorage.getItem(SELECTED_SPEED_STORAGE_KEY);
    if (saved && (SONG_SPEEDS as readonly string[]).includes(saved)) {
      return saved as SongSpeed;
    }
    return 'Fast';
  } catch {
    return 'Fast';
  }
}

function saveSelectedSpeed(value: SongSpeed): void {
  try {
    window.localStorage.setItem(SELECTED_SPEED_STORAGE_KEY, value);
  } catch {
    // Ignore storage quota errors
  }
}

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

const HASH_TO_INFO_PAGE: Record<string, InfoPageId> = {
  '#about': 'about',
  '#about-us': 'about',
  '#contact': 'contact',
  '#contact-us': 'contact',
  '#privacy': 'privacy',
  '#privacy-policy': 'privacy',
  '#disclaimer': 'disclaimer',
};

const INFO_PAGE_TO_HASH: Record<InfoPageId, string> = {
  about: '#about-us',
  contact: '#contact-us',
  privacy: '#privacy-policy',
  disclaimer: '#disclaimer',
};

function getInfoPageFromHash(): InfoPageId | null {
  try {
    return HASH_TO_INFO_PAGE[window.location.hash.toLowerCase()] ?? null;
  } catch {
    return null;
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
  const [localRhythmLists, setLocalRhythmLists] = useState<RhythmSongLists>(() =>
    loadLocalRhythmLists()
  );
  const [cloudRhythmLists, setCloudRhythmLists] = useState<RhythmSongLists>(() =>
    createEmptyRhythmLists()
  );
  const [cloudRhythmDocIds, setCloudRhythmDocIds] = useState<
    Partial<Record<SpecialRhythmId, string>>
  >({});
  const [localUserFavIds, setLocalUserFavIds] = useState<string[]>([]);
  const [cloudUserFavIds, setCloudUserFavIds] = useState<string[] | null>(null);
  const [localShowPlaylistIds, setLocalShowPlaylistIds] = useState<string[]>([]);
  const [cloudShowPlaylistIds, setCloudShowPlaylistIds] = useState<string[] | null>(null);
  const [showPlaylistPickerOpen, setShowPlaylistPickerOpen] = useState(false);
  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [cloudMode, setCloudMode] = useState<CloudSyncMode>('local');
  const [loadingCloud, setLoadingCloud] = useState(false);

  const [selectedCategory, setSelectedCategoryState] = useState<CategorySelection>(() =>
    loadSavedCategory()
  );
  const [favCategoryFilter, setFavCategoryFilter] = useState<'ALL' | SongCategory>('ALL');
  const [selectedRaga, setSelectedRagaState] = useState<RagaGenre>(() => loadSavedRaga());
  const [selectedSpeed, setSelectedSpeedState] = useState<SongSpeed>(() => loadSavedSpeed());
  const [googleSearchText, setGoogleSearchText] = useState('');
  const googleInputRef = useRef<HTMLInputElement | null>(null);

  const setSelectedCategory = useCallback((next: CategorySelection) => {
    setSelectedCategoryState(next);
    saveSelectedCategory(next);
  }, []);

  const setSelectedRaga = useCallback((next: RagaGenre) => {
    setSelectedRagaState(next);
    saveSelectedRaga(next);
  }, []);

  const setSelectedSpeed = useCallback((next: SongSpeed) => {
    setSelectedSpeedState(next);
    saveSelectedSpeed(next);
  }, []);

  const [readerSongId, setReaderSongId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageId | null>(() =>
    getInfoPageFromHash()
  );

  const handleOpenInfoPage = useCallback((page: InfoPageId) => {
    setActiveInfoPage(page);
    try {
      window.history.replaceState(null, '', INFO_PAGE_TO_HASH[page]);
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  const handleCloseInfoPage = useCallback(() => {
    setActiveInfoPage(null);
    try {
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveInfoPage(getInfoPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep canonical URL, og:url, html lang, and optional Google Search Console verification synced for Google SEO
  useEffect(() => {
    try {
      document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
      const canonicalHref = `${window.location.origin}${window.location.pathname}`;

      let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.rel = 'canonical';
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.href = canonicalHref;

      let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
      if (!ogUrlMeta) {
        ogUrlMeta = document.createElement('meta');
        ogUrlMeta.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrlMeta);
      }
      ogUrlMeta.content = canonicalHref;

      const verificationToken = (
        (import.meta as { env?: Record<string, string | undefined> }).env
          ?.VITE_GOOGLE_SITE_VERIFICATION || ''
      ).trim();
      if (verificationToken) {
        let gscMeta = document.querySelector<HTMLMetaElement>(
          'meta[name="google-site-verification"]'
        );
        if (!gscMeta) {
          gscMeta = document.createElement('meta');
          gscMeta.name = 'google-site-verification';
          document.head.appendChild(gscMeta);
        }
        gscMeta.content = verificationToken;
      }
    } catch {
      // Ignore DOM restrictions
    }
  }, [lang]);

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
      setCloudRhythmLists(createEmptyRhythmLists());
      setCloudRhythmDocIds({});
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
      () => {
        setCloudMode('local');
        setLoadingCloud(false);
      },
      isAdmin,
      (lists, docIds) => {
        setCloudRhythmLists(lists);
        setCloudRhythmDocIds(docIds);
      }
    );

    return unsubscribe;
  }, [authReady, uid, isAdmin]);

  // Private per-user Favourite Songs: isolated strictly by uid, persisted in Firestore + per-UID localStorage
  useEffect(() => {
    if (!authReady || !uid) {
      setLocalUserFavIds([]);
      setCloudUserFavIds(null);
      return;
    }

    const initialLocal = loadUserFavouriteIds(uid);
    setLocalUserFavIds(initialLocal);
    setCloudUserFavIds(null);

    let firstSnapshot = true;
    const unsubscribe = subscribeUserFavourites(
      uid,
      (cloudIds) => {
        if (firstSnapshot) {
          firstSnapshot = false;
          const localNow = loadUserFavouriteIds(uid);
          const merged = Array.from(new Set([...cloudIds, ...localNow]));
          setCloudUserFavIds(merged);
          setLocalUserFavIds(merged);
          saveUserFavouriteIds(uid, merged);
          if (localNow.some((id) => !cloudIds.includes(id))) {
            void syncLocalFavouritesToCloud(uid, localNow, cloudIds);
          }
          return;
        }
        setCloudUserFavIds(cloudIds);
        setLocalUserFavIds(cloudIds);
        saveUserFavouriteIds(uid, cloudIds);
      },
      () => {
        setCloudUserFavIds(null);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  // Private per-user My Show Playlist: isolated strictly by uid, persisted in Firestore + per-UID localStorage
  useEffect(() => {
    if (!authReady || !uid) {
      setLocalShowPlaylistIds([]);
      setCloudShowPlaylistIds(null);
      return;
    }

    const initialLocal = loadUserShowPlaylistIds(uid);
    setLocalShowPlaylistIds(initialLocal);
    setCloudShowPlaylistIds(null);

    let firstSnapshot = true;
    const unsubscribe = subscribeUserShowPlaylist(
      uid,
      (cloudIds) => {
        if (firstSnapshot) {
          firstSnapshot = false;
          const localNow = loadUserShowPlaylistIds(uid);
          const merged = Array.from(new Set([...cloudIds, ...localNow]));
          setCloudShowPlaylistIds(merged);
          setLocalShowPlaylistIds(merged);
          saveUserShowPlaylistIds(uid, merged);
          if (localNow.some((id) => !cloudIds.includes(id))) {
            void syncLocalShowPlaylistToCloud(uid, localNow, cloudIds);
          }
          return;
        }
        setCloudShowPlaylistIds(cloudIds);
        setLocalShowPlaylistIds(cloudIds);
        saveUserShowPlaylistIds(uid, cloudIds);
      },
      () => {
        setCloudShowPlaylistIds(null);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  const syncedLocalAttemptedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAdmin || !uid || cloudMode === 'local' || loadingCloud) return;
    if (syncedLocalAttemptedRef.current === uid) return;
    const unsyncedCandidates = localSongs.filter((s) => !isBundledPreloadedSongId(s.id));
    if (unsyncedCandidates.length === 0) {
      syncedLocalAttemptedRef.current = uid;
      return;
    }
    syncedLocalAttemptedRef.current = uid;
    void syncUnsyncedLocalSongsToCloud(uid, localSongs, cloudSongs).then((syncedIds) => {
      if (syncedIds.length === 0) return;
      const syncedSet = new Set(syncedIds);
      setLocalSongs((prev) => {
        const remaining = prev.filter((s) => !syncedSet.has(s.id));
        saveLocalSongs(remaining);
        return remaining;
      });
    });
  }, [isAdmin, uid, cloudMode, loadingCloud, localSongs, cloudSongs]);

  const syncedRhythmsAttemptedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAdmin || !uid || cloudMode === 'local' || loadingCloud) return;
    if (syncedRhythmsAttemptedRef.current === uid) return;

    const unsyncedRhythms = SPECIAL_RHYTHMS.filter(
      (item) => localRhythmLists[item.id].length > 0 && !cloudRhythmDocIds[item.id]
    );
    if (unsyncedRhythms.length === 0) {
      syncedRhythmsAttemptedRef.current = uid;
      return;
    }

    syncedRhythmsAttemptedRef.current = uid;
    void (async () => {
      for (const item of unsyncedRhythms) {
        try {
          const docId = await saveCloudRhythmList(
            uid,
            item.id,
            localRhythmLists[item.id],
            undefined,
            cloudMode === 'shared'
          );
          setCloudRhythmDocIds((prev) => ({ ...prev, [item.id]: docId }));
        } catch {
          break;
        }
      }
    })();
  }, [isAdmin, uid, cloudMode, loadingCloud, localRhythmLists, cloudRhythmDocIds]);

  const useCloudStorage = Boolean(uid && cloudMode !== 'local');
  const cloudSongIds = useMemo(() => new Set(cloudSongs.map((s) => s.id)), [cloudSongs]);
  const effectiveUserFavIds = useMemo(
    () => (cloudUserFavIds !== null ? cloudUserFavIds : localUserFavIds),
    [cloudUserFavIds, localUserFavIds]
  );
  const effectiveUserFavSet = useMemo(() => new Set(effectiveUserFavIds), [effectiveUserFavIds]);
  const effectiveShowPlaylistIds = useMemo(
    () => (cloudShowPlaylistIds !== null ? cloudShowPlaylistIds : localShowPlaylistIds),
    [cloudShowPlaylistIds, localShowPlaylistIds]
  );
  const effectiveShowPlaylistSet = useMemo(
    () => new Set(effectiveShowPlaylistIds),
    [effectiveShowPlaylistIds]
  );

  const songs = useMemo(() => {
    let base: Song[];
    if (!useCloudStorage) {
      base = localSongs;
    } else if (!isAdmin) {
      // Signed-in regular users see strictly the live cloud songs added by the admin
      base = cloudSongs;
    } else {
      // Admin sees live cloud songs plus any unsynced admin-added local songs
      const merged = [...cloudSongs];
      for (const localSong of localSongs) {
        if (!cloudSongIds.has(localSong.id) && !isBundledPreloadedSongId(localSong.id)) {
          merged.push(localSong);
        }
      }
      merged.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      base = merged;
    }

    if (!isAdmin) {
      // Strictly private per-user favourites: a user ONLY sees their own favourited songs
      return base.map((song) => ({
        ...song,
        isFavourite: effectiveUserFavSet.has(song.id),
      }));
    }

    if (effectiveUserFavIds.length === 0 && cloudUserFavIds === null) {
      return base;
    }
    return base.map((song) => ({
      ...song,
      isFavourite: effectiveUserFavSet.has(song.id) || (cloudUserFavIds === null && song.isFavourite),
    }));
  }, [
    useCloudStorage,
    cloudSongs,
    localSongs,
    cloudSongIds,
    isAdmin,
    effectiveUserFavSet,
    effectiveUserFavIds.length,
    cloudUserFavIds,
  ]);

  const rhythmLists = useMemo<RhythmSongLists>(() => {
    if (!useCloudStorage) {
      return localRhythmLists;
    }
    if (!isAdmin) {
      return cloudRhythmLists;
    }
    const merged = createEmptyRhythmLists();
    for (const item of SPECIAL_RHYTHMS) {
      const hasCloudDoc = Boolean(cloudRhythmDocIds[item.id]);
      merged[item.id] = hasCloudDoc ? cloudRhythmLists[item.id] : localRhythmLists[item.id];
    }
    return merged;
  }, [useCloudStorage, isAdmin, cloudRhythmLists, cloudRhythmDocIds, localRhythmLists]);

  const handleSaveRhythmList = useCallback(
    async (rhythmId: SpecialRhythmId, nextSongs: string[]): Promise<boolean> => {
      if (!isAdmin) return false;
      const updatedLocal: RhythmSongLists = {
        ...localRhythmLists,
        [rhythmId]: nextSongs,
      };
      setLocalRhythmLists(updatedLocal);
      saveLocalRhythmLists(updatedLocal);

      if (useCloudStorage && uid) {
        try {
          const docId = await saveCloudRhythmList(
            uid,
            rhythmId,
            nextSongs,
            cloudRhythmDocIds[rhythmId],
            cloudMode === 'shared'
          );
          setCloudRhythmDocIds((prev) => ({ ...prev, [rhythmId]: docId }));
          showToast(
            lang === 'hi'
              ? `लिस्ट सेव हो गई (${nextSongs.length} गाने)।`
              : `Saved song list (${nextSongs.length} songs).`
          );
          return true;
        } catch {
          showToast(
            lang === 'hi'
              ? `लिस्ट इस डिवाइस में सेव हो गई (${nextSongs.length} गाने)।`
              : `Saved song list on this device (${nextSongs.length} songs).`
          );
          return true;
        }
      }

      showToast(
        lang === 'hi'
          ? `लिस्ट सेव हो गई (${nextSongs.length} गाने)।`
          : `Saved song list (${nextSongs.length} songs).`
      );
      return true;
    },
    [isAdmin, localRhythmLists, useCloudStorage, uid, cloudRhythmDocIds, cloudMode, showToast, lang]
  );

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (isAdminAccount(result.user.email, result.user.emailVerified)) {
        showToast(t.adminWelcomeToast);
      } else {
        const firstName =
          (result.user.displayName || '').trim().split(/\s+/)[0] ||
          (result.user.email || '').split('@')[0] ||
          'User';
        showToast(t.userWelcomeToast(firstName));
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
      setReaderSongId(null);
      setAdminPanelOpen(false);
      setEditorOpen(false);
      setEditingSong(null);
      setSongPendingDelete(null);
      showToast(t.toastSignedOut);
    } catch {
      showToast(t.toastSignOutError, 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const showPlaylistSongs = useMemo(
    () => songs.filter((song) => effectiveShowPlaylistSet.has(song.id)),
    [songs, effectiveShowPlaylistSet]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of SONG_CATEGORIES) {
      map[cat] = 0;
    }
    for (const song of songs) {
      map[song.category] = (map[song.category] || 0) + 1;
    }
    // My show playlist reflects this signed-in user's own ticked songs
    map['My show playlist'] = showPlaylistSongs.length;
    return map;
  }, [songs, showPlaylistSongs.length]);

  const favouriteSongs = useMemo(() => songs.filter((s) => s.isFavourite), [songs]);
  const favouriteCount = favouriteSongs.length;

  const favCategoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of SONG_CATEGORIES) {
      map[cat] = 0;
    }
    for (const song of favouriteSongs) {
      map[song.category] = (map[song.category] || 0) + 1;
    }
    return map;
  }, [favouriteSongs]);

  const populatedFavCategories = useMemo(
    () => SONG_CATEGORIES.filter((cat) => (favCategoryCounts[cat] || 0) > 0),
    [favCategoryCounts]
  );

  const readerSong = useMemo(() => {
    if (!readerSongId) return null;
    return songs.find((s) => s.id === readerSongId) ?? null;
  }, [songs, readerSongId]);

  const shouldShowSongs = selectedCategory !== '';

  const categorySongs = useMemo(() => {
    if (!shouldShowSongs) return [];
    if (selectedCategory === 'FAVOURITES') {
      if (favCategoryFilter === 'ALL') return favouriteSongs;
      return favouriteSongs.filter((song) => song.category === favCategoryFilter);
    }
    if (selectedCategory === 'My show playlist') {
      return showPlaylistSongs;
    }
    return songs.filter((song) => {
      if (selectedCategory !== 'ALL') {
        return song.category === selectedCategory;
      }
      return true;
    });
  }, [
    shouldShowSongs,
    songs,
    selectedCategory,
    favouriteSongs,
    favCategoryFilter,
    showPlaylistSongs,
  ]);

  const ragaCounts = useMemo(() => {
    const counts: Record<RagaGenre, number> = {
      Major: 0,
      Minor: 0,
      Sarang: 0,
    };
    for (const song of categorySongs) {
      counts[song.ragaGenre] = (counts[song.ragaGenre] || 0) + 1;
    }
    return counts;
  }, [categorySongs]);

  // Strict raga separation: Major, Minor, and Sarang songs are never mixed
  const ragaSongs = useMemo(() => {
    return categorySongs.filter((song) => song.ragaGenre === selectedRaga);
  }, [categorySongs, selectedRaga]);

  const speedCounts = useMemo(() => {
    const counts: Record<SongSpeed, number> = {
      Fast: 0,
      Slow: 0,
      Medium: 0,
    };
    for (const song of ragaSongs) {
      const sp: SongSpeed = song.speed || 'Medium';
      counts[sp] = (counts[sp] || 0) + 1;
    }
    return counts;
  }, [ragaSongs]);

  // Strict speed separation inside each raga: Fast, Slow, and Medium are never mixed
  const visibleSongs = useMemo(() => {
    return ragaSongs.filter((song) => (song.speed || 'Medium') === selectedSpeed);
  }, [ragaSongs, selectedSpeed]);

  // Populated Raga + Speed buckets in the currently selected category (used for auto-jump on cloud load & quick-jump buttons)
  const populatedBucketsInCategory = useMemo(() => {
    const buckets: { raga: RagaGenre; speed: SongSpeed; count: number }[] = [];
    for (const rg of RAGA_GENRES) {
      for (const sp of SONG_SPEEDS) {
        const count = categorySongs.filter(
          (s) => s.ragaGenre === rg && (s.speed || 'Medium') === sp
        ).length;
        if (count > 0) {
          buckets.push({ raga: rg, speed: sp, count });
        }
      }
    }
    return buckets;
  }, [categorySongs]);

  // When cloud songs finish loading (or change), automatically open the first populated Raga + Speed tab if the current one is empty
  const prevCloudSigRef = useRef<string>('');
  useEffect(() => {
    const cloudSig = `${cloudSongs.length}:${cloudSongs.map((s) => s.id).join(',')}`;
    if (cloudSig === prevCloudSigRef.current) return;
    prevCloudSigRef.current = cloudSig;

    if (!shouldShowSongs || categorySongs.length === 0 || visibleSongs.length > 0) return;
    const first = populatedBucketsInCategory[0];
    if (first) {
      setSelectedRaga(first.raga);
      setSelectedSpeed(first.speed);
    }
  }, [
    cloudSongs,
    shouldShowSongs,
    categorySongs.length,
    visibleSongs.length,
    populatedBucketsInCategory,
    setSelectedRaga,
    setSelectedSpeed,
  ]);

  const handleSelectRagaWithAutoSpeed = useCallback(
    (nextRaga: RagaGenre) => {
      setSelectedRaga(nextRaga);
      const matchingInRaga = categorySongs.filter((s) => s.ragaGenre === nextRaga);
      const hasCurrentSpeed = matchingInRaga.some(
        (s) => (s.speed || 'Medium') === selectedSpeed
      );
      if (!hasCurrentSpeed) {
        const firstPopulatedSpeed = SONG_SPEEDS.find((sp) =>
          matchingInRaga.some((s) => (s.speed || 'Medium') === sp)
        );
        if (firstPopulatedSpeed) {
          setSelectedSpeed(firstPopulatedSpeed);
        }
      }
    },
    [categorySongs, selectedSpeed, setSelectedRaga, setSelectedSpeed]
  );

  const autoSelectPopulatedRagaAndSpeed = useCallback(
    (matchingSongs: Song[]) => {
      let targetRaga = selectedRaga;
      const hasCurrentRaga = matchingSongs.some((s) => s.ragaGenre === selectedRaga);
      if (!hasCurrentRaga) {
        const firstPopulated = RAGA_GENRES.find((rg) =>
          matchingSongs.some((s) => s.ragaGenre === rg)
        );
        if (firstPopulated) {
          targetRaga = firstPopulated;
          setSelectedRaga(firstPopulated);
        }
      }

      const matchingInRaga = matchingSongs.filter((s) => s.ragaGenre === targetRaga);
      const hasCurrentSpeed = matchingInRaga.some(
        (s) => (s.speed || 'Medium') === selectedSpeed
      );
      if (!hasCurrentSpeed) {
        const firstPopulatedSpeed = SONG_SPEEDS.find((sp) =>
          matchingInRaga.some((s) => (s.speed || 'Medium') === sp)
        );
        if (firstPopulatedSpeed) {
          setSelectedSpeed(firstPopulatedSpeed);
        }
      }
    },
    [selectedRaga, selectedSpeed, setSelectedRaga, setSelectedSpeed]
  );

  const handleSelectFavCategoryWithAutoRaga = useCallback(
    (nextFavCat: 'ALL' | SongCategory) => {
      setFavCategoryFilter(nextFavCat);
      const matching =
        nextFavCat === 'ALL'
          ? favouriteSongs
          : favouriteSongs.filter((song) => song.category === nextFavCat);
      autoSelectPopulatedRagaAndSpeed(matching);
    },
    [favouriteSongs, autoSelectPopulatedRagaAndSpeed]
  );

  const handleToggleShowPlaylistSong = useCallback(
    (song: Song) => {
      if (!uid) return;
      const isIncluded = effectiveShowPlaylistSet.has(song.id);
      const nextIncluded = !isIncluded;
      const nextIds = nextIncluded
        ? Array.from(new Set([...effectiveShowPlaylistIds, song.id]))
        : effectiveShowPlaylistIds.filter((id) => id !== song.id);

      setLocalShowPlaylistIds(nextIds);
      saveUserShowPlaylistIds(uid, nextIds);
      if (cloudShowPlaylistIds !== null) {
        setCloudShowPlaylistIds(nextIds);
      }
      void setCloudUserShowPlaylistSong(uid, song.id, nextIncluded);

      if (nextIncluded) {
        setSelectedRaga(song.ragaGenre);
        setSelectedSpeed(song.speed || 'Medium');
      }
    },
    [
      uid,
      effectiveShowPlaylistSet,
      effectiveShowPlaylistIds,
      cloudShowPlaylistIds,
      setSelectedRaga,
      setSelectedSpeed,
    ]
  );

  const handleSelectCategoryWithAutoRaga = useCallback(
    (nextCategory: CategorySelection) => {
      setSelectedCategory(nextCategory);
      if (!nextCategory) return;

      if (nextCategory === 'FAVOURITES') {
        setFavCategoryFilter('ALL');
        autoSelectPopulatedRagaAndSpeed(favouriteSongs);
        return;
      }

      if (nextCategory === 'My show playlist') {
        setShowPlaylistPickerOpen(showPlaylistSongs.length === 0);
        autoSelectPopulatedRagaAndSpeed(showPlaylistSongs);
        return;
      }

      const matchingInNext = songs.filter((song) => {
        if (nextCategory !== 'ALL') return song.category === nextCategory;
        return true;
      });

      autoSelectPopulatedRagaAndSpeed(matchingInNext);
    },
    [
      songs,
      favouriteSongs,
      showPlaylistSongs,
      setSelectedCategory,
      autoSelectPopulatedRagaAndSpeed,
    ]
  );

  const handleFullPageRefresh = () => {
    try {
      window.localStorage.removeItem(SELECTED_CATEGORY_STORAGE_KEY);
      window.localStorage.removeItem(SELECTED_RAGA_STORAGE_KEY);
      window.localStorage.removeItem(SELECTED_SPEED_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSelectedCategoryState('');
    setSelectedRagaState('Major');
    setSelectedSpeedState('Fast');
    setGoogleSearchText('');
    setReaderSongId(null);
    setEditorOpen(false);
    setEditingSong(null);
    setSongPendingDelete(null);
    window.scrollTo(0, 0);
    window.location.reload();
  };

  const handleOpenAddModal = () => {
    if (!isAdmin) return;
    setEditingSong(null);
    setReaderSongId(null);
    setEditorOpen(true);
  };

  const handleOpenEditModal = (song: Song) => {
    if (!isAdmin) return;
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
    if (!isAdmin) return false;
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

      // Immediately open the song's exact category, raga (Major/Minor/Sarang), AND speed (Fast/Slow/Medium) list
      setSelectedCategory(clean.category);
      setSelectedRaga(clean.ragaGenre);
      setSelectedSpeed(clean.speed);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavourite = async (song: Song) => {
    const nextValue = !song.isFavourite;

    // Persist private per-user favourites immediately in per-UID localStorage + cloud /users/{uid}/favourites
    if (uid) {
      const nextIds = nextValue
        ? Array.from(new Set([...effectiveUserFavIds, song.id]))
        : effectiveUserFavIds.filter((id) => id !== song.id);
      setLocalUserFavIds(nextIds);
      saveUserFavouriteIds(uid, nextIds);
      if (cloudUserFavIds !== null) {
        setCloudUserFavIds(nextIds);
      }
      void setCloudUserFavourite(uid, song.id, nextValue);
    }

    // For admin, also keep the song document's own flag in sync
    if (isAdmin) {
      const isCloudSong = useCloudStorage && uid && cloudSongIds.has(song.id);
      if (isCloudSong) {
        void toggleCloudFavourite(song.id, nextValue).catch(() => {
          // Ignore if cloud song update fails
        });
      }
      if (localSongs.some((s) => s.id === song.id)) {
        const updated = localSongs.map((s) =>
          s.id === song.id ? { ...s, isFavourite: nextValue, updatedAtMs: Date.now() } : s
        );
        setLocalSongs(updated);
        saveLocalSongs(updated);
      }
    }

    showToast(
      nextValue
        ? lang === 'hi'
          ? 'पसंदीदा गानों में सेव हो गया! अब यह आपके अकाउंट में हमेशा रहेगा।'
          : 'Added to your Favourite Songs! Saved permanently to your account.'
        : t.toastFavRemoved
    );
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
      let cloudDeleteDenied = false;
      if (useCloudStorage && uid && cloudSongIds.has(target.id)) {
        try {
          await deleteCloudSong(target.id);
        } catch (cloudErr) {
          if (isPermissionDeniedError(cloudErr)) {
            cloudDeleteDenied = true;
          } else {
            throw cloudErr;
          }
        }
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
      if (cloudDeleteDenied) {
        showToast(
          lang === 'hi'
            ? 'क्लाउड से डिलीट करने की अनुमति नहीं है (Firebase Rules अपडेट करें)।'
            : 'Cloud delete blocked by Firebase Firestore Rules.',
          'error'
        );
      } else {
        showToast(t.toastSongDeleted(target.title));
      }
    } catch {
      showToast(
        lang === 'hi'
          ? 'गाना अभी डिलीट नहीं हो सका। कृपया दोबारा कोशिश करें।'
          : 'Could not delete song right now. Please try again.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleAdminQuickSaveSong = async (song: Song, draft: SongDraft): Promise<boolean> => {
    if (!isAdmin) return false;
    const clean = sanitizeSongDraft(draft);
    const now = Date.now();
    const isCloudSong = useCloudStorage && uid && cloudSongIds.has(song.id);

    if (isCloudSong) {
      try {
        await updateCloudSong(song.id, clean);
        showToast(t.toastSongUpdated);
        return true;
      } catch {
        // Fall through to local update if cloud rule rejects
      }
    }

    const existsInLocal = localSongs.some((s) => s.id === song.id);
    const updated = existsInLocal
      ? localSongs.map((s) => (s.id === song.id ? { ...s, ...clean, updatedAtMs: now } : s))
      : [{ ...song, ...clean, updatedAtMs: now }, ...localSongs];
    updated.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    setLocalSongs(updated);
    saveLocalSongs(updated);
    showToast(t.toastSongUpdated);
    return true;
  };

  const handleAdminBulkDeleteSongs = async (songIds: string[]): Promise<void> => {
    if (!isAdmin || songIds.length === 0) return;
    const idSet = new Set(songIds);
    const cloudTargets = songIds.filter((id) => cloudSongIds.has(id));

    if (useCloudStorage && uid && cloudTargets.length > 0) {
      try {
        await deleteManyCloudSongs(cloudTargets);
      } catch {
        // Continue clearing local entries even if cloud delete fails
      }
    }

    const remainingLocal = localSongs.filter((s) => !idSet.has(s.id));
    setLocalSongs(remainingLocal);
    saveLocalSongs(remainingLocal);

    if (readerSongId && idSet.has(readerSongId)) setReaderSongId(null);
    if (editingSong && idSet.has(editingSong.id)) {
      setEditingSong(null);
      setEditorOpen(false);
    }

    showToast(
      lang === 'hi'
        ? `${songIds.length} गाने एक साथ डिलीट हो गए।`
        : `Deleted ${songIds.length} songs.`
    );
  };

  const handleAdminDeleteAllSongs = async (): Promise<void> => {
    if (!isAdmin) return;
    const totalCount = songs.length;

    if (useCloudStorage && uid && cloudSongs.length > 0) {
      try {
        await deleteManyCloudSongs(cloudSongs.map((s) => s.id));
      } catch {
        // Continue clearing local songs
      }
    }

    setLocalSongs([]);
    saveLocalSongs([]);
    setReaderSongId(null);
    setEditingSong(null);
    setEditorOpen(false);
    setSongPendingDelete(null);

    showToast(
      lang === 'hi'
        ? `सभी ${totalCount} गाने एक साथ डिलीट कर दिए गए।`
        : `Deleted all ${totalCount} songs.`
    );
  };

  const handleAdminBulkUpdateSongs = async (
    songIds: string[],
    patch: BulkSongPatch
  ): Promise<void> => {
    if (!isAdmin || songIds.length === 0) return;
    const idSet = new Set(songIds);
    const now = Date.now();
    const cloudTargets = songIds.filter((id) => cloudSongIds.has(id));

    if (useCloudStorage && uid && cloudTargets.length > 0) {
      try {
        await bulkUpdateCloudSongs(cloudTargets, patch);
      } catch {
        // Continue applying patch locally
      }
    }

    const updatedLocal = localSongs.map((s) =>
      idSet.has(s.id) ? { ...s, ...patch, updatedAtMs: now } : s
    );
    setLocalSongs(updatedLocal);
    saveLocalSongs(updatedLocal);

    showToast(
      lang === 'hi'
        ? `${songIds.length} गाने एक साथ अपडेट हो गए।`
        : `Updated ${songIds.length} songs.`
    );
  };

  const handleAdminImportBackupSongs = async (rawJson: string): Promise<void> => {
    if (!isAdmin) return;
    try {
      const parsed: unknown = JSON.parse(rawJson);
      const rawList = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { songs?: unknown }).songs)
          ? ((parsed as { songs: unknown[] }).songs)
          : null;

      if (!rawList) {
        showToast(t.toastRestoreError, 'error');
        return;
      }

      const now = Date.now();
      const imported: Song[] = [];
      for (const item of rawList.slice(0, 500)) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        const title = typeof rec.title === 'string' ? rec.title.trim() : '';
        if (!title) continue;
        const clean = sanitizeSongDraft({
          title,
          singer: typeof rec.singer === 'string' ? rec.singer : '',
          category: typeof rec.category === 'string' ? (rec.category as SongCategory) : 'My show playlist',
          ragaGenre: typeof rec.ragaGenre === 'string' ? (rec.ragaGenre as Song['ragaGenre']) : 'Major',
          speed: typeof rec.speed === 'string' ? (rec.speed as Song['speed']) : 'Medium',
          hindiLyrics: typeof rec.hindiLyrics === 'string' ? rec.hindiLyrics : '',
          englishLyrics: typeof rec.englishLyrics === 'string' ? rec.englishLyrics : '',
          musicalNotes: typeof rec.musicalNotes === 'string' ? rec.musicalNotes : '',
          isFavourite: Boolean(rec.isFavourite),
        });
        imported.push({
          id: `imp-${now}-${imported.length}-${Math.random().toString(36).slice(2, 6)}`,
          ownerId: uid ?? 'local',
          ...clean,
          createdAtMs: now - imported.length,
          updatedAtMs: now - imported.length,
        });
      }

      if (imported.length === 0) {
        showToast(t.toastRestoreError, 'error');
        return;
      }

      const merged = [...imported, ...localSongs];
      setLocalSongs(merged);
      saveLocalSongs(merged);
      showToast(t.toastRestoreDone(imported.length));
    } catch {
      showToast(t.toastRestoreError, 'error');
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
      {!user ? (
        <AuthGateScreen
          lang={lang}
          t={t}
          authReady={authReady}
          authBusy={authBusy}
          onChangeLanguage={handleChangeLanguage}
          onGoogleSignIn={() => void handleGoogleSignIn()}
        />
      ) : (
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-7 pb-14">
        {/* Top Utility Bar: User Profile + Owner-Only Admin Panel (left) & Language Switcher (right) */}
        <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              {/* Signed-In User Profile */}
              <div className="inline-flex items-center gap-2 min-h-[40px] pr-2.5 pl-1.5 py-1 rounded-full bg-[#1C1034]/85 border border-[#3E2A66] max-w-[165px] sm:max-w-[220px]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#FBBF4A] text-[#170C2B] text-xs font-bold flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="text-xs font-semibold text-white truncate">
                  {(user.displayName || '').trim().split(/\s+/)[0] ||
                    (user.email || '').split('@')[0]}
                </span>
              </div>

              {/* Exclusive Owner-Only Admin Panel Button (Visible ONLY to kpanwar229@gmail.com) */}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setAdminPanelOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-[#FBBF4A] hover:bg-[#F3B034] text-xs font-bold text-[#170C2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  {t.adminPanelBtn}
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
                aria-label={t.signOut}
                title={t.signOut}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-full bg-[#1C1034]/80 border border-[#3E2A66] text-xs font-semibold text-[#B8AACF] hover:text-white hover:border-[#FF3B7F] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 shrink-0" role="group" aria-label="Language">
            <button
              type="button"
              onClick={() => handleChangeLanguage('hi')}
              aria-pressed={lang === 'hi'}
              className={`min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-full text-sm font-semibold font-devanagari transition-colors whitespace-nowrap cursor-pointer ${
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
              className={`min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
        <header className="mb-5">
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

        {/* Primary Action Row */}
        <section aria-label="Primary actions" className="mb-7 flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] active:scale-[0.98] text-white text-base font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.newSongBtn}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              handleSelectCategoryWithAutoRaga('FAVOURITES');
              document.getElementById('songs-list-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border text-sm sm:text-base font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              selectedCategory === 'FAVOURITES'
                ? 'border-[#FF3B7F] bg-[#FF3B7F] text-white'
                : 'border-[#FF3B7F]/60 bg-[#1C1034]/80 hover:border-[#FF3B7F] hover:bg-[#271342] text-[#FF85B0]'
            }`}
          >
            <Heart
              className={`w-4 h-4 shrink-0 ${
                selectedCategory === 'FAVOURITES' ? 'fill-white' : 'fill-[#FF3B7F]'
              }`}
            />
            {t.optionFavourites} ({favouriteCount})
          </button>
          <a
            href="#paid-pdf-store"
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#FBBF4A]/55 bg-[#1C1034]/80 hover:border-[#FBBF4A] hover:bg-[#241543] text-[#FBBF4A] text-sm sm:text-base font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4 shrink-0" />
            {lang === 'hi' ? 'पीडीएफ सॉन्गबुक्स · ₹49' : 'PDF Songbooks · ₹49'}
          </a>
        </section>

        {/* H2 Songs category Selector */}
        <section aria-label="Filter songs by category" className="space-y-3.5 mb-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#FBBF4A]">
              <label htmlFor="songs-category-select">{t.songsCategoryLabel}</label>
            </h2>
            {shouldShowSongs && (
              <span className="text-xs font-medium text-[#B8AACF] tabular-nums">
                {t.songCountLabel(categorySongs.length)}
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="songs-category-select"
              value={selectedCategory}
              onChange={(e) =>
                handleSelectCategoryWithAutoRaga(e.target.value as CategorySelection)
              }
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
        <section id="songs-list-section" aria-label="Songs list">
          {!shouldShowSongs ? (
            <div className="pt-2 space-y-6">
              <div className="space-y-3">
                <p className="text-base sm:text-lg text-[#9B8DB8]">{t.selectCategoryHint}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryWithAutoRaga('ALL')}
                    className="min-h-[40px] text-[#FBBF4A] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    {t.showAllQuickLink} ({songs.length})
                  </button>
                  <span aria-hidden="true" className="text-[#59477D]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryWithAutoRaga('FAVOURITES')}
                    className="min-h-[40px] text-[#FF6DA0] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    {t.showFavouritesQuickLink} ({favouriteCount})
                  </button>
                </div>
              </div>
            </div>
          ) : selectedCategory === 'FAVOURITES' && favouriteCount === 0 ? (
            <div className="bg-[#160D2B]/90 border border-[#FF3B7F]/40 rounded-2xl p-7 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#FF3B7F]/15 border border-[#FF3B7F]/40 text-[#FF3B7F] mx-auto flex items-center justify-center">
                <Heart className="w-6 h-6" />
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white font-devanagari">
                {lang === 'hi'
                  ? 'आपके पसंदीदा गानों की सूची अभी खाली है'
                  : 'Your Favourite Songs section is empty'}
              </h2>
              <p className="text-sm text-[#C8BBE2] max-w-md mx-auto leading-relaxed font-devanagari">
                {lang === 'hi'
                  ? 'किसी भी गाने पर "पसंदीदा" दबाएँ — वह गाना अपने आप कैटेगरी, राग (मेजर, माइनर, सारंग) और स्पीड (तेज़, धीमा, मध्यम) के अनुसार यहाँ सेव हो जाएगा और केवल आपको ही हमेशा दिखाई देगा।'
                  : 'Tap "Favourite" on any song — it will be arranged here automatically by Songs Category, Major/Minor/Sarang, and Fast/Slow/Medium, saved permanently just for you.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleSelectCategoryWithAutoRaga('ALL')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.showAllQuickLink} ({songs.length})
                </button>
              </div>
            </div>
          ) : selectedCategory === 'My show playlist' && showPlaylistSongs.length === 0 ? (
            <ShowPlaylistPicker
              lang={lang}
              t={t}
              allSongs={songs}
              selectedSongIds={effectiveShowPlaylistSet}
              open={true}
              onToggleOpen={() => setShowPlaylistPickerOpen((prev) => !prev)}
              onToggleSong={handleToggleShowPlaylistSong}
              onDone={() => {
                setShowPlaylistPickerOpen(false);
                autoSelectPopulatedRagaAndSpeed(showPlaylistSongs);
              }}
            />
          ) : (
            <div className="space-y-4">
              {/* Interactive Song Picker when My show playlist is selected */}
              {selectedCategory === 'My show playlist' && (
                <ShowPlaylistPicker
                  lang={lang}
                  t={t}
                  allSongs={songs}
                  selectedSongIds={effectiveShowPlaylistSet}
                  open={showPlaylistPickerOpen}
                  onToggleOpen={() => setShowPlaylistPickerOpen((prev) => !prev)}
                  onToggleSong={handleToggleShowPlaylistSong}
                  onDone={() => {
                    setShowPlaylistPickerOpen(false);
                    autoSelectPopulatedRagaAndSpeed(showPlaylistSongs);
                  }}
                />
              )}

              {/* Dedicated Personal Favourite Songs Header + Songs Category Filter */}
              {selectedCategory === 'FAVOURITES' && (
                <div className="bg-[#160D2B]/90 border border-[#FF3B7F]/40 rounded-2xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Heart className="w-5 h-5 text-[#FF3B7F] fill-[#FF3B7F] shrink-0" />
                      <div>
                        <h3 className="font-display text-base sm:text-lg font-bold text-white font-devanagari">
                          {lang === 'hi'
                            ? `मेरे पसंदीदा गाने (${favouriteCount})`
                            : `My Favourite Songs (${favouriteCount})`}
                        </h3>
                        <p className="text-xs text-[#C8BBE2] font-devanagari">
                          {lang === 'hi'
                            ? 'आपके अकाउंट में हमेशा के लिए सेव · केवल आपको दिखाई देते हैं'
                            : 'Saved permanently to your account · Only visible to you'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Step 1: Songs Category Filter inside Favourite Songs */}
                  <div className="space-y-2">
                    <label
                      htmlFor="fav-songs-category-select"
                      className="block text-xs font-bold text-[#FBBF4A] font-devanagari"
                    >
                      {lang === 'hi'
                        ? 'गाने की कैटेगरी के अनुसार देखें:'
                        : 'Arrange by Songs category:'}
                    </label>
                    <div className="relative">
                      <select
                        id="fav-songs-category-select"
                        value={favCategoryFilter}
                        onChange={(e) =>
                          handleSelectFavCategoryWithAutoRaga(
                            e.target.value as 'ALL' | SongCategory
                          )
                        }
                        className="w-full appearance-none min-h-[48px] pl-4 pr-11 py-2.5 rounded-xl border border-[#3B2B61] bg-[#110824] text-sm sm:text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer font-devanagari"
                      >
                        <option value="ALL" className="bg-[#160D2B] text-white">
                          {lang === 'hi'
                            ? `सभी पसंदीदा कैटेगरी (${favouriteCount})`
                            : `All Favourite Categories (${favouriteCount})`}
                        </option>
                        {SONG_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                            {t.categories[cat]} ({favCategoryCounts[cat] || 0})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>

                    {populatedFavCategories.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleSelectFavCategoryWithAutoRaga('ALL')}
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums font-devanagari ${
                            favCategoryFilter === 'ALL'
                              ? 'bg-[#FF3B7F] text-white'
                              : 'bg-[#120A24] border border-[#322154] text-[#C8BBE2] hover:text-white'
                          }`}
                        >
                          {lang === 'hi' ? 'सभी' : 'All'} ({favouriteCount})
                        </button>
                        {populatedFavCategories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleSelectFavCategoryWithAutoRaga(cat)}
                            className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums font-devanagari ${
                              favCategoryFilter === cat
                                ? 'bg-[#FF3B7F] text-white'
                                : 'bg-[#120A24] border border-[#322154] text-[#C8BBE2] hover:text-white'
                            }`}
                          >
                            {t.categories[cat]} ({favCategoryCounts[cat]})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Strict Raga / Genre Tabs: Major, Minor, and Sarang Lists Always Separate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#FBBF4A]">
                    {t.fieldRagaGenre}
                  </h3>
                  <span className="text-xs font-medium text-[#B8AACF] tabular-nums">
                    {t.ragaGenres[selectedRaga]} · {t.songCountLabel(ragaSongs.length)}
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label={t.fieldRagaGenre}
                  className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#120A24] border border-[#322154]"
                >
                  {RAGA_GENRES.map((rg) => {
                    const active = selectedRaga === rg;
                    return (
                      <button
                        key={rg}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectRagaWithAutoSpeed(rg)}
                        className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                          active
                            ? 'bg-[#FBBF4A] text-[#170C2B]'
                            : 'text-[#C8BBE2] hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {t.ragaGenres[rg]} ({ragaCounts[rg]})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Strict Speed Tabs inside Selected Raga: Fast, Slow, and Medium Lists Always Separate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#FF85B0]">
                    {t.fieldSpeed}
                  </h3>
                  <span className="text-xs font-medium text-[#B8AACF] tabular-nums">
                    {t.ragaGenres[selectedRaga]} · {t.speeds[selectedSpeed]} ·{' '}
                    {t.songCountLabel(visibleSongs.length)}
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label={t.fieldSpeed}
                  className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#120A24] border border-[#322154]"
                >
                  {SONG_SPEEDS.map((sp) => {
                    const active = selectedSpeed === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedSpeed(sp)}
                        className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                          active
                            ? 'bg-[#FF3B7F] text-white'
                            : 'text-[#C8BBE2] hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {t.speeds[sp]} ({speedCounts[sp]})
                      </button>
                    );
                  })}
                </div>
              </div>

              {Boolean(uid) && loadingCloud ? (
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
                  <h2 className="font-display text-lg font-bold text-white">
                    {lang === 'hi'
                      ? `इस कैटेगरी में अभी कोई ${t.ragaGenres[selectedRaga]} · ${t.speeds[selectedSpeed]} गाना नहीं है`
                      : `No ${t.ragaGenres[selectedRaga]} · ${t.speeds[selectedSpeed]} songs in this category yet`}
                  </h2>
                  {populatedBucketsInCategory.length > 0 ? (
                    <div className="mt-3 space-y-2.5">
                      <p className="text-sm text-[#D6CBEB]">
                        {lang === 'hi'
                          ? 'इस कैटेगरी के गाने नीचे दिए गए राग / स्पीड में मौजूद हैं:'
                          : 'Songs in this category are available under:'}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {populatedBucketsInCategory.map((bucket) => (
                          <button
                            key={`${bucket.raga}-${bucket.speed}`}
                            type="button"
                            onClick={() => {
                              setSelectedRaga(bucket.raga);
                              setSelectedSpeed(bucket.speed);
                            }}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {t.ragaGenres[bucket.raga]} · {t.speeds[bucket.speed]} ({bucket.count})
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-[#B4A6D1]">
                      {selectedCategory === 'FAVOURITES'
                        ? lang === 'hi'
                          ? 'इस कैटेगरी में आपका कोई पसंदीदा गाना नहीं है। ऊपर से दूसरी पसंदीदा कैटेगरी चुनें।'
                          : 'No favourite songs in this category yet. Choose another category above.'
                        : isAdmin
                          ? t.emptyCategoryDesc
                          : lang === 'hi'
                            ? 'जल्द ही नए गाने जोड़े जाएंगे।'
                            : 'New songs will be added here soon.'}
                    </p>
                  )}
                  {isAdmin && selectedCategory !== 'FAVOURITES' && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleOpenAddModal}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {t.newSongBtn}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleSongs.map((song) => (
                    <SongCard
                      key={song.id}
                      song={song}
                      t={t}
                      canEdit={isAdmin}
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
            </div>
          )}
        </section>

        {/* Paid ₹49 Category-Wise PDF Songbooks Store (Coming Soon) */}
        <PaidPdfStoreSection lang={lang} />

        {/* Special Rhythm Songs (Dadra, Rupak, Deepchandi, Vilmbit Kahrawa, Teen Tal, Japtal — List Only) */}
        <SpecialRhythmSection
          lang={lang}
          rhythmLists={rhythmLists}
          isAdmin={isAdmin}
          isSignedIn={Boolean(user)}
          authReady={authReady}
          authBusy={authBusy}
          loadingCloud={loadingCloud}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onSaveRhythmList={handleSaveRhythmList}
        />
      </main>
      )}

      {/* Website Footer: About Us, Contact Us, Privacy Policy, Disclaimer */}
      <footer className="w-full border-t border-[#2E1E50]/90 bg-[#0D071B]/85 mt-auto">
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-sm font-medium text-[#C8BBE2]"
          >
            <a
              href="#about-us"
              onClick={(e) => {
                e.preventDefault();
                handleOpenInfoPage('about');
              }}
              className="min-h-[40px] inline-flex items-center hover:text-[#FBBF4A] transition-colors whitespace-nowrap"
            >
              {t.footerAbout}
            </a>
            <a
              href="#contact-us"
              onClick={(e) => {
                e.preventDefault();
                handleOpenInfoPage('contact');
              }}
              className="min-h-[40px] inline-flex items-center hover:text-[#FBBF4A] transition-colors whitespace-nowrap"
            >
              {t.footerContact}
            </a>
            <a
              href="#privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                handleOpenInfoPage('privacy');
              }}
              className="min-h-[40px] inline-flex items-center hover:text-[#FBBF4A] transition-colors whitespace-nowrap"
            >
              {t.footerPrivacy}
            </a>
            <a
              href="#disclaimer"
              onClick={(e) => {
                e.preventDefault();
                handleOpenInfoPage('disclaimer');
              }}
              className="min-h-[40px] inline-flex items-center hover:text-[#FBBF4A] transition-colors whitespace-nowrap"
            >
              {t.footerDisclaimer}
            </a>
          </nav>

          <p className="text-xs text-[#8E7FB0] text-center sm:text-right">
            © {new Date().getFullYear()} {t.brandName}. {t.footerRights}
          </p>
        </div>
      </footer>

      {/* Owner-Only Add / Edit Song Modal */}
      {isAdmin && (
        <SongEditorModal
          open={editorOpen}
          editingSong={editingSong}
          defaultCategory={defaultEditorCategory}
          defaultRaga={selectedRaga}
          defaultSpeed={selectedSpeed}
          saving={saving}
          t={t}
          onSave={handleSaveSong}
          onClose={() => {
            setEditorOpen(false);
            setEditingSong(null);
          }}
        />
      )}

      {/* Lyrics Reader Modal (Only rendered for signed-in users) */}
      {Boolean(user) && (
        <SongDetailModal
          song={readerSong}
          t={t}
          canEdit={isAdmin}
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
      )}

      {/* Owner-Only Delete Confirmation Modal */}
      {isAdmin && (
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
      )}

      {/* Owner-Only Admin Panel Modal (Strictly rendered only for verified owner kpanwar229@gmail.com) */}
      {isAdmin && (
        <AdminPanelModal
          open={adminPanelOpen}
          user={user}
          lang={lang}
          songs={songs}
          onClose={() => setAdminPanelOpen(false)}
          onAddSong={handleOpenAddModal}
          onEditSong={handleOpenEditModal}
          onDeleteSong={handleRequestDelete}
          onQuickSaveSong={handleAdminQuickSaveSong}
          onBulkDeleteSongs={handleAdminBulkDeleteSongs}
          onDeleteAllSongs={handleAdminDeleteAllSongs}
          onBulkUpdateSongs={handleAdminBulkUpdateSongs}
          onImportBackupSongs={handleAdminImportBackupSongs}
          onNotify={showToast}
        />
      )}

      {/* Footer Legal & Info Pages Modal */}
      <InfoPageModal
        page={activeInfoPage}
        lang={lang}
        onClose={handleCloseInfoPage}
        onSwitchPage={handleOpenInfoPage}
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
