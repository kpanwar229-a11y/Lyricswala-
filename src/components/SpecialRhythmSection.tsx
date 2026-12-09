import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Edit3, Music2, X } from 'lucide-react';
import { AppLanguage } from '../lib/i18n';
import {
  parseRhythmSongLines,
  RhythmSongLists,
  SPECIAL_RHYTHMS,
  SpecialRhythmId,
} from '../types/rhythm';

interface SpecialRhythmSectionProps {
  lang: AppLanguage;
  rhythmLists: RhythmSongLists;
  isAdmin: boolean;
  isSignedIn: boolean;
  authReady: boolean;
  authBusy: boolean;
  loadingCloud: boolean;
  onGoogleSignIn: () => void;
  onSaveRhythmList: (rhythmId: SpecialRhythmId, songs: string[]) => Promise<boolean>;
}

export function SpecialRhythmSection({
  lang,
  rhythmLists,
  isAdmin,
  isSignedIn,
  authReady,
  authBusy,
  loadingCloud,
  onGoogleSignIn,
  onSaveRhythmList,
}: SpecialRhythmSectionProps) {
  const isHi = lang === 'hi';
  const [selectedRhythmId, setSelectedRhythmId] = useState<'' | SpecialRhythmId>('');
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedRhythm = useMemo(
    () => SPECIAL_RHYTHMS.find((r) => r.id === selectedRhythmId) ?? null,
    [selectedRhythmId]
  );

  const activeSongs = selectedRhythmId ? rhythmLists[selectedRhythmId] || [] : [];

  // Close editor whenever admin switches rhythm or logs out
  useEffect(() => {
    setEditing(false);
    setDraftText('');
  }, [selectedRhythmId, isAdmin]);

  const parsedPreviewCount = useMemo(() => parseRhythmSongLines(draftText).length, [draftText]);

  const handleOpenEditor = () => {
    if (!isAdmin || !selectedRhythmId) return;
    setDraftText(activeSongs.join('\n'));
    setEditing(true);
  };

  const handleSave = async () => {
    if (!isAdmin || !selectedRhythmId) return;
    setSaving(true);
    try {
      const parsedSongs = parseRhythmSongLines(draftText);
      const ok = await onSaveRhythmList(selectedRhythmId, parsedSongs);
      if (ok) {
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="special-rhythm-songs"
      aria-labelledby="special-rhythm-heading"
      className="mt-10 pt-8 border-t border-[#2E1E50]/90 space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="special-rhythm-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight font-devanagari"
          >
            {isHi ? 'स्पेशल रिदम सॉन्ग्स' : 'Special Rhythm Songs'}
          </h2>
          <p className="mt-1 text-sm text-[#B8AACF] font-devanagari">
            {isHi
              ? 'ताल चुनें और उस ताल के गानों की सीधी लिस्ट देखें (बिना लिरिक्स के)।'
              : 'Choose a rhythm taal to view its quick song list (titles only, without lyrics).'}
          </p>
        </div>

        <p className="text-xs font-semibold text-[#FBBF4A] tabular-nums whitespace-nowrap font-devanagari">
          {isHi ? '6 ताल · केवल गानों की लिस्ट' : '6 Rhythms · Song List Only'}
        </p>
      </div>

      {/* Special Rhythm Dropdown Selector */}
      <div className="space-y-4">
        <div className="relative">
          <label htmlFor="special-rhythm-select" className="sr-only">
            {isHi ? 'स्पेशल रिदम चुनें' : 'Select Special Rhythm'}
          </label>
          <select
            id="special-rhythm-select"
            value={selectedRhythmId}
            onChange={(e) => setSelectedRhythmId(e.target.value as '' | SpecialRhythmId)}
            className="w-full appearance-none min-h-[52px] pl-4 pr-11 py-3 rounded-xl border border-[#3B2B61] bg-[#130C24]/90 text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer font-devanagari"
          >
            <option value="" className="bg-[#160D2B] text-white">
              {isHi
                ? '-- स्पेशल रिदम चुनें (दादरा, रूपक, दीपचंदी...) --'
                : '-- Select Special Rhythm (Dadra, Rupak, Deepchandi...) --'}
            </option>
            {SPECIAL_RHYTHMS.map((rhythm) => {
              const count = (rhythmLists[rhythm.id] || []).length;
              const label = isHi ? rhythm.labelHi : rhythm.labelEn;
              return (
                <option key={rhythm.id} value={rhythm.id} className="bg-[#160D2B] text-white">
                  {label} ({count})
                </option>
              );
            })}
          </select>
          <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Selected Rhythm Song List Card (Without Lyrics) */}
        {selectedRhythm && (
          <div className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#291B45]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#22143E] border border-[#3E2A66] flex items-center justify-center text-[#FBBF4A] shrink-0">
                  <Music2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug font-devanagari truncate">
                    {isHi ? selectedRhythm.labelHi : selectedRhythm.labelEn}
                  </h3>
                  <p className="text-xs text-[#B8AACF] tabular-nums">
                    {isHi
                      ? `कुल ${activeSongs.length} गाने · केवल लिस्ट`
                      : `${activeSongs.length} ${activeSongs.length === 1 ? 'Song' : 'Songs'} · List Only`}
                  </p>
                </div>
              </div>

              {/* Admin-Only Paste / Edit Button */}
              {isAdmin && !editing && (
                <button
                  type="button"
                  onClick={handleOpenEditor}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" />
                  {isHi ? 'लिस्ट पेस्ट / एडिट करें' : 'Paste / Edit List'}
                </button>
              )}
            </div>

            {/* Admin-Only Paste Editor */}
            {isAdmin && editing ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="rhythm-paste-textarea"
                    className="text-xs sm:text-sm font-semibold text-[#FBBF4A]"
                  >
                    {isHi
                      ? 'हर लाइन में एक गाने का नाम पेस्ट करें (लिरिक्स नहीं):'
                      : 'Paste song names below (one song per line, without lyrics):'}
                  </label>
                  <span className="text-xs font-semibold text-[#B8AACF] tabular-nums shrink-0">
                    {isHi ? `${parsedPreviewCount} गाने` : `${parsedPreviewCount} songs`}
                  </span>
                </div>

                <textarea
                  id="rhythm-paste-textarea"
                  rows={10}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={
                    isHi
                      ? 'उदाहरण:\nलग जा गले\nतेरे बिना ज़िंदगी से\nकेसरिया बालम\n...'
                      : 'Example:\nLag Jaa Gale\nTere Bina Zindagi Se\nKesariya Balam\n...'
                  }
                  className="w-full px-4 py-3 rounded-xl border border-[#3B2B61] bg-[#100820] text-sm sm:text-base text-white font-devanagari leading-relaxed placeholder:text-[#7A6B9C] focus:outline-none focus:border-[#FBBF4A]"
                />

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#3B2B61] text-xs sm:text-sm font-semibold text-[#C8BBE2] hover:text-white hover:bg-white/5 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    {isHi ? 'रद्द करें' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-xs sm:text-sm font-bold disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {saving
                      ? isHi
                        ? 'सेव हो रहा है...'
                        : 'Saving...'
                      : isHi
                        ? 'लिस्ट सेव करें'
                        : 'Save List'}
                  </button>
                </div>
              </div>
            ) : loadingCloud && isSignedIn && activeSongs.length === 0 ? (
              <div className="space-y-2.5 animate-pulse">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="h-10 rounded-xl bg-[#22143E]" />
                ))}
              </div>
            ) : activeSongs.length === 0 ? (
              <div className="py-5 text-center space-y-3">
                {authReady && !isSignedIn ? (
                  <>
                    <p className="text-sm font-semibold text-white">
                      {isHi
                        ? 'गानों की लिस्ट देखने के लिए Google से लॉगिन करें'
                        : 'Sign in with Google to view this song list'}
                    </p>
                    <button
                      type="button"
                      onClick={onGoogleSignIn}
                      disabled={authBusy}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-white hover:bg-[#F5F0FF] text-[#170C2B] text-xs sm:text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {authBusy
                        ? isHi
                          ? 'लॉगिन हो रहा है...'
                          : 'Signing in...'
                        : isHi
                          ? 'Google से लॉगिन करें'
                          : 'Sign in with Google'}
                    </button>
                  </>
                ) : isAdmin ? (
                  <>
                    <p className="text-sm text-[#B8AACF]">
                      {isHi
                        ? `अभी ${selectedRhythm.labelHi} में कोई गाना पेस्ट नहीं किया गया है।`
                        : `No songs added to ${selectedRhythm.labelEn} yet.`}
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenEditor}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-sm font-bold transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      {isHi ? 'यहाँ गानों की लिस्ट पेस्ट करें' : 'Paste Song List Here'}
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-[#B8AACF]">
                    {isHi
                      ? 'इस ताल के गानों की लिस्ट जल्द जोड़ी जाएगी।'
                      : 'Songs for this rhythm will be added soon.'}
                  </p>
                )}
              </div>
            ) : (
              /* Clean Numbered Song List ONLY (Without Lyrics, View-Only) */
              <ol
                onCopy={(e) => e.preventDefault()}
                onCut={(e) => e.preventDefault()}
                onContextMenu={(e) => e.preventDefault()}
                className="select-none divide-y divide-[#291B45] rounded-xl bg-[#110922] border border-[#2D1F4D] overflow-hidden"
              >
                {activeSongs.map((songName, idx) => (
                  <li
                    key={`${selectedRhythm.id}-${idx}`}
                    className="flex items-start gap-3 px-4 py-3 text-sm sm:text-base text-white font-devanagari"
                  >
                    <span className="min-w-[26px] text-xs sm:text-sm font-bold text-[#FBBF4A] tabular-nums pt-0.5">
                      {idx + 1}.
                    </span>
                    <span className="leading-snug break-words">{songName}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
