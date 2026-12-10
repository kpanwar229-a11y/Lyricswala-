import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ChevronDown,
  FileText,
  LogOut,
  MessageSquarePlus,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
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
  loadUserShowPlaylistIds,
  sanitizeSongDraft,
  saveCloudRhythmList,
  saveLocalRhythmLists,
  saveLocalSongs,
  saveUserShowPlaylistIds,
  setCloudUserShowPlaylistSong,
  subscribeUserShowPlaylist,
  subscribeUserSongs,
  syncLocalShowPlaylistToCloud,
  syncUnsyncedLocalSongsToCloud,
  updateCloudSong,
} from './lib/songStorage';
import {
  deleteSongSuggestion,
  fetchServerSuggestions,
  submitSongSuggestion,
  subscribeFirestoreSuggestions,
  updateSongSuggestionStatus,
} from './lib/suggestionStorage';
import { AppLanguage, loadSavedLanguage, saveLanguage, TRANSLATIONS } from './lib/i18n';
import {
  RAGA_GENRES,
  RagaGenre,
  Song,
  SONG_CATEGORIES,
  SONG_SPEEDS,
  SongCategory,
  SongDraft,
  SongSpeed,
} from './types/song';
import { SongSuggestion, SongSuggestionDraft, SuggestionStatus } from './types/suggestion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SongCard } from './components/SongCard';
import { SongDetailModal } from './components/SongDetailModal';
import { SongEditorModal } from './components/SongEditorModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, ToastState } from './components/Toast';
import { InfoPageId, InfoPageModal } from './components/InfoPageModal';
import { PaidPdfStoreSection } from './components/PaidPdfStoreSection';
import { SpecialRhythmSection } from './components/SpecialRhythmSection';
import { SongSuggestionSection } from './components/SongSuggestionSection';
import { ShareWebsiteSection } from './components/ShareWebsiteSection';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ShowPlaylistPicker } from './components/ShowPlaylistPicker';
import { PublicSongView } from './components/PublicSongView';
import { PublicCategoryView } from './components/PublicCategoryView';
import {
  buildCategoryPageJsonLd,
  buildHomepageJsonLd,
  buildSongPageJsonLd,
  CATEGORY_SEO_META,
  findSongBySlug,
  getCategoryBySlug,
  getCategoryPath,
  getEffectiveSongSeo,
  getSongPath,
  isPublishedPublicSong,
  PUBLIC_SEO_CATEGORIES,
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
  SITE_NAME,
} from './lib/seo';
import { applyClientSeo } from './lib/seoHead';
import {
  createEmptyRhythmLists,
  RhythmSongLists,
  SPECIAL_RHYTHMS,
  SpecialRhythmId,
} from './types/rhythm';

type CategorySelection = '' | 'ALL' | SongCategory;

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
    if (saved === 'ALL') return saved;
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

function normalizePathname(raw: string): string {
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned || '/';
}

function readPreloadedSeoSongs(): Song[] {
  try {
    const el = document.getElementById('__SEO_PRELOAD__');
    if (!el?.textContent) return [];
    const data = JSON.parse(el.textContent) as {
      routeType?: string;
      song?: Song;
      relatedSongs?: Song[];
      songs?: Song[];
    };
    const out: Song[] = [];
    if (data.song && typeof data.song.id === 'string') {
      out.push(data.song);
    }
    if (Array.isArray(data.relatedSongs)) {
      out.push(...data.relatedSongs);
    }
    if (Array.isArray(data.songs)) {
      out.push(...data.songs);
    }
    return out;
  } catch {
    return [];
  }
}

function MySongsLyricsApp() {
  const [lang, setLang] = useState<AppLanguage>(() => loadSavedLanguage());
  const t = TRANSLATIONS[lang];

  const [currentPath, setCurrentPath] = useState<string>(() => {
    try {
      return normalizePathname(window.location.pathname);
    } catch {
      return '/';
    }
  });
  const [publicSeoSongs, setPublicSeoSongs] = useState<Song[]>(() => readPreloadedSeoSongs());
  const [loadingPublicSeo, setLoadingPublicSeo] = useState<boolean>(() => {
    try {
      const p = normalizePathname(window.location.pathname);
      const isPublicRoute = /^\/(songs|category)\/[^/]+$/.test(p);
      return isPublicRoute && readPreloadedSeoSongs().length === 0;
    } catch {
      return false;
    }
  });
  const [fetchedPublicSeoPath, setFetchedPublicSeoPath] = useState<string | null>(null);

  const navigateToPath = useCallback((nextPath: string) => {
    const normalized = normalizePathname(nextPath);
    try {
      if (normalizePathname(window.location.pathname) !== normalized) {
        window.history.pushState(null, '', normalized);
      }
    } catch {
      // Ignore history restrictions
    }
    setCurrentPath(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
  const [localShowPlaylistIds, setLocalShowPlaylistIds] = useState<string[]>([]);
  const [cloudShowPlaylistIds, setCloudShowPlaylistIds] = useState<string[] | null>(null);
  const [showPlaylistPickerOpen, setShowPlaylistPickerOpen] = useState(false);
  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [cloudMode, setCloudMode] = useState<CloudSyncMode>('local');
  const [loadingCloud, setLoadingCloud] = useState(false);

  const [selectedCategory, setSelectedCategoryState] = useState<CategorySelection>(() =>
    loadSavedCategory()
  );
  const [selectedRaga, setSelectedRagaState] = useState<RagaGenre>(() => loadSavedRaga());
  const [selectedSpeed, setSelectedSpeedState] = useState<SongSpeed>(() => loadSavedSpeed());
  const [advanceQuery, setAdvanceQuery] = useState('');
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
  const [prefillSuggestion, setPrefillSuggestion] = useState<SongSuggestion | null>(null);
  const [firestoreSuggestions, setFirestoreSuggestions] = useState<SongSuggestion[]>([]);
  const [serverSuggestions, setServerSuggestions] = useState<SongSuggestion[]>([]);
  const [submittingSuggestion, setSubmittingSuggestion] = useState(false);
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

  // Keep html lang and optional Google Search Console verification synced
  useEffect(() => {
    try {
      document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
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
  const effectiveShowPlaylistIds = useMemo(
    () => (cloudShowPlaylistIds !== null ? cloudShowPlaylistIds : localShowPlaylistIds),
    [cloudShowPlaylistIds, localShowPlaylistIds]
  );
  const effectiveShowPlaylistSet = useMemo(
    () => new Set(effectiveShowPlaylistIds),
    [effectiveShowPlaylistIds]
  );

  const songs = useMemo(() => {
    if (!useCloudStorage) {
      return isAdmin ? localSongs : localSongs.filter((s) => isPublishedPublicSong(s));
    }
    if (!isAdmin) {
      // Signed-in regular users see strictly published public cloud songs (never drafts/private)
      return cloudSongs.filter((s) => isPublishedPublicSong(s));
    }
    // Admin sees live cloud songs (including drafts/private) plus any unsynced admin-added local songs
    const merged = [...cloudSongs];
    for (const localSong of localSongs) {
      if (!cloudSongIds.has(localSong.id) && !isBundledPreloadedSongId(localSong.id)) {
        merged.push(localSong);
      }
    }
    merged.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return merged;
  }, [useCloudStorage, cloudSongs, localSongs, cloudSongIds, isAdmin]);

  // Keep server-side SEO sitemap & SSR cache synchronized whenever Admin's published public songs change
  const lastSeoSyncSigRef = useRef<string>('');
  useEffect(() => {
    if (!isAdmin || !user || songs.length === 0) return;
    const publishedOnly = songs.filter((s) => isPublishedPublicSong(s));
    const sig = publishedOnly
      .map(
        (s) =>
          `${s.id}:${s.updatedAtMs}:${s.seoSlug || ''}:${s.seoTitle || ''}:${s.seoDescription || ''}`
      )
      .join('|');
    if (sig === lastSeoSyncSigRef.current) return;

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const idToken = await user.getIdToken();
          const res = await fetch('/api/seo/sync-songs', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({ songs: publishedOnly }),
          });
          if (res.ok) {
            lastSeoSyncSigRef.current = sig;
          }
        } catch {
          // Non-blocking background SEO sync
        }
      })();
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [isAdmin, user, songs]);

  const songRouteSlug = useMemo(() => {
    const match = currentPath.match(/^\/songs\/([^/]+)$/);
    return match ? match[1] : null;
  }, [currentPath]);

  const categoryRouteValue = useMemo(() => {
    const match = currentPath.match(/^\/category\/([^/]+)$/);
    return match ? getCategoryBySlug(match[1]) : null;
  }, [currentPath]);

  const isPublicSeoRoute = Boolean(songRouteSlug || categoryRouteValue);

  // Load published public songs when visiting a direct SEO song/category URL
  useEffect(() => {
    if (!isPublicSeoRoute) return;
    let cancelled = false;
    setLoadingPublicSeo(true);
    void fetch('/api/public/songs')
      .then((res) => (res.ok ? res.json() : { songs: [] }))
      .then((data: { songs?: Song[] }) => {
        if (!cancelled && Array.isArray(data.songs)) {
          setPublicSeoSongs((prev) => {
            const byId = new Map<string, Song>();
            for (const s of prev) byId.set(s.id, s);
            for (const s of data.songs || []) byId.set(s.id, s);
            return Array.from(byId.values());
          });
        }
      })
      .catch(() => {
        // Keep preloaded or local songs fallback if network offline
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPublicSeo(false);
          setFetchedPublicSeoPath(currentPath);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isPublicSeoRoute, currentPath, songRouteSlug, categoryRouteValue]);

  const combinedPublicSongs = useMemo(() => {
    const byId = new Map<string, Song>();
    for (const s of publicSeoSongs) {
      if (isPublishedPublicSong(s)) byId.set(s.id, s);
    }
    for (const s of songs) {
      if (isPublishedPublicSong(s)) byId.set(s.id, s);
    }
    return Array.from(byId.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [publicSeoSongs, songs]);

  const publicRouteSong = useMemo(() => {
    if (!songRouteSlug) return null;
    return findSongBySlug(combinedPublicSongs, songRouteSlug);
  }, [songRouteSlug, combinedPublicSongs]);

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

  const readerSong = useMemo(() => {
    if (!readerSongId) return null;
    return songs.find((s) => s.id === readerSongId) ?? null;
  }, [songs, readerSongId]);

  // Dynamic SEO Head Management (Title, Meta Description, Self-Referencing Canonical, OG/Twitter, JSON-LD, Robots)
  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const isPrivateAppPath = /^\/(admin|login|private|my-show-playlist)(\/|$)/i.test(currentPath);

    // Exclude Admin Panel modal and private/admin/login paths from search engine indexing
    if (adminPanelOpen || isPrivateAppPath) {
      applyClientSeo({
        title: adminPanelOpen ? `Admin Panel – ${SITE_NAME}` : `${SITE_NAME} – Private Access`,
        description: SITE_DEFAULT_DESCRIPTION,
        canonicalPath: null,
        robots: 'noindex, nofollow',
        jsonLd: buildHomepageJsonLd(origin),
      });
      return;
    }

    // 1. Direct SEO Song Page (/songs/:slug) or active Song Reader Modal (for published public songs)
    const activeSeoSong =
      songRouteSlug
        ? publicRouteSong
        : readerSong && isPublishedPublicSong(readerSong)
          ? readerSong
          : null;

    if (activeSeoSong) {
      const effective = getEffectiveSongSeo(activeSeoSong, combinedPublicSongs);
      applyClientSeo({
        title: effective.title,
        description: effective.description,
        canonicalPath: effective.path,
        ogType: 'article',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: buildSongPageJsonLd(
          activeSeoSong,
          origin,
          `${origin}${effective.path}`,
          effective.description
        ),
      });
      return;
    }

    // While a /songs/:slug route is still loading, NEVER flash noindex or homepage canonical
    if (songRouteSlug) {
      if (loadingPublicSeo || fetchedPublicSeoPath !== currentPath) {
        return;
      }
      applyClientSeo({
        title: `Song Not Found – ${SITE_NAME}`,
        description: SITE_DEFAULT_DESCRIPTION,
        canonicalPath: null,
        robots: 'noindex, nofollow',
        jsonLd: buildHomepageJsonLd(origin),
      });
      return;
    }

    // 2. Direct SEO Category Page (/category/:slug)
    if (categoryRouteValue) {
      const catMeta = CATEGORY_SEO_META[categoryRouteValue];
      const catPath = getCategoryPath(categoryRouteValue);
      applyClientSeo({
        title: `${catMeta.displayTitle} – ${SITE_NAME}`,
        description: catMeta.description,
        canonicalPath: catPath,
        ogType: 'website',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: buildCategoryPageJsonLd(
          categoryRouteValue,
          origin,
          `${origin}${catPath}`,
          catMeta.description
        ),
      });
      return;
    }

    // Invalid or private category route (e.g. /category/my-show-playlist) -> noindex, no homepage canonical
    if (currentPath.startsWith('/category/')) {
      applyClientSeo({
        title: `Category Not Found – ${SITE_NAME}`,
        description: SITE_DEFAULT_DESCRIPTION,
        canonicalPath: null,
        robots: 'noindex, nofollow',
        jsonLd: buildHomepageJsonLd(origin),
      });
      return;
    }

    // 3. Homepage SEO (/)
    if (currentPath === '/') {
      applyClientSeo({
        title: SITE_DEFAULT_TITLE,
        description: SITE_DEFAULT_DESCRIPTION,
        canonicalPath: '/',
        ogType: 'website',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        jsonLd: buildHomepageJsonLd(origin),
      });
      return;
    }

    // 4. Unknown non-public fallback paths -> noindex, no homepage canonical
    applyClientSeo({
      title: `Page Not Found – ${SITE_NAME}`,
      description: SITE_DEFAULT_DESCRIPTION,
      canonicalPath: null,
      robots: 'noindex, nofollow',
      jsonLd: buildHomepageJsonLd(origin),
    });
  }, [
    currentPath,
    adminPanelOpen,
    songRouteSlug,
    publicRouteSong,
    loadingPublicSeo,
    fetchedPublicSeoPath,
    readerSong,
    categoryRouteValue,
    combinedPublicSongs,
  ]);

  const shouldShowSongs = selectedCategory !== '';

  const categorySongs = useMemo(() => {
    if (!shouldShowSongs) return [];
    if (selectedCategory === 'My show playlist') {
      return showPlaylistSongs;
    }
    return songs.filter((song) => {
      if (selectedCategory !== 'ALL') {
        return song.category === selectedCategory;
      }
      return true;
    });
  }, [shouldShowSongs, songs, selectedCategory, showPlaylistSongs]);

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

  const ADVANCE_SPEED_ORDER: readonly SongSpeed[] = ['Slow', 'Medium', 'Fast'];

  // Strict speed separation inside each raga: Slow, Medium, and Fast are never mixed
  const visibleSongs = useMemo(() => {
    const bySpeed = ragaSongs.filter((song) => (song.speed || 'Medium') === selectedSpeed);
    const q = advanceQuery.trim().toLowerCase();
    if (!q) return bySpeed;
    return bySpeed.filter(
      (song) =>
        song.title.toLowerCase().includes(q) ||
        song.singer.toLowerCase().includes(q) ||
        song.hindiLyrics.toLowerCase().includes(q)
    );
  }, [ragaSongs, selectedSpeed, advanceQuery]);

  // Populated Raga + Speed buckets in the currently selected category (used for auto-jump on cloud load & quick-jump buttons)
  const populatedBucketsInCategory = useMemo(() => {
    const buckets: { raga: RagaGenre; speed: SongSpeed; count: number }[] = [];
    for (const rg of RAGA_GENRES) {
      for (const sp of ADVANCE_SPEED_ORDER) {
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

  // When cloud songs finish loading (or change), automatically open the first populated Raga + Speed bucket if the current one is empty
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

  const handleAdvanceGenreChange = useCallback(
    (nextRaga: RagaGenre) => {
      if (!selectedCategory) {
        setSelectedCategory('ALL');
      }
      setSelectedRaga(nextRaga);
    },
    [selectedCategory, setSelectedCategory, setSelectedRaga]
  );

  const handleAdvanceSpeedChange = useCallback(
    (nextSpeed: SongSpeed) => {
      if (!selectedCategory) {
        setSelectedCategory('ALL');
      }
      setSelectedSpeed(nextSpeed);
    },
    [selectedCategory, setSelectedCategory, setSelectedSpeed]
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
    [songs, showPlaylistSongs, setSelectedCategory, autoSelectPopulatedRagaAndSpeed]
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

      if (!editingSong && prefillSuggestion && user) {
        const fulfilled = prefillSuggestion;
        setPrefillSuggestion(null);
        void handleAdminUpdateSuggestionStatus(fulfilled, 'added', true);
      }
      return true;
    } finally {
      setSaving(false);
    }
  };

  // Subscribe to Firestore + Server-backed Song Suggestions for the signed-in user (or all for Admin)
  useEffect(() => {
    if (!authReady || !user) {
      setFirestoreSuggestions([]);
      setServerSuggestions([]);
      return;
    }

    let cancelled = false;
    void fetchServerSuggestions(user).then((items) => {
      if (!cancelled) setServerSuggestions(items);
    });

    const unsubscribe = subscribeFirestoreSuggestions(
      user.uid,
      isAdmin,
      (items) => {
        if (!cancelled) setFirestoreSuggestions(items);
      },
      () => {
        if (!cancelled) setFirestoreSuggestions([]);
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authReady, user, isAdmin]);

  const allSuggestions = useMemo(() => {
    const merged = [...firestoreSuggestions, ...serverSuggestions];
    merged.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return merged;
  }, [firestoreSuggestions, serverSuggestions]);

  const pendingSuggestionsCount = useMemo(
    () => allSuggestions.filter((s) => s.status === 'pending').length,
    [allSuggestions]
  );

  const handleSubmitSuggestion = async (draft: SongSuggestionDraft): Promise<boolean> => {
    if (!user) return false;
    setSubmittingSuggestion(true);
    try {
      const created = await submitSongSuggestion(user, draft);
      if (created.source === 'server') {
        setServerSuggestions((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      }
      showToast(
        lang === 'hi'
          ? 'आपका गाना सुझाव एडमिन को भेज दिया गया है!'
          : 'Your song suggestion has been sent to the admin!'
      );
      return true;
    } catch {
      showToast(
        lang === 'hi'
          ? 'सुझाव नहीं भेजा जा सका। कृपया फिर प्रयास करें।'
          : 'Could not send suggestion. Please try again.',
        'error'
      );
      return false;
    } finally {
      setSubmittingSuggestion(false);
    }
  };

  const handleAdminAddFromSuggestion = (suggestion: SongSuggestion) => {
    if (!isAdmin) return;
    setAdminPanelOpen(false);
    setEditingSong(null);
    setPrefillSuggestion(suggestion);
    setEditorOpen(true);
  };

  const handleAdminUpdateSuggestionStatus = async (
    suggestion: SongSuggestion,
    status: SuggestionStatus,
    silent = false
  ): Promise<void> => {
    if (!user || !isAdmin) return;
    try {
      await updateSongSuggestionStatus(user, suggestion, status);
      if (suggestion.source === 'server') {
        setServerSuggestions((prev) =>
          prev.map((item) =>
            item.id === suggestion.id ? { ...item, status, updatedAtMs: Date.now() } : item
          )
        );
      }
      if (!silent) {
        showToast(
          status === 'added'
            ? lang === 'hi'
              ? 'सुझाव को "जोड़ा गया" मार्क कर दिया गया।'
              : 'Suggestion marked as Added.'
            : lang === 'hi'
              ? 'सुझाव फिर से लंबित कर दिया गया।'
              : 'Suggestion reopened as Pending.'
        );
      }
    } catch {
      if (!silent) {
        showToast(
          lang === 'hi' ? 'सुझाव अपडेट नहीं हो सका।' : 'Could not update suggestion.',
          'error'
        );
      }
    }
  };

  const handleAdminDeleteSuggestion = async (suggestion: SongSuggestion): Promise<void> => {
    if (!user || !isAdmin) return;
    try {
      await deleteSongSuggestion(user, suggestion);
      if (suggestion.source === 'server') {
        setServerSuggestions((prev) => prev.filter((item) => item.id !== suggestion.id));
      }
      showToast(lang === 'hi' ? 'सुझाव हटा दिया गया।' : 'Suggestion deleted.');
    } catch {
      showToast(
        lang === 'hi' ? 'सुझाव हटाया नहीं जा सका।' : 'Could not delete suggestion.',
        'error'
      );
    }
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


  const defaultEditorCategory: SongCategory =
    selectedCategory && selectedCategory !== 'ALL' ? selectedCategory : 'Wedding Songs';

  return (
    <div className="min-h-screen text-white flex flex-col bg-[radial-gradient(ellipse_85%_48%_at_50%_6%,#311459_0%,#160A29_46%,#0B0615_100%)]">
      {songRouteSlug ? (
        <PublicSongView
          song={publicRouteSong}
          allSongs={combinedPublicSongs}
          loading={loadingPublicSeo && !publicRouteSong}
          isSignedIn={Boolean(user)}
          lang={lang}
          t={t}
          onNavigate={navigateToPath}
          onGoogleSignIn={() => void handleGoogleSignIn()}
        />
      ) : categoryRouteValue ? (
        <PublicCategoryView
          category={categoryRouteValue}
          allSongs={combinedPublicSongs}
          loading={loadingPublicSeo && combinedPublicSongs.length === 0}
          isSignedIn={Boolean(user)}
          lang={lang}
          t={t}
          onNavigate={navigateToPath}
          onGoogleSignIn={() => void handleGoogleSignIn()}
        />
      ) : !user ? (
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
                    alt={`${user.displayName || 'User'} profile avatar`}
                    width={24}
                    height={24}
                    loading="lazy"
                    decoding="async"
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
                  {pendingSuggestionsCount > 0 && (
                    <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B7F] text-white text-[10px] font-extrabold tabular-nums">
                      {pendingSuggestionsCount}
                    </span>
                  )}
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
          <a
            href="#paid-pdf-store"
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#FBBF4A]/55 bg-[#1C1034]/80 hover:border-[#FBBF4A] hover:bg-[#241543] text-[#FBBF4A] text-sm sm:text-base font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4 shrink-0" />
            {lang === 'hi' ? 'पीडीएफ सॉन्गबुक्स · ₹49' : 'PDF Songbooks · ₹49'}
          </a>
          <a
            href="#song-suggestion-box"
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#3E2A66] bg-[#1C1034]/80 hover:border-[#FF3B7F] hover:bg-[#241543] text-[#E9E1F7] text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-4 h-4 text-[#FF85B0] shrink-0" />
            {lang === 'hi' ? 'गाना सुझाएं' : 'Suggest Song'}
            {isAdmin && pendingSuggestionsCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#FF3B7F] text-white text-[11px] font-bold tabular-nums">
                {pendingSuggestionsCount}
              </span>
            )}
          </a>
          <a
            href="#share-website"
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#3E2A66] bg-[#1C1034]/80 hover:border-[#25D366] hover:bg-[#241543] text-[#E9E1F7] text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-4 h-4 text-[#25D366] shrink-0" />
            {lang === 'hi' ? 'शेयर करें' : 'Share'}
          </a>
        </section>

        {/* Advance Song Search: Category, Genre (Major / Minor / Sarang), Speed (Slow / Medium / Fast) */}
        <section
          aria-label={lang === 'hi' ? 'एडवांस गाना खोजें' : 'Advance Song Search'}
          className="mb-7 rounded-2xl border border-[#3B2B61] bg-[#160D2B]/90 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#FBBF4A] shrink-0" />
              <h2 className="font-display text-base sm:text-lg font-bold text-[#FBBF4A] font-devanagari">
                {lang === 'hi' ? 'एडवांस गाना खोजें' : 'Advance Song Search'}
              </h2>
            </div>

            {shouldShowSongs && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#D5C9EB] tabular-nums font-devanagari">
                  {t.ragaGenres[selectedRaga]} · {t.speeds[selectedSpeed]} ·{' '}
                  <span className="text-[#FBBF4A]">{t.songCountLabel(visibleSongs.length)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('');
                    setAdvanceQuery('');
                  }}
                  className="text-xs font-semibold text-[#B8AACF] hover:text-white underline underline-offset-4 cursor-pointer font-devanagari"
                >
                  {lang === 'hi' ? 'रीसेट' : 'Reset'}
                </button>
              </div>
            )}
          </div>

          {/* 3 Drop-down Lists: Songs Category, Genre (Major / Minor / Sarang), Speed (Slow / Medium / Fast) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* 1. Songs Category Dropdown */}
            <div className="space-y-1.5">
              <label
                htmlFor="songs-category-select"
                className="block text-xs font-bold text-[#FBBF4A] uppercase tracking-wide font-devanagari"
              >
                {t.songsCategoryLabel}
              </label>
              <div className="relative">
                <select
                  id="songs-category-select"
                  value={selectedCategory}
                  onChange={(e) =>
                    handleSelectCategoryWithAutoRaga(e.target.value as CategorySelection)
                  }
                  className="w-full appearance-none min-h-[48px] pl-3.5 pr-10 py-2.5 rounded-xl border border-[#3B2B61] bg-[#0F0820] text-sm sm:text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer font-devanagari"
                >
                  <option value="" className="bg-[#160D2B] text-white">
                    {t.selectCategoryPlaceholder}
                  </option>
                  <option value="ALL" className="bg-[#160D2B] text-white">
                    {t.optionAllSongs} ({songs.length})
                  </option>
                  {SONG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                      {t.categories[cat]} ({categoryCounts[cat] || 0})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 2. Genre Dropdown (Major, Minor, Sarang) */}
            <div className="space-y-1.5">
              <label
                htmlFor="advance-genre-select"
                className="block text-xs font-bold text-[#FF85B0] uppercase tracking-wide font-devanagari"
              >
                {lang === 'hi' ? 'जॉनर (मेजर / माइनर / सारंग)' : 'Genre (Major, Minor, Sarang)'}
              </label>
              <div className="relative">
                <select
                  id="advance-genre-select"
                  value={selectedRaga}
                  onChange={(e) => handleAdvanceGenreChange(e.target.value as RagaGenre)}
                  className="w-full appearance-none min-h-[48px] pl-3.5 pr-10 py-2.5 rounded-xl border border-[#3B2B61] bg-[#0F0820] text-sm sm:text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer font-devanagari"
                >
                  {RAGA_GENRES.map((rg) => (
                    <option key={rg} value={rg} className="bg-[#160D2B] text-white">
                      {t.ragaGenres[rg]}
                      {shouldShowSongs ? ` (${ragaCounts[rg]})` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 3. Speed Dropdown (Slow, Medium, Fast) */}
            <div className="space-y-1.5">
              <label
                htmlFor="advance-speed-select"
                className="block text-xs font-bold text-[#FBBF4A] uppercase tracking-wide font-devanagari"
              >
                {lang === 'hi' ? 'स्पीड (धीमा / मध्यम / तेज़)' : 'Speed (Slow, Medium, Fast)'}
              </label>
              <div className="relative">
                <select
                  id="advance-speed-select"
                  value={selectedSpeed}
                  onChange={(e) => handleAdvanceSpeedChange(e.target.value as SongSpeed)}
                  className="w-full appearance-none min-h-[48px] pl-3.5 pr-10 py-2.5 rounded-xl border border-[#3B2B61] bg-[#0F0820] text-sm sm:text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer font-devanagari"
                >
                  {ADVANCE_SPEED_ORDER.map((sp) => (
                    <option key={sp} value={sp} className="bg-[#160D2B] text-white">
                      {t.speeds[sp]}
                      {shouldShowSongs ? ` (${speedCounts[sp]})` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Optional Quick Song Name Filter inside Selected Category + Genre + Speed */}
          {shouldShowSongs && (
            <div className="relative">
              <Search className="w-4 h-4 text-[#9B8DB8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={advanceQuery}
                onChange={(e) => setAdvanceQuery(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'इस लिस्ट में गाने के नाम से तुरंत फ़िल्टर करें (वैकल्पिक)...'
                    : 'Filter songs in this list by song name (optional)...'
                }
                className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-[#322154] bg-[#0F0820]/90 text-sm text-white placeholder:text-[#8E7FB0] focus:outline-none focus:border-[#FBBF4A] transition-colors font-devanagari"
              />
              {advanceQuery && (
                <button
                  type="button"
                  onClick={() => setAdvanceQuery('')}
                  aria-label={t.clearSearch}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#B8AACF] hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Songs Results Area (Directly below Advance Song Search) */}
        <section id="songs-list-section" aria-label="Songs list" className="mb-8">
          {!shouldShowSongs ? (
            <div className="pt-1 space-y-4">
              <div className="space-y-2.5">
                <p className="text-base sm:text-lg text-[#9B8DB8] font-devanagari">
                  {t.selectCategoryHint}
                </p>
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
                    onClick={() => handleSelectCategoryWithAutoRaga('My show playlist')}
                    className="min-h-[40px] text-[#FF6DA0] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    {t.categories['My show playlist']} ({showPlaylistSongs.length})
                  </button>
                </div>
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
                  <h2 className="font-display text-lg font-bold text-white font-devanagari">
                    {advanceQuery.trim()
                      ? lang === 'hi'
                        ? `"${advanceQuery.trim()}" से कोई गाना नहीं मिला`
                        : `No songs matched "${advanceQuery.trim()}"`
                      : lang === 'hi'
                        ? `इस कैटेगरी में अभी कोई ${t.ragaGenres[selectedRaga]} · ${t.speeds[selectedSpeed]} गाना नहीं है`
                        : `No ${t.ragaGenres[selectedRaga]} · ${t.speeds[selectedSpeed]} songs in this category yet`}
                  </h2>
                  {!advanceQuery.trim() && populatedBucketsInCategory.length > 0 ? (
                    <div className="mt-3 space-y-2.5">
                      <p className="text-sm text-[#D6CBEB] font-devanagari">
                        {lang === 'hi'
                          ? 'इस कैटेगरी के गाने नीचे दिए गए जॉनर / स्पीड में मौजूद हैं:'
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
                    <p className="mt-1 text-sm text-[#B4A6D1] font-devanagari">
                      {advanceQuery.trim()
                        ? lang === 'hi'
                          ? 'फ़िल्टर साफ़ करें या दूसरी कैटेगरी / जॉनर / स्पीड चुनें।'
                          : 'Clear the filter or choose another Category, Genre, or Speed.'
                        : isAdmin
                          ? t.emptyCategoryDesc
                          : lang === 'hi'
                            ? 'जल्द ही नए गाने जोड़े जाएंगे।'
                            : 'New songs will be added here soon.'}
                    </p>
                  )}
                  {isAdmin && (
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
                      songHref={isPublishedPublicSong(song) ? getSongPath(song, songs) : undefined}
                      t={t}
                      canEdit={isAdmin}
                      canDelete={isAdmin}
                      onOpen={(s) => setReaderSongId(s.id)}
                      onEdit={handleOpenEditModal}
                      onDelete={handleRequestDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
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

        {/* Paid ₹49 Category-Wise HD PDF Songbooks Store */}
        <PaidPdfStoreSection
          lang={lang}
          t={t}
          user={user}
          songs={songs}
          showPlaylistSongs={showPlaylistSongs}
          onNotify={showToast}
        />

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

        {/* User Song Suggestion Box & Inline Admin Inbox */}
        <SongSuggestionSection
          lang={lang}
          t={t}
          isAdmin={isAdmin}
          suggestions={allSuggestions}
          submitting={submittingSuggestion}
          onSubmitSuggestion={handleSubmitSuggestion}
          onAdminAddFromSuggestion={handleAdminAddFromSuggestion}
          onAdminUpdateStatus={handleAdminUpdateSuggestionStatus}
          onAdminDeleteSuggestion={handleAdminDeleteSuggestion}
        />

        {/* Share Website with Friends (WhatsApp, Facebook, Instagram & Anywhere with Logo) */}
        <ShareWebsiteSection lang={lang} t={t} onNotify={showToast} />
      </main>
      )}

      {/* Website Footer: Public Category Links + About Us, Contact Us, Privacy Policy, Disclaimer */}
      <footer className="w-full border-t border-[#2E1E50]/90 bg-[#0D071B]/85 mt-auto">
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          {/* Crawlable Internal Category Links for Googlebot & Fast Navigation */}
          <nav
            aria-label={lang === 'hi' ? 'गाने की कैटेगरी लिंक' : 'Browse song categories'}
            className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3.5 gap-y-1.5 text-xs text-[#9E8FC0] pb-3 border-b border-[#241642]"
          >
            {PUBLIC_SEO_CATEGORIES.map((cat) => {
              const path = getCategoryPath(cat);
              return (
                <a
                  key={cat}
                  href={path}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateToPath(path);
                  }}
                  className="hover:text-[#FBBF4A] transition-colors whitespace-nowrap font-devanagari"
                >
                  {t.categories[cat]}
                </a>
              );
            })}
          </nav>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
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
        </div>
      </footer>

      {/* Owner-Only Add / Edit Song Modal */}
      {isAdmin && (
        <SongEditorModal
          open={editorOpen}
          editingSong={editingSong}
          prefillSuggestion={prefillSuggestion}
          defaultCategory={defaultEditorCategory}
          defaultRaga={selectedRaga}
          defaultSpeed={selectedSpeed}
          saving={saving}
          t={t}
          onSave={handleSaveSong}
          onClose={() => {
            setEditorOpen(false);
            setEditingSong(null);
            setPrefillSuggestion(null);
          }}
        />
      )}

      {/* Lyrics Reader Modal (Only rendered for signed-in users) */}
      {Boolean(user) && (
        <SongDetailModal
          song={readerSong}
          songHref={
            readerSong && isPublishedPublicSong(readerSong)
              ? getSongPath(readerSong, songs)
              : undefined
          }
          t={t}
          canEdit={isAdmin}
          canDelete={isAdmin}
          onClose={() => setReaderSongId(null)}
          onEdit={handleOpenEditModal}
          onDelete={handleRequestDelete}
          onNavigate={(path) => {
            setReaderSongId(null);
            navigateToPath(path);
          }}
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
          suggestions={allSuggestions}
          onClose={() => setAdminPanelOpen(false)}
          onAddSong={handleOpenAddModal}
          onEditSong={handleOpenEditModal}
          onDeleteSong={handleRequestDelete}
          onQuickSaveSong={handleAdminQuickSaveSong}
          onBulkDeleteSongs={handleAdminBulkDeleteSongs}
          onDeleteAllSongs={handleAdminDeleteAllSongs}
          onBulkUpdateSongs={handleAdminBulkUpdateSongs}
          onImportBackupSongs={handleAdminImportBackupSongs}
          onAddFromSuggestion={handleAdminAddFromSuggestion}
          onUpdateSuggestionStatus={handleAdminUpdateSuggestionStatus}
          onDeleteSuggestion={handleAdminDeleteSuggestion}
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
