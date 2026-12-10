import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, LogIn, Minus, Plus } from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import {
  getCategoryPath,
  getSongPath,
  PUBLIC_SEO_CATEGORIES,
} from '../lib/seo';
import { Song } from '../types/song';

interface PublicSongViewProps {
  song: Song | null;
  allSongs: Song[];
  loading: boolean;
  isSignedIn: boolean;
  lang: AppLanguage;
  t: Translations;
  onNavigate: (path: string) => void;
  onGoogleSignIn: () => void;
}

const FONT_SIZES = ['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl'] as const;

export function PublicSongView({
  song,
  allSongs,
  loading,
  isSignedIn,
  lang,
  t,
  onNavigate,
  onGoogleSignIn,
}: PublicSongViewProps) {
  const isHi = lang === 'hi';
  const [fontSizeIdx, setFontSizeIdx] = useState(1);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 's', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  if (loading) {
    return (
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14">
        <div className="bg-[#160D2B]/90 border border-[#322154] rounded-2xl p-6 space-y-4 animate-pulse">
          <div className="h-4 w-48 bg-[#2A1A4C] rounded" />
          <div className="h-8 w-3/4 bg-[#2A1A4C] rounded" />
          <div className="h-40 w-full bg-[#1F123A] rounded-xl" />
        </div>
      </main>
    );
  }

  if (!song) {
    return (
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 space-y-6">
        <div className="bg-[#160D2B]/95 border border-[#3B2861] rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {isHi ? 'यह गाना उपलब्ध नहीं है' : 'Song Not Found'}
          </h1>
          <p className="text-sm sm:text-base text-[#C8BBE2] max-w-lg mx-auto font-devanagari">
            {isHi
              ? 'यह गाना हटाया जा चुका है या अभी प्रकाशित नहीं है। आप होमपेज या नीचे दी गई कैटेगरी में अन्य हिंदी लिरिक्स देख सकते हैं।'
              : 'This song may have been removed or is not publicly published. Browse the homepage or categories below.'}
          </p>
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-sm font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {isHi ? 'होमपेज पर जाएं' : 'Back to Home'}
          </a>
        </div>
      </main>
    );
  }

  const categoryPath = getCategoryPath(song.category);
  const relatedSongs = allSongs
    .filter((other) => other.id !== song.id && other.category === song.category)
    .slice(0, 8);
  const formattedDate = new Date(song.updatedAtMs).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const textSizeClass = FONT_SIZES[fontSizeIdx];

  return (
    <main
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="select-none flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-14 space-y-6"
    >
      {/* Top Bar: Back + Sign In / Open Full App */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#3B2861] bg-[#160D2B]/90 hover:border-[#FBBF4A] text-xs sm:text-sm font-semibold text-[#E5DCF8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#FBBF4A]" />
          {t.brandName}
        </a>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onGoogleSignIn}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {isHi ? 'पूरा ऐप खोलें (Google Sign-In)' : 'Open Full App (Google Sign-In)'}
          </button>
        )}
      </div>

      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#B8AACF]"
      >
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="hover:text-[#FBBF4A] transition-colors"
        >
          {isHi ? 'होम' : 'Home'}
        </a>
        <ChevronRight className="w-3.5 h-3.5 text-[#6F5E94]" aria-hidden="true" />
        <a
          href={categoryPath}
          onClick={(e) => handleLinkClick(e, categoryPath)}
          className="hover:text-[#FBBF4A] transition-colors"
        >
          {t.categories[song.category]}
        </a>
        <ChevronRight className="w-3.5 h-3.5 text-[#6F5E94]" aria-hidden="true" />
        <span className="text-white font-medium truncate max-w-[260px] sm:max-w-md">
          {song.title}
        </span>
      </nav>

      {/* Main Song Article */}
      <article className="bg-[#160D2B]/95 border border-[#3B2861] rounded-2xl overflow-hidden shadow-2xl">
        <header className="bg-[#1A0F33] border-b border-[#322154] px-5 sm:px-7 py-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight font-devanagari">
                {song.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#D4C7EC] flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  href={categoryPath}
                  onClick={(e) => handleLinkClick(e, categoryPath)}
                  className="text-[#FBBF4A] font-semibold hover:underline underline-offset-4"
                >
                  {t.categories[song.category]}
                </a>
                <span aria-hidden="true" className="text-[#8E7FB0]">
                  ·
                </span>
                <span className="text-[#FF85B0] font-semibold">{t.ragaGenres[song.ragaGenre]}</span>
                <span aria-hidden="true" className="text-[#8E7FB0]">
                  ·
                </span>
                <span className="text-[#FBBF4A]">{t.speeds[song.speed] ?? t.speeds.Medium}</span>
                {song.singer.trim() && (
                  <>
                    <span aria-hidden="true" className="text-[#8E7FB0]">
                      ·
                    </span>
                    <span>{song.singer}</span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#8E7FB0]">
                  ·
                </span>
                <span className="text-[#A89AC4] tabular-nums">
                  {t.updatedLabel} {formattedDate}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-0.5 bg-[#110921] border border-[#2F1E4F] rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => setFontSizeIdx((i) => Math.max(0, i - 1))}
                disabled={fontSizeIdx === 0}
                aria-label="Decrease text size"
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#D5C9EB] hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-xs font-semibold text-[#FBBF4A]">Aa</span>
              <button
                type="button"
                onClick={() => setFontSizeIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
                disabled={fontSizeIdx === FONT_SIZES.length - 1}
                aria-label="Increase text size"
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#D5C9EB] hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        <section className="p-5 sm:p-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#FBBF4A] pb-2.5 border-b border-[#2C1C4B] font-devanagari">
            {isHi ? `${song.title} — हिंदी लिरिक्स` : `${song.title} — Complete Hindi Lyrics`}
          </h2>
          {song.hindiLyrics.trim() ? (
            <div
              className={`font-devanagari ${textSizeClass} text-white leading-[1.9] tracking-[0.01em] whitespace-pre-wrap break-words`}
            >
              {song.hindiLyrics}
            </div>
          ) : (
            <p className="text-sm text-[#A89AC4]">{t.noHindiYet}</p>
          )}
        </section>
      </article>

      {/* Relevant Internal Links: Related Songs in Same Category */}
      {relatedSongs.length > 0 && (
        <section
          aria-labelledby="related-songs-heading"
          className="bg-[#160D2B]/90 border border-[#322154] rounded-2xl p-5 sm:p-6 space-y-3.5"
        >
          <h2
            id="related-songs-heading"
            className="font-display text-lg font-bold text-[#FBBF4A] font-devanagari"
          >
            {isHi
              ? `अन्य ${t.categories[song.category]} लिरिक्स`
              : `More ${song.category} Lyrics`}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {relatedSongs.map((rel) => {
              const relPath = getSongPath(rel, allSongs);
              return (
                <li key={rel.id}>
                  <a
                    href={relPath}
                    onClick={(e) => handleLinkClick(e, relPath)}
                    className="block rounded-xl border border-[#2D1E4E] bg-[#110823]/90 hover:border-[#FBBF4A]/70 px-3.5 py-2.5 transition-colors"
                  >
                    <span className="block text-sm font-semibold text-white truncate font-devanagari">
                      {rel.title}
                    </span>
                    <span className="text-xs text-[#B8AACF]">
                      {t.ragaGenres[rel.ragaGenre]} · {t.speeds[rel.speed] ?? t.speeds.Medium}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Internal Links to Public Categories */}
      <section
        aria-labelledby="explore-categories-heading"
        className="bg-[#160D2B]/80 border border-[#322154] rounded-2xl p-5 sm:p-6 space-y-3"
      >
        <h2
          id="explore-categories-heading"
          className="font-display text-base sm:text-lg font-bold text-white font-devanagari"
        >
          {isHi ? 'अन्य गाने की कैटेगरी देखें' : 'Browse Hindi Song Categories'}
        </h2>
        <nav aria-label="Song categories" className="flex flex-wrap gap-2">
          {PUBLIC_SEO_CATEGORIES.map((cat) => {
            const path = getCategoryPath(cat);
            return (
              <a
                key={cat}
                href={path}
                onClick={(e) => handleLinkClick(e, path)}
                className={`min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors font-devanagari ${
                  cat === song.category
                    ? 'border-[#FBBF4A] bg-[#FBBF4A]/15 text-[#FBBF4A]'
                    : 'border-[#322154] bg-[#100822] text-[#D8CCF0] hover:border-[#FBBF4A]/60 hover:text-white'
                }`}
              >
                {t.categories[cat]}
              </a>
            );
          })}
        </nav>
      </section>
    </main>
  );
}
