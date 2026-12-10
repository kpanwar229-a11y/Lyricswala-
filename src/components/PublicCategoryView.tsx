import { ArrowLeft, ChevronRight, LogIn } from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import {
  CATEGORY_SEO_META,
  getCategoryPath,
  getSongPath,
  PUBLIC_SEO_CATEGORIES,
} from '../lib/seo';
import { Song, SongCategory } from '../types/song';

interface PublicCategoryViewProps {
  category: SongCategory;
  allSongs: Song[];
  loading: boolean;
  isSignedIn: boolean;
  lang: AppLanguage;
  t: Translations;
  onNavigate: (path: string) => void;
  onGoogleSignIn: () => void;
}

export function PublicCategoryView({
  category,
  allSongs,
  loading,
  isSignedIn,
  lang,
  t,
  onNavigate,
  onGoogleSignIn,
}: PublicCategoryViewProps) {
  const isHi = lang === 'hi';
  const meta = CATEGORY_SEO_META[category];
  const categorySongs = allSongs.filter((s) => s.category === category);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-14 space-y-6">
      {/* Top Bar */}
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
        <span className="text-white font-medium">{t.categories[category]}</span>
      </nav>

      {/* Category Header */}
      <header className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight font-devanagari">
          {isHi ? `${t.categories[category]} — हिंदी लिरिक्स` : meta.displayTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#C8BBE2] max-w-3xl leading-relaxed font-devanagari">
          {meta.description}
        </p>
      </header>

      {/* Published Song Links Grid */}
      <section aria-labelledby="category-songs-heading" className="space-y-4">
        <h2
          id="category-songs-heading"
          className="font-display text-lg sm:text-xl font-bold text-[#FBBF4A] font-devanagari"
        >
          {isHi
            ? `${t.categories[category]} सूची (${categorySongs.length})`
            : `${category} Songs List (${categorySongs.length})`}
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-5 w-2/3 bg-[#2B1B4C] rounded-lg" />
                <div className="h-3.5 w-1/2 bg-[#231540] rounded-lg" />
              </div>
            ))}
          </div>
        ) : categorySongs.length === 0 ? (
          <div className="bg-[#160D2B]/90 border border-[#322154] rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm sm:text-base text-[#C8BBE2] font-devanagari">
              {isHi
                ? 'इस कैटेगरी के प्रकाशित गाने जल्द ही यहाँ दिखाई देंगे।'
                : 'Published songs in this category will appear here shortly.'}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categorySongs.map((song) => {
              const path = getSongPath(song, allSongs);
              return (
                <li key={song.id}>
                  <a
                    href={path}
                    onClick={(e) => handleLinkClick(e, path)}
                    className="block h-full bg-[#160D2B]/90 border border-[#322154] hover:border-[#FBBF4A]/60 rounded-2xl p-4 sm:p-5 transition-colors space-y-2"
                  >
                    <h3 className="font-display text-base sm:text-lg font-semibold text-white truncate font-devanagari">
                      {song.title}
                    </h3>
                    <p className="text-xs text-[#C8BBE2] flex flex-wrap items-center gap-x-1.5">
                      <span className="text-[#FF85B0]">{t.ragaGenres[song.ragaGenre]}</span>
                      <span aria-hidden="true" className="text-[#8E7FB0]">
                        ·
                      </span>
                      <span className="text-[#FBBF4A]">
                        {t.speeds[song.speed] ?? t.speeds.Medium}
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-[#FBBF4A] pt-1">
                      {t.readLyrics} &rarr;
                    </p>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Internal Links to All Other Public Categories */}
      <section
        aria-labelledby="other-categories-heading"
        className="bg-[#160D2B]/80 border border-[#322154] rounded-2xl p-5 sm:p-6 space-y-3"
      >
        <h2
          id="other-categories-heading"
          className="font-display text-base sm:text-lg font-bold text-white font-devanagari"
        >
          {isHi ? 'अन्य कैटेगरी देखें' : 'Explore Other Song Categories'}
        </h2>
        <nav aria-label="Other categories" className="flex flex-wrap gap-2">
          {PUBLIC_SEO_CATEGORIES.filter((c) => c !== category).map((cat) => {
            const path = getCategoryPath(cat);
            return (
              <a
                key={cat}
                href={path}
                onClick={(e) => handleLinkClick(e, path)}
                className="min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-xl border border-[#322154] bg-[#100822] text-xs sm:text-sm font-semibold text-[#D8CCF0] hover:border-[#FBBF4A]/60 hover:text-white transition-colors font-devanagari"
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
