import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  MessageSquarePlus,
  PlusCircle,
  Send,
  Trash2,
} from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import { validateSuggestionDraft } from '../lib/suggestionStorage';
import { SONG_CATEGORIES, SongCategory } from '../types/song';
import {
  SongSuggestion,
  SongSuggestionDraft,
  SUGGESTION_LIMITS,
  SuggestionStatus,
} from '../types/suggestion';

interface SongSuggestionSectionProps {
  lang: AppLanguage;
  t: Translations;
  isAdmin: boolean;
  suggestions: SongSuggestion[];
  submitting: boolean;
  onSubmitSuggestion: (draft: SongSuggestionDraft) => Promise<boolean>;
  onAdminAddFromSuggestion: (suggestion: SongSuggestion) => void;
  onAdminUpdateStatus: (suggestion: SongSuggestion, status: SuggestionStatus) => Promise<void>;
  onAdminDeleteSuggestion: (suggestion: SongSuggestion) => Promise<void>;
}

const SUGGESTION_CATEGORIES: readonly SongCategory[] = SONG_CATEGORIES.filter(
  (cat) => cat !== 'My show playlist'
);

export function SongSuggestionSection({
  lang,
  t,
  isAdmin,
  suggestions,
  submitting,
  onSubmitSuggestion,
  onAdminAddFromSuggestion,
  onAdminUpdateStatus,
  onAdminDeleteSuggestion,
}: SongSuggestionSectionProps) {
  const isHi = lang === 'hi';

  const [songName, setSongName] = useState('');
  const [category, setCategory] = useState<SongCategory>('Wedding Songs');
  const [singerOrNote, setSingerOrNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [adminFilter, setAdminFilter] = useState<'pending' | 'added' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingCount = useMemo(
    () => suggestions.filter((s) => s.status === 'pending').length,
    [suggestions]
  );

  const filteredAdminSuggestions = useMemo(() => {
    if (adminFilter === 'all') return suggestions;
    return suggestions.filter((s) => s.status === adminFilter);
  }, [suggestions, adminFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const draft: SongSuggestionDraft = {
      songName,
      category,
      singerOrNote,
    };
    const err = validateSuggestionDraft(draft, isHi);
    if (err) {
      setFormError(err);
      return;
    }

    setFormError(null);
    const ok = await onSubmitSuggestion(draft);
    if (ok) {
      setSongName('');
      setSingerOrNote('');
    }
  };

  const handleAdminDelete = async (item: SongSuggestion) => {
    setBusyId(item.id);
    try {
      await onAdminDeleteSuggestion(item);
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminMarkAdded = async (item: SongSuggestion) => {
    setBusyId(item.id);
    try {
      await onAdminUpdateStatus(item, item.status === 'added' ? 'pending' : 'added');
    } finally {
      setBusyId(null);
    }
  };

  const formatShortDate = (ms: number) =>
    new Date(ms).toLocaleDateString(isHi ? 'hi-IN' : undefined, {
      day: 'numeric',
      month: 'short',
    });

  return (
    <section
      id="song-suggestion-box"
      aria-labelledby="song-suggestion-heading"
      className="mt-10 pt-8 border-t border-[#2E1E50]/90 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="song-suggestion-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight font-devanagari"
          >
            {isHi ? 'गाना सुझाव बॉक्स' : 'Song Suggestion Box'}
          </h2>
          <p className="mt-1 text-sm text-[#B8AACF] font-devanagari">
            {isHi
              ? 'कोई गाना यहाँ नहीं मिल रहा? नीचे उसका नाम लिखकर भेजें — एडमिन उसे जल्द ही साइट पर जोड़ देंगे।'
              : 'Looking for a song that is not listed yet? Write its name below and the admin will add it to the songbook.'}
          </p>
        </div>

        <p className="text-xs font-semibold text-[#FBBF4A] tabular-nums whitespace-nowrap font-devanagari">
          {isAdmin
            ? isHi
              ? `${pendingCount} नए सुझाव बाकी`
              : `${pendingCount} Pending Requests`
            : isHi
              ? 'सीधा एडमिन को भेजें'
              : 'Sent Directly to Admin'}
        </p>
      </div>

      {/* Suggestion Submission Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/50 bg-red-500/15 px-4 py-2.5 text-sm font-medium text-red-200 font-devanagari"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Song Name */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="suggestion-song-name"
                className="text-sm font-semibold text-[#FBBF4A] font-devanagari"
              >
                {isHi ? 'गाने का नाम' : 'Song Name'} <span className="text-[#FF3B7F]">*</span>
              </label>
              <span className="text-xs text-[#9E90BD] tabular-nums">
                {songName.length}/{SUGGESTION_LIMITS.SONG_NAME_MAX}
              </span>
            </div>
            <input
              id="suggestion-song-name"
              type="text"
              required
              maxLength={SUGGESTION_LIMITS.SONG_NAME_MAX}
              value={songName}
              onChange={(e) => {
                setSongName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder={
                isHi
                  ? 'जैसे: केसरिया बालम / आज मेरे यार की शादी है...'
                  : 'e.g., Kesariya Balam / Aaj Mere Yaar Ki Shaadi Hai...'
              }
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-base text-white placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A] font-devanagari"
            />
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="suggestion-category"
              className="block text-sm font-semibold text-[#FBBF4A] mb-1.5 font-devanagari"
            >
              {isHi ? 'गाने की कैटेगरी' : 'Songs Category'}
            </label>
            <div className="relative">
              <select
                id="suggestion-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SongCategory)}
                className="w-full appearance-none min-h-[48px] pl-4 pr-10 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-base font-medium text-white focus:outline-none focus:border-[#FBBF4A] cursor-pointer font-devanagari"
              >
                {SUGGESTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                    {t.categories[cat]}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="suggestion-note"
              className="text-sm font-semibold text-[#D5C9EB] font-devanagari"
            >
              {isHi
                ? 'गायक का नाम / राग / विशेष जानकारी (वैकल्पिक)'
                : 'Singer / Raga / Extra Note (Optional)'}
            </label>
            <span className="text-xs text-[#9E90BD] tabular-nums">
              {singerOrNote.length}/{SUGGESTION_LIMITS.NOTE_MAX}
            </span>
          </div>
          <textarea
            id="suggestion-note"
            rows={2}
            maxLength={SUGGESTION_LIMITS.NOTE_MAX}
            value={singerOrNote}
            onChange={(e) => setSingerOrNote(e.target.value)}
            placeholder={
              isHi
                ? 'गायक का नाम, फिल्म, फास्ट/स्लो या कोई खास लाइन लिखें...'
                : 'Add singer, movie, Fast/Slow beat, or first line...'
            }
            className="w-full px-4 py-2.5 rounded-xl border border-[#3E2C66] bg-[#0D071B] text-sm sm:text-base text-white placeholder:text-[#7D6E9E] focus:outline-none focus:border-[#FBBF4A] resize-y font-devanagari"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] active:scale-[0.99] text-white text-sm sm:text-base font-bold disabled:opacity-60 transition-all cursor-pointer font-devanagari"
          >
            <Send className="w-4 h-4 shrink-0" />
            {submitting
              ? isHi
                ? 'भेजा जा रहा है...'
                : 'Sending...'
              : isHi
                ? 'सुझाव भेजें'
                : 'Send Suggestion'}
          </button>
        </div>
      </form>

      {/* Admin Live Incoming Suggestions Inbox OR User's Own Submitted Requests */}
      {isAdmin ? (
        <div className="bg-[#160D2B] border border-[#3B2B61] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2D1F4D]">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-[#FBBF4A] shrink-0" />
              <h3 className="font-display text-lg font-bold text-white font-devanagari">
                {isHi ? 'यूज़र द्वारा भेजे गए गाने (एडमिन इनबॉक्स)' : 'User Song Requests (Admin Inbox)'}
              </h3>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0F0820] border border-[#2D1F4D]">
              {(
                [
                  {
                    id: 'pending',
                    label: isHi ? `बाकी (${pendingCount})` : `Pending (${pendingCount})`,
                  },
                  {
                    id: 'added',
                    label: isHi
                      ? `जोड़े गए (${suggestions.filter((s) => s.status === 'added').length})`
                      : `Added (${suggestions.filter((s) => s.status === 'added').length})`,
                  },
                  {
                    id: 'all',
                    label: isHi ? `सभी (${suggestions.length})` : `All (${suggestions.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdminFilter(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer font-devanagari ${
                    adminFilter === tab.id
                      ? 'bg-[#FBBF4A] text-[#170C2B]'
                      : 'text-[#B8AACF] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAdminSuggestions.length === 0 ? (
            <p className="py-5 text-center text-sm text-[#B8AACF] font-devanagari">
              {isHi
                ? 'अभी इस सेक्शन में कोई यूज़र सुझाव नहीं है।'
                : 'No user song suggestions in this view yet.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {filteredAdminSuggestions.map((item) => {
                const isAdded = item.status === 'added';
                const isBusy = busyId === item.id;
                return (
                  <li
                    key={`${item.source}-${item.id}`}
                    className="rounded-xl bg-[#110823] border border-[#2D1F4D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-white font-devanagari break-words">
                          {item.songName}
                        </span>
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
                        <span className="text-[#FF85B0] font-semibold">
                          {t.categories[item.category]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isHi ? 'भेजा:' : 'By:'} {item.suggestedByName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#9B8DB8]">
                          {formatShortDate(item.createdAtMs)}
                        </span>
                      </p>
                      {item.singerOrNote && (
                        <p className="text-xs sm:text-sm text-[#DDD3F2] pt-0.5 font-devanagari break-words">
                          {item.singerOrNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onAdminAddFromSuggestion(item)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-xs font-bold disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer font-devanagari"
                      >
                        <PlusCircle className="w-4 h-4 shrink-0" />
                        {isHi ? 'गाना जोड़ें' : 'Add Song'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAdminMarkAdded(item)}
                        className="inline-flex items-center gap-1 min-h-[40px] px-3 py-2 rounded-xl border border-[#3E2C66] bg-[#160D2B] hover:border-emerald-400/60 text-xs font-semibold text-[#D5C9EB] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer font-devanagari"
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
                        disabled={isBusy}
                        onClick={() => void handleAdminDelete(item)}
                        aria-label={isHi ? 'हटाएं' : 'Delete'}
                        title={isHi ? 'हटाएं' : 'Delete'}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#3E2C66] bg-[#160D2B] text-[#A89AC4] hover:text-red-400 hover:border-red-400/50 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        suggestions.length > 0 && (
          <div className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#FBBF4A] font-devanagari">
              {isHi
                ? `आपके भेजे गए सुझाव (${suggestions.length})`
                : `Your Submitted Suggestions (${suggestions.length})`}
            </h3>
            <ul className="divide-y divide-[#291B45]">
              {suggestions.slice(0, 12).map((item) => {
                const isAdded = item.status === 'added';
                return (
                  <li
                    key={`${item.source}-${item.id}`}
                    className="py-3 first:pt-1 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-semibold text-white font-devanagari break-words">
                        {item.songName}
                      </p>
                      <p className="text-xs text-[#B8AACF] font-devanagari">
                        {t.categories[item.category]} · {formatShortDate(item.createdAtMs)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                        isAdded
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                          : 'bg-[#FBBF4A]/15 text-[#FBBF4A] border border-[#FBBF4A]/30'
                      }`}
                    >
                      {isAdded ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {isAdded
                        ? isHi
                          ? 'एडमिन ने जोड़ दिया'
                          : 'Added by Admin'
                        : isHi
                          ? 'समीक्षा में'
                          : 'Pending'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )
      )}
    </section>
  );
}
