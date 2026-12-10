import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ClipboardPaste,
  ExternalLink,
  Globe,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { Translations } from '../lib/i18n';
import { generateSongSeoSuggestions, sanitizeSeoSlug } from '../lib/seo';
import { validateSongDraft } from '../lib/songStorage';
import {
  RAGA_GENRES,
  RagaGenre,
  Song,
  SONG_CATEGORIES,
  SONG_LIMITS,
  SONG_SPEEDS,
  SongCategory,
  SongDraft,
  SongSpeed,
  SongVisibility,
} from '../types/song';
import { SongSuggestion } from '../types/suggestion';

interface SongEditorModalProps {
  open: boolean;
  editingSong: Song | null;
  prefillSuggestion?: SongSuggestion | null;
  defaultCategory?: SongCategory;
  defaultRaga?: RagaGenre;
  defaultSpeed?: SongSpeed;
  saving: boolean;
  t: Translations;
  onSave: (draft: SongDraft) => Promise<boolean>;
  onClose: () => void;
}

export function SongEditorModal({
  open,
  editingSong,
  prefillSuggestion,
  defaultCategory,
  defaultRaga,
  defaultSpeed,
  saving,
  t,
  onSave,
  onClose,
}: SongEditorModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SongCategory>('Wedding Songs');
  const [ragaGenre, setRagaGenre] = useState<RagaGenre>('Major');
  const [speed, setSpeed] = useState<SongSpeed>('Medium');
  const [hindiLyrics, setHindiLyrics] = useState('');
  const [visibility, setVisibility] = useState<SongVisibility>('public');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoSlug, setSeoSlug] = useState('');
  const [seoOpen, setSeoOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helperNotice, setHelperNotice] = useState<{
    text: string;
    tone: 'info' | 'success';
  } | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const lyricsTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingSong) {
      setTitle(editingSong.title);
      setCategory(editingSong.category);
      setRagaGenre(editingSong.ragaGenre);
      setSpeed(editingSong.speed || 'Medium');
      setHindiLyrics(editingSong.hindiLyrics);
      setVisibility(editingSong.visibility || 'public');
      setSeoTitle(editingSong.seoTitle || '');
      setSeoDescription(editingSong.seoDescription || '');
      setSeoSlug(editingSong.seoSlug || '');
      setSeoOpen(
        Boolean(
          editingSong.seoTitle ||
            editingSong.seoDescription ||
            editingSong.seoSlug ||
            (editingSong.visibility && editingSong.visibility !== 'public')
        )
      );
    } else if (prefillSuggestion) {
      setTitle(prefillSuggestion.songName);
      setCategory(prefillSuggestion.category || defaultCategory || 'Wedding Songs');
      setRagaGenre(defaultRaga || 'Major');
      setSpeed(defaultSpeed || 'Medium');
      setHindiLyrics('');
      setVisibility('public');
      setSeoTitle('');
      setSeoDescription('');
      setSeoSlug('');
      setSeoOpen(false);
    } else {
      setTitle('');
      setCategory(defaultCategory || 'Wedding Songs');
      setRagaGenre(defaultRaga || 'Major');
      setSpeed(defaultSpeed || 'Medium');
      setHindiLyrics('');
      setVisibility('public');
      setSeoTitle('');
      setSeoDescription('');
      setSeoSlug('');
      setSeoOpen(false);
    }
    setError(null);
    setHelperNotice(null);
  }, [open, editingSong, prefillSuggestion, defaultCategory, defaultRaga, defaultSpeed]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleGenerateSeoSuggestions = () => {
    if (!title.trim()) {
      setHelperNotice({ text: t.editorGoogleHintNeedTitle, tone: 'info' });
      titleInputRef.current?.focus();
      return;
    }
    const suggestions = generateSongSeoSuggestions({
      title: title.trim(),
      singer: editingSong ? editingSong.singer : '',
      category,
      ragaGenre,
      speed,
      hindiLyrics,
    });
    setSeoTitle(suggestions.seoTitle);
    setSeoDescription(suggestions.seoDescription);
    setSeoSlug(suggestions.seoSlug);
    setSeoOpen(true);
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedSlug = seoSlug.trim() ? sanitizeSeoSlug(seoSlug) : '';
    const draft: SongDraft = {
      title,
      singer: editingSong ? editingSong.singer : '',
      category,
      ragaGenre,
      speed,
      hindiLyrics,
      englishLyrics: editingSong ? editingSong.englishLyrics : '',
      musicalNotes: editingSong ? editingSong.musicalNotes : '',
      isFavourite: false,
      visibility,
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      seoSlug: cleanedSlug,
    };

    const validationError = validateSongDraft(draft);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    const ok = await onSave(draft);
    if (ok) {
      onClose();
    }
  };

  const previewSlug =
    sanitizeSeoSlug(seoSlug) ||
    generateSongSeoSuggestions({
      title: title.trim() || 'song-title',
      singer: editingSong?.singer || '',
      category,
      ragaGenre,
      speed,
      hindiLyrics,
    }).seoSlug;

  const googleSearchUrl = title.trim()
    ? `https://www.google.com/search?q=${encodeURIComponent(
        /lyrics|लिरिक्स/i.test(title.trim()) ? title.trim() : `${title.trim()} hindi lyrics`
      )}`
    : '#';

  const handleGoogleSearchClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!title.trim()) {
      event.preventDefault();
      setHelperNotice({ text: t.editorGoogleHintNeedTitle, tone: 'info' });
      titleInputRef.current?.focus();
    } else {
      setHelperNotice(null);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        setHelperNotice({ text: t.editorPasteFallback, tone: 'info' });
        lyricsTextareaRef.current?.focus();
        return;
      }
      const clipText = await navigator.clipboard.readText();
      const cleaned = clipText.trim();
      if (!cleaned) {
        setHelperNotice({ text: t.editorPasteEmpty, tone: 'info' });
        return;
      }
      setHindiLyrics((prev) => {
        const next = prev.trim().length > 0 ? `${prev.trimEnd()}\n\n${cleaned}` : cleaned;
        return next.slice(0, SONG_LIMITS.HINDI_LYRICS_MAX);
      });
      setHelperNotice({ text: t.editorPasteSuccess, tone: 'success' });
      lyricsTextareaRef.current?.focus();
    } catch {
      setHelperNotice({ text: t.editorPasteFallback, tone: 'info' });
      lyricsTextareaRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-editor-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl max-h-[92vh] bg-[#130B25] rounded-t-3xl sm:rounded-3xl border border-[#3B2861] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header: H3 "Naya geet jode" */}
        <div className="bg-[#1A0F33] border-b border-[#322154] px-5 sm:px-6 pt-3 sm:pt-4 pb-4 flex items-center justify-between gap-3 shrink-0">
          <h3
            id="song-editor-modal-title"
            className="font-display text-xl font-bold text-white"
          >
            {editingSong ? t.editorEditHeading : t.editorAddHeading}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t.close}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#B8AACF] hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Fields */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/50 bg-red-500/15 px-4 py-3 text-sm font-medium text-red-200"
            >
              {error}
            </div>
          )}

          {!editingSong && prefillSuggestion && (
            <div className="rounded-xl border border-[#FBBF4A]/45 bg-[#21123D] px-4 py-3 text-xs sm:text-sm text-[#FDE6A8] space-y-1 font-devanagari">
              <p className="font-bold text-[#FBBF4A]">
                User Request · {prefillSuggestion.suggestedByName}
              </p>
              {prefillSuggestion.singerOrNote && (
                <p className="text-[#E6DCF8] break-words">{prefillSuggestion.singerOrNote}</p>
              )}
            </div>
          )}

          {/* Song Name */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="modal-song-title"
                className="font-display text-base font-bold text-[#FBBF4A]"
              >
                {t.fieldSongName} <span className="text-[#FF3B7F]">*</span>
              </label>
              <span className="text-xs text-[#9E90BD] tabular-nums">
                {title.length}/{SONG_LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              ref={titleInputRef}
              id="modal-song-title"
              type="text"
              required
              maxLength={SONG_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (helperNotice?.tone === 'info') setHelperNotice(null);
              }}
              placeholder={t.fieldTitlePlaceholder}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-base text-white placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A]"
            />
          </div>

          {/* Category, Raga/Genre & Speed Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="modal-song-category"
                className="block font-display text-lg font-bold text-[#FBBF4A] mb-1.5"
              >
                {t.fieldCategory}
              </label>
              <div className="relative">
                <select
                  id="modal-song-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SongCategory)}
                  className="w-full appearance-none min-h-[48px] pl-4 pr-10 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-base font-medium text-white focus:outline-none focus:border-[#FBBF4A] cursor-pointer"
                >
                  {SONG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                      {t.categories[cat]}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-raga-genre"
                className="block font-display text-lg font-bold text-[#FBBF4A] mb-1.5"
              >
                {t.fieldRagaGenre}
              </label>
              <div className="relative">
                <select
                  id="modal-raga-genre"
                  value={ragaGenre}
                  onChange={(e) => setRagaGenre(e.target.value as RagaGenre)}
                  className="w-full appearance-none min-h-[48px] pl-4 pr-10 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-base font-medium text-white focus:outline-none focus:border-[#FBBF4A] cursor-pointer"
                >
                  {RAGA_GENRES.map((rg) => (
                    <option key={rg} value={rg} className="bg-[#160D2B] text-white">
                      {t.ragaGenres[rg]}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-song-speed"
                className="block font-display text-lg font-bold text-[#FBBF4A] mb-1.5"
              >
                {t.fieldSpeed}
              </label>
              <div className="relative">
                <select
                  id="modal-song-speed"
                  value={speed}
                  onChange={(e) => setSpeed(e.target.value as SongSpeed)}
                  className="w-full appearance-none min-h-[48px] pl-4 pr-10 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-base font-medium text-white focus:outline-none focus:border-[#FBBF4A] cursor-pointer"
                >
                  {SONG_SPEEDS.map((sp) => (
                    <option key={sp} value={sp} className="bg-[#160D2B] text-white">
                      {t.speeds[sp]}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Hindi Lyrics with Google Search & Direct Paste Helpers */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="modal-hindi-lyrics" className="text-sm font-semibold text-[#FBBF4A]">
                {t.fieldHindiLyrics}
              </label>
              <span className="text-xs text-[#9E90BD] tabular-nums">
                {hindiLyrics.length.toLocaleString()}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleGoogleSearchClick}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#FBBF4A]/80 bg-[#21123D] hover:bg-[#2C1850] text-[#FBBF4A] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white shrink-0"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden="true">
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
                {t.editorGoogleLyricsBtn}
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>

              <button
                type="button"
                onClick={handlePasteFromClipboard}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] active:scale-[0.98] text-[#170C2B] text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer"
              >
                <ClipboardPaste className="w-4 h-4" />
                {t.editorPasteLyricsBtn}
              </button>

              {hindiLyrics.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHindiLyrics('');
                    setHelperNotice(null);
                    lyricsTextareaRef.current?.focus();
                  }}
                  className="inline-flex items-center justify-center gap-1 min-h-[42px] px-3 py-2 rounded-xl border border-[#3E2C66] bg-[#0D071B] hover:border-[#FF3B7F] text-[#B8AACF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.editorClearLyricsBtn}
                </button>
              )}
            </div>

            {helperNotice && (
              <p
                role="status"
                className={`text-xs font-medium rounded-lg px-3 py-2 border ${
                  helperNotice.tone === 'success'
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-[#FBBF4A]/40 bg-[#FBBF4A]/10 text-[#FDE6A8]'
                }`}
              >
                {helperNotice.text}
              </p>
            )}

            <textarea
              ref={lyricsTextareaRef}
              id="modal-hindi-lyrics"
              rows={8}
              maxLength={SONG_LIMITS.HINDI_LYRICS_MAX}
              value={hindiLyrics}
              onChange={(e) => setHindiLyrics(e.target.value)}
              placeholder={t.fieldHindiPlaceholder}
              className="w-full p-3.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] font-devanagari text-base text-white leading-relaxed placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A] resize-y"
            />
          </div>

          {/* Admin SEO Settings & Publish Status */}
          <div className="rounded-2xl border border-[#3B2861] bg-[#180E2F]/90 overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSeoOpen((prev) => !prev)}
                aria-expanded={seoOpen}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#FBBF4A] hover:text-white transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span>SEO Settings &amp; Google Publish Status</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${seoOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <button
                type="button"
                onClick={handleGenerateSeoSuggestions}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[#FBBF4A]/50 bg-[#241345] hover:bg-[#311A5C] text-[#FBBF4A] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Generate SEO
              </button>
            </div>

            {seoOpen && (
              <div className="px-4 pb-4 pt-2 border-t border-[#2E1E50] space-y-3.5">
                {/* Publish Visibility */}
                <div>
                  <label
                    htmlFor="modal-song-visibility"
                    className="block text-xs font-semibold text-[#C8BBE2] mb-1"
                  >
                    Publish Status (Draft &amp; Private songs are excluded from Google &amp; Sitemap)
                  </label>
                  <div className="relative">
                    <select
                      id="modal-song-visibility"
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value as SongVisibility)}
                      className="w-full appearance-none min-h-[44px] pl-3.5 pr-9 py-2 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-sm font-medium text-white focus:outline-none focus:border-[#FBBF4A] cursor-pointer"
                    >
                      <option value="public" className="bg-[#160D2B] text-white">
                        Public — Published &amp; Crawlable on Google
                      </option>
                      <option value="draft" className="bg-[#160D2B] text-white">
                        Draft — Hidden from Public &amp; Google Sitemap
                      </option>
                      <option value="private" className="bg-[#160D2B] text-white">
                        Private — Admin Only (Never Indexed)
                      </option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#B8AACF] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* SEO Title */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="modal-seo-title"
                      className="text-xs font-semibold text-[#C8BBE2]"
                    >
                      SEO Title (leave blank for automatic title)
                    </label>
                    <span className="text-[11px] text-[#9E90BD] tabular-nums">
                      {seoTitle.length}/{SONG_LIMITS.SEO_TITLE_MAX} (ideal 30–60)
                    </span>
                  </div>
                  <input
                    id="modal-seo-title"
                    type="text"
                    maxLength={SONG_LIMITS.SEO_TITLE_MAX}
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="e.g., Kesariya Balam Lyrics in Hindi | Rajasthani Mand Songs"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-sm text-white placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A]"
                  />
                </div>

                {/* Meta Description */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="modal-seo-description"
                      className="text-xs font-semibold text-[#C8BBE2]"
                    >
                      Meta Description (leave blank for automatic description)
                    </label>
                    <span className="text-[11px] text-[#9E90BD] tabular-nums">
                      {seoDescription.length}/{SONG_LIMITS.SEO_DESCRIPTION_MAX} (ideal 120–160)
                    </span>
                  </div>
                  <textarea
                    id="modal-seo-description"
                    rows={2}
                    maxLength={SONG_LIMITS.SEO_DESCRIPTION_MAX}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Read complete Hindi lyrics with Major/Minor/Sarang scale and tempo for live stage singing."
                    className="w-full px-3.5 py-2 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-sm text-white placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A] resize-y"
                  />
                </div>

                {/* SEO Slug */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="modal-seo-slug"
                      className="text-xs font-semibold text-[#C8BBE2]"
                    >
                      SEO URL Slug (lowercase letters, numbers, hyphens)
                    </label>
                    <span className="text-[11px] text-[#9E90BD] tabular-nums">
                      {seoSlug.length}/{SONG_LIMITS.SEO_SLUG_MAX}
                    </span>
                  </div>
                  <input
                    id="modal-seo-slug"
                    type="text"
                    maxLength={SONG_LIMITS.SEO_SLUG_MAX}
                    value={seoSlug}
                    onChange={(e) => setSeoSlug(e.target.value)}
                    onBlur={() => {
                      if (seoSlug.trim()) {
                        setSeoSlug(sanitizeSeoSlug(seoSlug));
                      }
                    }}
                    placeholder="e.g., kesariya-balam-lyrics"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-sm font-mono text-white placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A]"
                  />
                  <p className="mt-1.5 text-[11px] text-[#B8AACF] break-all">
                    Public URL preview:{' '}
                    <span className="text-[#FBBF4A] font-mono">
                      /songs/{previewSlug}
                    </span>
                    {category === 'My show playlist' && (
                      <span className="ml-2 text-[#FF85B0]">
                        (Private playlist category is never indexed on Google)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Submit Footer */}
        <div className="bg-[#1A0F33] border-t border-[#322154] px-5 sm:px-6 py-3.5 pb-safe sm:pb-3.5 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-[46px] px-5 rounded-xl border border-[#44316B] bg-[#130B25] text-sm font-semibold text-[#E3DAF5] hover:bg-[#221540] transition-colors whitespace-nowrap"
          >
            {t.cancelBtn}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl bg-[#FF3B7F] text-white text-sm font-bold hover:bg-[#E62E6E] active:scale-[0.98] disabled:opacity-60 transition-all whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {saving ? t.saving : editingSong ? t.saveChangesBtn : t.submitSaveBtn}
          </button>
        </div>
      </form>
    </div>
  );
}
