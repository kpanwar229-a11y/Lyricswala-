import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  Edit3,
  MessageSquarePlus,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppLanguage } from '../lib/i18n';
import { BulkSongPatch, isAdminAccount } from '../lib/songStorage';
import {
  RAGA_GENRES,
  RagaGenre,
  Song,
  SONG_CATEGORIES,
  SONG_SPEEDS,
  SongCategory,
  SongDraft,
  SongSpeed,
  SongVisibility,
} from '../types/song';
import { isPublishedPublicSong } from '../lib/seo';
import {
  PaymentGatewayMode,
  PdfBundleId,
  PdfBundleSummary,
} from '../types/pdfBundle';
import { SongSuggestion, SuggestionStatus } from '../types/suggestion';

interface VerifiedOrderRow {
  receiptId: string;
  bundleId: PdfBundleId;
  bundleTitle: string;
  buyerName: string;
  amountInr: number;
  mode: PaymentGatewayMode;
  paidAtMs: number;
}

interface AdminOverviewResponse {
  adminEmail: string;
  paymentMode: PaymentGatewayMode;
  razorpayConfigured: boolean;
  upiConfigured: boolean;
  totalBundles: number;
  totalPdfSongs: number;
  totalOrders: number;
  totalRevenueInr: number;
  recentOrders: VerifiedOrderRow[];
  bundles: PdfBundleSummary[];
}

type AdminTab = 'songs' | 'suggestions' | 'overview' | 'pdfs';

interface AdminPanelModalProps {
  open: boolean;
  user: User | null;
  lang: AppLanguage;
  songs: Song[];
  suggestions: SongSuggestion[];
  onClose: () => void;
  onAddSong: () => void;
  onEditSong: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onQuickSaveSong: (song: Song, draft: SongDraft) => Promise<boolean>;
  onBulkDeleteSongs: (songIds: string[]) => Promise<void>;
  onDeleteAllSongs: () => Promise<void>;
  onBulkUpdateSongs: (songIds: string[], patch: BulkSongPatch) => Promise<void>;
  onImportBackupSongs: (rawJson: string) => Promise<void>;
  onAddFromSuggestion: (suggestion: SongSuggestion) => void;
  onUpdateSuggestionStatus: (suggestion: SongSuggestion, status: SuggestionStatus) => Promise<void>;
  onDeleteSuggestion: (suggestion: SongSuggestion) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function AdminPanelModal({
  open,
  user,
  lang,
  songs,
  suggestions,
  onClose,
  onAddSong,
  onEditSong,
  onDeleteSong,
  onQuickSaveSong,
  onBulkDeleteSongs,
  onDeleteAllSongs,
  onBulkUpdateSongs,
  onImportBackupSongs,
  onAddFromSuggestion,
  onUpdateSuggestionStatus,
  onDeleteSuggestion,
  onNotify,
}: AdminPanelModalProps) {
  const isHi = lang === 'hi';
  const isVerifiedAdmin = isAdminAccount(user?.email, user?.emailVerified);

  const [activeTab, setActiveTab] = useState<AdminTab>('songs');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  // Song manager state
  const [songFilter, setSongFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | SongCategory>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'none' | 'delete_selected' | 'delete_all'>('none');
  const [bulkCategoryTarget, setBulkCategoryTarget] = useState<SongCategory>('Bollywood songs');
  const [bulkRagaTarget, setBulkRagaTarget] = useState<RagaGenre>('Major');
  const [bulkSpeedTarget, setBulkSpeedTarget] = useState<SongSpeed>('Medium');

  // Inline quick editor inside Admin Panel
  const [quickEditSong, setQuickEditSong] = useState<Song | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<SongCategory>('Bollywood songs');
  const [quickRaga, setQuickRaga] = useState<RagaGenre>('Major');
  const [quickSpeed, setQuickSpeed] = useState<SongSpeed>('Medium');
  const [quickHindiLyrics, setQuickHindiLyrics] = useState('');
  const [quickVisibility, setQuickVisibility] = useState<SongVisibility>('public');
  const [quickSaving, setQuickSaving] = useState(false);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const loadAdminOverview = useCallback(async () => {
    if (!user || !isVerifiedAdmin) return;
    setLoadingOverview(true);
    setOverviewError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/overview', {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Could not load admin dashboard.');
      }
      const data = (await res.json()) as AdminOverviewResponse;
      setOverview(data);
    } catch (err) {
      setOverviewError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'एडमिन डेटा लोड नहीं हो सका।'
            : 'Could not load admin dashboard.'
      );
    } finally {
      setLoadingOverview(false);
    }
  }, [user, isVerifiedAdmin, isHi]);

  useEffect(() => {
    if (!open || !isVerifiedAdmin) return;
    void loadAdminOverview();
  }, [open, isVerifiedAdmin, loadAdminOverview]);

  // Keep selection synced with existing songs
  useEffect(() => {
    const validIds = new Set(songs.map((s) => s.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [songs]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !bulkBusy && !quickSaving) {
        if (quickEditSong) {
          setQuickEditSong(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, bulkBusy, quickSaving, quickEditSong, onClose]);

  const filteredSongs = useMemo(() => {
    const q = songFilter.trim().toLowerCase();
    return songs.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.ragaGenre.toLowerCase().includes(q) ||
        (s.speed || 'Medium').toLowerCase().includes(q) ||
        s.hindiLyrics.toLowerCase().includes(q)
      );
    });
  }, [songs, songFilter, categoryFilter]);

  if (!open || !user || !isVerifiedAdmin) {
    return null;
  }

  const allFilteredSelected =
    filteredSongs.length > 0 && filteredSongs.every((s) => selectedIds.has(s.id));
  const selectedCount = selectedIds.size;

  const handleToggleSelectAllVisible = () => {
    setConfirmMode('none');
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const s of filteredSongs) next.delete(s.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const s of filteredSongs) next.add(s.id);
        return next;
      });
    }
  };

  const handleToggleRow = (id: string) => {
    setConfirmMode('none');
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openQuickEdit = (song: Song) => {
    setConfirmMode('none');
    setQuickEditSong(song);
    setQuickTitle(song.title);
    setQuickCategory(song.category);
    setQuickRaga(song.ragaGenre);
    setQuickSpeed(song.speed || 'Medium');
    setQuickHindiLyrics(song.hindiLyrics);
    setQuickVisibility(song.visibility || 'public');
  };

  const handleSaveQuickEdit = async () => {
    if (!quickEditSong || !quickTitle.trim()) return;
    setQuickSaving(true);
    try {
      const ok = await onQuickSaveSong(quickEditSong, {
        title: quickTitle.trim(),
        singer: quickEditSong.singer,
        category: quickCategory,
        ragaGenre: quickRaga,
        speed: quickSpeed,
        hindiLyrics: quickHindiLyrics,
        englishLyrics: quickEditSong.englishLyrics,
        musicalNotes: quickEditSong.musicalNotes,
        isFavourite: false,
        visibility: quickVisibility,
        seoTitle: quickEditSong.seoTitle || '',
        seoDescription: quickEditSong.seoDescription || '',
        seoSlug: quickEditSong.seoSlug || '',
      });
      if (ok) {
        setQuickEditSong(null);
      }
    } finally {
      setQuickSaving(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkDeleteSongs(ids);
      setSelectedIds(new Set());
      setConfirmMode('none');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleConfirmDeleteAll = async () => {
    setBulkBusy(true);
    try {
      await onDeleteAllSongs();
      setSelectedIds(new Set());
      setQuickEditSong(null);
      setConfirmMode('none');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkMoveCategory = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkUpdateSongs(ids, { category: bulkCategoryTarget });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkChangeRaga = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkUpdateSongs(ids, { ragaGenre: bulkRagaTarget });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkChangeSpeed = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkUpdateSongs(ids, { speed: bulkSpeedTarget });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportSongsBackup = () => {
    try {
      const payload = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          exportedBy: user.email,
          totalSongs: songs.length,
          songs,
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `my-songs-lyrics-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(
        isHi
          ? `${songs.length} गानों का JSON बैकअप डाउनलोड हो गया।`
          : `Downloaded JSON backup (${songs.length} songs).`
      );
    } catch {
      onNotify(isHi ? 'बैकअप डाउनलोड नहीं हो सका।' : 'Could not export backup.', 'error');
    }
  };

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBulkBusy(true);
    try {
      const text = await file.text();
      await onImportBackupSongs(text);
    } finally {
      setBulkBusy(false);
    }
  };


  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget && !bulkBusy && !quickSaving) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-4xl max-h-[93vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#160D2B] border border-[#3B2B61] text-white shadow-2xl overflow-hidden">
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#4A3875]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-4 pb-4 border-b border-[#2D1F4D] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#FBBF4A] shrink-0" />
              <h2
                id="admin-panel-heading"
                className="font-display text-xl font-bold text-white truncate"
              >
                {isHi ? 'एडमिन पैनल (फुल कंट्रोल)' : 'Admin Panel (Full Control)'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#B8AACF] truncate">
              {user.email} · {isHi ? 'केवल ओनर के लिए' : 'Owner Only'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={bulkBusy || quickSaving}
            aria-label={isHi ? 'बंद करें' : 'Close'}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#B8AACF] hover:text-white hover:bg-white/10 disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tabs */}
        <div className="px-5 sm:px-6 pt-3.5 pb-3 border-b border-[#2D1F4D] shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#0F0820] border border-[#2D1F4D]">
            <button
              type="button"
              onClick={() => setActiveTab('songs')}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'songs'
                  ? 'bg-[#FBBF4A] text-[#170C2B]'
                  : 'text-[#B8AACF] hover:text-white'
              }`}
            >
              {isHi ? `गाने मैनेज (${songs.length})` : `Manage Songs (${songs.length})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('suggestions')}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'suggestions'
                  ? 'bg-[#FBBF4A] text-[#170C2B]'
                  : 'text-[#B8AACF] hover:text-white'
              }`}
            >
              {isHi
                ? `सुझाव (${suggestions.filter((s) => s.status === 'pending').length})`
                : `Suggestions (${suggestions.filter((s) => s.status === 'pending').length})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#FBBF4A] text-[#170C2B]'
                  : 'text-[#B8AACF] hover:text-white'
              }`}
            >
              {isHi ? 'डैशबोर्ड व ऑर्डर' : 'Overview & Orders'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pdfs')}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'pdfs'
                  ? 'bg-[#FBBF4A] text-[#170C2B]'
                  : 'text-[#B8AACF] hover:text-white'
              }`}
            >
              {isHi
                ? `पीडीएफ स्टोर (${SONG_CATEGORIES.length})`
                : `PDF Store (${SONG_CATEGORIES.length})`}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {activeTab === 'songs' && (
            <div className="space-y-4">
              {/* Inline Quick Edit Form (Edit title, category, raga, favourite & lyrics right inside Admin Panel) */}
              {quickEditSong && (
                <div className="p-4 rounded-2xl bg-[#110922] border border-[#FBBF4A]/60 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#FBBF4A]">
                      {isHi ? 'त्वरित एडिट (Quick Edit)' : 'Quick Edit Song'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuickEditSong(null)}
                      disabled={quickSaving}
                      className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#B8AACF] hover:text-white hover:bg-white/10"
                    >
                      {isHi ? 'बंद करें' : 'Close'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-[#C8BBE2] mb-1">
                        {isHi ? 'गाने का नाम' : 'Song Name'}
                      </label>
                      <input
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#3B2B61] bg-[#160D2B] text-sm text-white focus:outline-none focus:border-[#FBBF4A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#C8BBE2] mb-1">
                        {isHi ? 'कैटेगरी' : 'Category'}
                      </label>
                      <select
                        value={quickCategory}
                        onChange={(e) => setQuickCategory(e.target.value as SongCategory)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#3B2B61] bg-[#160D2B] text-sm text-white focus:outline-none focus:border-[#FBBF4A]"
                      >
                        {SONG_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="bg-[#160D2B]">
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#C8BBE2] mb-1">
                        {isHi ? 'राग / शैली' : 'Raga / Genre'}
                      </label>
                      <select
                        value={quickRaga}
                        onChange={(e) => setQuickRaga(e.target.value as RagaGenre)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#3B2B61] bg-[#160D2B] text-sm text-white focus:outline-none focus:border-[#FBBF4A]"
                      >
                        {RAGA_GENRES.map((rg) => (
                          <option key={rg} value={rg} className="bg-[#160D2B]">
                            {rg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#C8BBE2] mb-1">
                        {isHi ? 'स्पीड (Speed)' : 'Speed'}
                      </label>
                      <select
                        value={quickSpeed}
                        onChange={(e) => setQuickSpeed(e.target.value as SongSpeed)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#3B2B61] bg-[#160D2B] text-sm text-white focus:outline-none focus:border-[#FBBF4A]"
                      >
                        {SONG_SPEEDS.map((sp) => (
                          <option key={sp} value={sp} className="bg-[#160D2B]">
                            {sp}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-[#C8BBE2] mb-1">
                        {isHi ? 'पब्लिश स्टेटस (Google SEO)' : 'Publish Status (Google SEO)'}
                      </label>
                      <select
                        value={quickVisibility}
                        onChange={(e) => setQuickVisibility(e.target.value as SongVisibility)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#3B2B61] bg-[#160D2B] text-sm text-white focus:outline-none focus:border-[#FBBF4A]"
                      >
                        <option value="public" className="bg-[#160D2B]">
                          Public (Published on Google)
                        </option>
                        <option value="draft" className="bg-[#160D2B]">
                          Draft (Hidden from Google)
                        </option>
                        <option value="private" className="bg-[#160D2B]">
                          Private (Admin Only)
                        </option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-[#C8BBE2] mb-1">
                        {isHi ? 'हिंदी लिरिक्स' : 'Hindi Lyrics'}
                      </label>
                      <textarea
                        rows={5}
                        value={quickHindiLyrics}
                        onChange={(e) => setQuickHindiLyrics(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#3B2B61] bg-[#160D2B] text-sm text-white font-devanagari leading-relaxed focus:outline-none focus:border-[#FBBF4A]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuickEditSong(null)}
                        disabled={quickSaving}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#3B2B61] text-xs font-semibold text-[#C8BBE2] hover:text-white"
                      >
                        {isHi ? 'रद्द करें' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveQuickEdit()}
                        disabled={quickSaving || !quickTitle.trim()}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] disabled:opacity-50 text-xs font-bold text-white inline-flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {quickSaving
                          ? isHi
                            ? 'सेव हो रहा है...'
                            : 'Saving...'
                          : isHi
                            ? 'बदलाव सेव करें'
                            : 'Save Changes'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Master Admin Toolbar: Add, Backup, Import, Restore Defaults, Delete All */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAddSong();
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {isHi ? 'नया गीत जोड़ें' : 'Add Song'}
                </button>

                <button
                  type="button"
                  onClick={handleExportSongsBackup}
                  disabled={songs.length === 0}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#3E2A66] bg-[#1C1034] hover:border-[#FBBF4A] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#FBBF4A]" />
                  {isHi ? 'JSON बैकअप' : 'Backup JSON'}
                </button>

                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  disabled={bulkBusy}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#3E2A66] bg-[#1C1034] hover:border-[#FBBF4A] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#FBBF4A]" />
                  {isHi ? 'JSON इम्पोर्ट' : 'Import JSON'}
                </button>

                {songs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmMode('delete_all')}
                    disabled={bulkBusy}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#FF3B7F]/70 bg-[#FF3B7F]/15 hover:bg-[#FF3B7F] text-[#FFD2E2] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap sm:ml-auto cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {isHi ? `सभी गाने डिलीट (${songs.length})` : `Delete All Songs (${songs.length})`}
                  </button>
                )}
              </div>

              {/* Safe Inline Confirmation Banner for Delete All or Bulk Delete Selected */}
              {confirmMode !== 'none' && (
                <div className="p-4 rounded-2xl bg-[#2A0E24] border border-[#FF3B7F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-[#FF6DA0] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-white">
                        {confirmMode === 'delete_all'
                          ? isHi
                            ? `क्या वाकई सभी ${songs.length} गाने एक साथ डिलीट करने हैं?`
                            : `Permanently delete ALL ${songs.length} songs at once?`
                          : isHi
                            ? `क्या वाकई चुने हुए ${selectedCount} गाने डिलीट करने हैं?`
                            : `Permanently delete ${selectedCount} selected songs?`}
                      </p>
                      <p className="text-xs text-[#F5C2D4] mt-0.5">
                        {isHi
                          ? 'चाहें तो पहले "JSON बैकअप" डाउनलोड कर लें। यह एक्शन तुरंत लागू होगा।'
                          : 'Tip: Download a JSON Backup first if you want a copy. This removes them right away.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmMode('none')}
                      disabled={bulkBusy}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#5B3B6E] text-xs font-semibold text-white hover:bg-white/10"
                    >
                      {isHi ? 'रद्द करें' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void (confirmMode === 'delete_all'
                          ? handleConfirmDeleteAll()
                          : handleConfirmBulkDelete())
                      }
                      disabled={bulkBusy}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] disabled:opacity-50 text-xs font-bold text-white whitespace-nowrap"
                    >
                      {bulkBusy
                        ? isHi
                          ? 'डिलीट हो रहा है...'
                          : 'Deleting...'
                        : confirmMode === 'delete_all'
                          ? isHi
                            ? 'हाँ, सभी डिलीट करें'
                            : 'Yes, Delete All'
                          : isHi
                            ? `हाँ, ${selectedCount} डिलीट करें`
                            : `Yes, Delete ${selectedCount}`}
                    </button>
                  </div>
                </div>
              )}

              {/* Search + Category Filter Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="relative sm:col-span-2">
                  <Search className="w-4 h-4 text-[#8E7FB0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={songFilter}
                    onChange={(e) => setSongFilter(e.target.value)}
                    placeholder={
                      isHi
                        ? 'गाने का नाम, कैटेगरी या लिरिक्स खोजें...'
                        : 'Search songs by name, category, or lyrics...'
                    }
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#3B2B61] bg-[#110922] text-sm text-white placeholder:text-[#7E6FA1] focus:outline-none focus:border-[#FBBF4A]"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | SongCategory)}
                  aria-label={isHi ? 'कैटेगरी फ़िल्टर' : 'Filter by category'}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#3B2B61] bg-[#110922] text-sm text-white focus:outline-none focus:border-[#FBBF4A]"
                >
                  <option value="ALL" className="bg-[#160D2B]">
                    {isHi ? `सभी कैटेगरी (${songs.length})` : `All Categories (${songs.length})`}
                  </option>
                  {SONG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#160D2B]">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select All Row */}
              {filteredSongs.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#110922] border border-[#2D1F4D]">
                  <button
                    type="button"
                    onClick={handleToggleSelectAllVisible}
                    className="min-h-[38px] inline-flex items-center gap-2 text-xs font-bold text-white hover:text-[#FBBF4A] cursor-pointer"
                  >
                    {allFilteredSelected ? (
                      <CheckSquare className="w-4 h-4 text-[#FBBF4A]" />
                    ) : (
                      <Square className="w-4 h-4 text-[#8E7FB0]" />
                    )}
                    {allFilteredSelected
                      ? isHi
                        ? `सभी ${filteredSongs.length} चुने गए (हटाएँ)`
                        : `Deselect all ${filteredSongs.length}`
                      : isHi
                        ? `सभी ${filteredSongs.length} गाने चुनें`
                        : `Select all ${filteredSongs.length} shown`}
                  </button>

                  {selectedCount > 0 && (
                    <span className="text-xs font-bold text-[#FBBF4A] tabular-nums">
                      {isHi ? `${selectedCount} गाने चुने गए` : `${selectedCount} selected`}
                    </span>
                  )}
                </div>
              )}

              {/* Bulk Edit & Bulk Delete Action Bar (Visible whenever 1+ songs selected) */}
              {selectedCount > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#1C1036] border border-[#FBBF4A]/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#FBBF4A] tabular-nums">
                      {isHi
                        ? `एक साथ एक्शन (${selectedCount} चुने गए गाने)`
                        : `Bulk Actions (${selectedCount} Selected)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmMode('delete_selected')}
                      disabled={bulkBusy}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] disabled:opacity-50 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isHi
                        ? `चुने हुए ${selectedCount} डिलीट करें`
                        : `Delete Selected (${selectedCount})`}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Bulk Category Move */}
                    <div className="flex items-center gap-1.5">
                      <select
                        value={bulkCategoryTarget}
                        onChange={(e) => setBulkCategoryTarget(e.target.value as SongCategory)}
                        className="flex-1 min-w-0 min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#3B2B61] bg-[#110922] text-xs text-white"
                      >
                        {SONG_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="bg-[#160D2B]">
                            {cat}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleBulkMoveCategory()}
                        disabled={bulkBusy}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] disabled:opacity-50 text-[#170C2B] text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        {isHi ? 'कैटेगरी बदलें' : 'Move Category'}
                      </button>
                    </div>

                    {/* Bulk Raga Change */}
                    <div className="flex items-center gap-1.5">
                      <select
                        value={bulkRagaTarget}
                        onChange={(e) => setBulkRagaTarget(e.target.value as RagaGenre)}
                        className="flex-1 min-w-0 min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#3B2B61] bg-[#110922] text-xs text-white"
                      >
                        {RAGA_GENRES.map((rg) => (
                          <option key={rg} value={rg} className="bg-[#160D2B]">
                            {rg}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleBulkChangeRaga()}
                        disabled={bulkBusy}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#FBBF4A]/70 text-[#FBBF4A] hover:bg-[#FBBF4A]/15 disabled:opacity-50 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        {isHi ? 'राग बदलें' : 'Set Raga'}
                      </button>
                    </div>

                    {/* Bulk Speed Change */}
                    <div className="flex items-center gap-1.5">
                      <select
                        value={bulkSpeedTarget}
                        onChange={(e) => setBulkSpeedTarget(e.target.value as SongSpeed)}
                        className="flex-1 min-w-0 min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#3B2B61] bg-[#110922] text-xs text-white"
                      >
                        {SONG_SPEEDS.map((sp) => (
                          <option key={sp} value={sp} className="bg-[#160D2B]">
                            {sp}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleBulkChangeSpeed()}
                        disabled={bulkBusy}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#FBBF4A]/70 text-[#FBBF4A] hover:bg-[#FBBF4A]/15 disabled:opacity-50 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        {isHi ? 'स्पीड बदलें' : 'Set Speed'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#9B8DB8] hover:text-white cursor-pointer"
                    >
                      {isHi ? 'चयन हटाएँ' : 'Clear Selection'}
                    </button>
                  </div>
                </div>
              )}

              {/* Song Moderation Rows */}
              <div className="divide-y divide-[#291B45] rounded-xl bg-[#110922] border border-[#2D1F4D]">
                {filteredSongs.length === 0 ? (
                  <p className="p-6 text-sm text-[#9B8DB8] text-center">
                    {songs.length === 0
                      ? isHi
                        ? 'लाइब्रेरी खाली है। ऊपर से नया गीत जोड़ें।'
                        : 'Library is empty. Add a new song above.'
                      : isHi
                        ? 'कोई गाना नहीं मिला।'
                        : 'No matching songs.'}
                  </p>
                ) : (
                  filteredSongs.map((song) => {
                    const checked = selectedIds.has(song.id);
                    return (
                      <div
                        key={song.id}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                          checked ? 'bg-[#FBBF4A]/10' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleRow(song.id)}
                          aria-label={checked ? 'Deselect song' : 'Select song'}
                          className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg text-[#8E7FB0] hover:text-[#FBBF4A] shrink-0 cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#FBBF4A]" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>

                        <div
                          onClick={() => openQuickEdit(song)}
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <p className="text-sm font-semibold text-white truncate font-devanagari">
                              {song.title}
                            </p>
                            {song.visibility && song.visibility !== 'public' && (
                              <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#FF3B7F]/20 border border-[#FF3B7F]/45 text-[10px] font-bold uppercase text-[#FF9BC0]">
                                {song.visibility}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#9B8DB8] truncate">
                            {song.category} · {song.ragaGenre} · {song.speed || 'Medium'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openQuickEdit(song)}
                            title={isHi ? 'यहीं एडिट करें' : 'Quick edit'}
                            aria-label={isHi ? 'एडिट करें' : 'Quick edit song'}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B8AACF] hover:text-[#FBBF4A] hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditSong(song);
                            }}
                            title={isHi ? 'फुल एडिटर में खोलें' : 'Open full editor'}
                            aria-label={isHi ? 'फुल एडिटर' : 'Open full editor'}
                            className="hidden sm:inline-flex min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#B8AACF] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            {isHi ? 'फुल एडिट' : 'Full'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSong(song)}
                            title={isHi ? 'डिलीट करें' : 'Delete song'}
                            aria-label={isHi ? 'डिलीट करें' : 'Delete song'}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B8AACF] hover:text-[#FF3B7F] hover:bg-[#FF3B7F]/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Top Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#110922] border border-[#2D1F4D]">
                  <p className="text-xs text-[#9B8DB8]">{isHi ? 'कुल गाने' : 'Library Songs'}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                    {songs.length}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#110922] border border-[#2D1F4D]">
                  <p className="text-xs text-[#9B8DB8]">{isHi ? 'PDF सॉन्गबुक्स' : 'Paid PDFs'}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                    {overview ? overview.totalBundles : 7}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#110922] border border-[#2D1F4D]">
                  <p className="text-xs text-[#9B8DB8]">{isHi ? 'वेरिफ़ाइड ऑर्डर' : 'Verified Orders'}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#FBBF4A] tabular-nums">
                    {overview ? overview.totalOrders : '—'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#110922] border border-[#2D1F4D]">
                  <p className="text-xs text-[#9B8DB8]">{isHi ? 'कुल कलेक्शन' : 'Session Revenue'}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#FBBF4A] tabular-nums">
                    ₹{overview ? overview.totalRevenueInr : 0}
                  </p>
                </div>
              </div>

              {/* Payment Gateway Status & Quick Refresh */}
              <div className="p-4 rounded-xl bg-[#110922] border border-[#2D1F4D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#FBBF4A]">
                    {isHi ? '₹49 पेमेंट गेटवे स्थिति' : '₹49 Payment Gateway Status'}
                  </p>
                  <p className="mt-1 text-sm text-white font-semibold">
                    {overview?.paymentMode === 'razorpay'
                      ? isHi
                        ? 'Razorpay लाइव चालू है (UPI / Cards)'
                        : 'Razorpay Live Connected (UPI / Cards)'
                      : overview?.paymentMode === 'upi'
                        ? isHi
                          ? 'डायरेक्ट UPI चालू है'
                          : 'Direct UPI Mode Connected'
                        : isHi
                          ? 'टेस्ट चेकआउट मोड — लाइव पेमेंट के लिए Secrets में RAZORPAY_KEY_ID या UPI_VPA जोड़ें'
                          : 'Test Checkout Mode — Add RAZORPAY_KEY_ID or UPI_VPA in Secrets to go live'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAdminOverview()}
                  disabled={loadingOverview}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#3E2A66] bg-[#1C1034] hover:border-[#FBBF4A] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
                  {isHi ? 'रीफ्रेश' : 'Refresh'}
                </button>
              </div>

              {/* Google SEO & Indexing Summary */}
              <div className="p-4 rounded-xl bg-[#110922] border border-[#2D1F4D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#FBBF4A]">
                    {isHi ? 'Google SEO और Sitemap स्थिति' : 'Google SEO & Sitemap Status'}
                  </p>
                  <p className="mt-1 text-sm text-white font-semibold tabular-nums">
                    {songs.filter((s) => isPublishedPublicSong(s)).length} Published ·{' '}
                    {songs.filter((s) => !isPublishedPublicSong(s)).length} Draft / Private
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href="/sitemap.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#3E2A66] bg-[#1C1034] hover:border-[#FBBF4A] text-xs font-semibold text-[#FBBF4A] inline-flex items-center justify-center whitespace-nowrap"
                  >
                    sitemap.xml
                  </a>
                  <a
                    href="/robots.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#3E2A66] bg-[#1C1034] hover:border-[#FBBF4A] text-xs font-semibold text-[#D5C9EB] hover:text-white inline-flex items-center justify-center whitespace-nowrap"
                  >
                    robots.txt
                  </a>
                </div>
              </div>

              {overviewError && (
                <div className="px-4 py-3 rounded-xl bg-[#FF3B7F]/15 border border-[#FF3B7F]/50 text-sm text-[#FFD2E2]">
                  {overviewError}
                </div>
              )}

              {/* Recent Verified ₹49 Orders */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-[#FBBF4A]">
                  {isHi ? 'हालिया ₹49 PDF ऑर्डर' : 'Recent ₹49 PDF Orders'}
                </h3>

                {loadingOverview && !overview ? (
                  <p className="text-sm text-[#9B8DB8]">
                    {isHi ? 'ऑर्डर लोड हो रहे हैं...' : 'Loading verified orders...'}
                  </p>
                ) : !overview || overview.recentOrders.length === 0 ? (
                  <div className="p-5 rounded-xl bg-[#110922] border border-[#2D1F4D] text-center">
                    <p className="text-sm text-[#B8AACF]">
                      {isHi
                        ? 'अभी इस सेशन में कोई ₹49 PDF ऑर्डर नहीं आया है।'
                        : 'No ₹49 PDF orders recorded in this server session yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#291B45] rounded-xl bg-[#110922] border border-[#2D1F4D]">
                    {overview.recentOrders.map((order) => (
                      <div
                        key={order.receiptId}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {order.buyerName} · {order.bundleTitle}
                          </p>
                          <p className="text-xs text-[#9B8DB8] tabular-nums">
                            {order.receiptId} · {order.mode.toUpperCase()} ·{' '}
                            {new Date(order.paidAtMs).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <span className="font-display text-sm font-bold text-[#FBBF4A] tabular-nums shrink-0">
                          ₹{order.amountInr}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'suggestions' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#B8AACF] font-devanagari">
                  {isHi
                    ? 'यूज़र्स द्वारा भेजे गए गाने के सुझाव — किसी भी सुझाव पर "गाना जोड़ें" दबाकर तुरंत सॉन्गबुक में जोड़ें।'
                    : 'Song requests submitted by users — tap "Add Song" on any request to pre-fill the song editor and add it.'}
                </p>
              </div>

              {suggestions.length === 0 ? (
                <div className="rounded-xl bg-[#110922] border border-[#2D1F4D] p-8 text-center space-y-2">
                  <MessageSquarePlus className="w-7 h-7 text-[#FBBF4A] mx-auto opacity-80" />
                  <p className="text-sm font-semibold text-white font-devanagari">
                    {isHi ? 'अभी कोई गाना सुझाव नहीं आया है।' : 'No song suggestions yet.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {suggestions.map((item) => {
                    const isAdded = item.status === 'added';
                    return (
                      <div
                        key={`${item.source}-${item.id}`}
                        className="rounded-xl bg-[#110922] border border-[#2D1F4D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm sm:text-base font-bold text-white font-devanagari break-words">
                              {item.songName}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                isAdded
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                                  : 'bg-[#FBBF4A]/15 text-[#FBBF4A] border border-[#FBBF4A]/30'
                              }`}
                            >
                              {isAdded ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {isAdded
                                ? isHi
                                  ? 'जोड़ा गया'
                                  : 'Added'
                                : isHi
                                  ? 'लंबित'
                                  : 'Pending'}
                            </span>
                          </div>
                          <p className="text-xs text-[#C8BBE2] flex flex-wrap items-center gap-x-2 gap-y-0.5 font-devanagari">
                            <span className="text-[#FF85B0] font-semibold">{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.suggestedByName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#9B8DB8] tabular-nums">
                              {new Date(item.createdAtMs).toLocaleDateString()}
                            </span>
                          </p>
                          {item.singerOrNote && (
                            <p className="text-xs text-[#DDD3F2] font-devanagari break-words">
                              {item.singerOrNote}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onAddFromSuggestion(item)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer font-devanagari"
                          >
                            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                            {isHi ? 'गाना जोड़ें' : 'Add Song'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateSuggestionStatus(item, isAdded ? 'pending' : 'added')
                            }
                            className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#3E2C66] bg-[#160D2B] text-xs font-semibold text-[#D5C9EB] hover:text-white transition-colors whitespace-nowrap cursor-pointer font-devanagari"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            {isAdded
                              ? isHi
                                ? 'लंबित करें'
                                : 'Reopen'
                              : isHi
                                ? 'पूर्ण मानें'
                                : 'Mark Added'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteSuggestion(item)}
                            aria-label={isHi ? 'हटाएं' : 'Delete'}
                            title={isHi ? 'हटाएं' : 'Delete'}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#3E2C66] bg-[#160D2B] text-[#A89AC4] hover:text-red-400 hover:border-red-400/50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'pdfs' && (
            <div className="space-y-3">
              <p className="text-xs text-[#B8AACF]">
                {isHi
                  ? 'पेड ₹49 पीडीएफ स्टोर अब आपकी लाइव कैटेगरी के गानों की संख्या के अनुसार अपने आप अपडेट होता है (मेजर · माइनर · सारंग और तेज़ · मध्यम · धीमा क्रम में)।'
                  : 'The ₹49 Paid HD PDF Store updates live from your added songs per category (arranged by Major, Minor, Sarang and Fast, Medium, Slow).'}
              </p>

              <div className="divide-y divide-[#291B45] rounded-xl bg-[#110922] border border-[#2D1F4D]">
                {SONG_CATEGORIES.map((cat) => {
                  const catSongs = songs.filter((s) => s.category === cat);
                  return (
                    <div
                      key={cat}
                      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white font-devanagari">
                          {catSongs.length} {cat} PDF download in just 49/- Rs
                        </p>
                        <p className="text-xs text-[#9B8DB8] tabular-nums mt-0.5">
                          Major · Minor · Sarang · Fast · Medium · Slow
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-xl bg-[#1C1034] border border-[#3E2A66] text-xs font-bold text-[#FBBF4A] whitespace-nowrap shrink-0 tabular-nums">
                        {catSongs.length > 0
                          ? isHi
                            ? 'लाइव · ₹49/-'
                            : 'Live · ₹49/-'
                          : isHi
                            ? '0 गाने'
                            : '0 Songs'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
