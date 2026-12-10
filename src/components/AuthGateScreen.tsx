import { ListMusic, Music2, Sparkles } from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import siteLogoUrl from '../assets/images/site_music_logo_1796792394838.jpg';

interface AuthGateScreenProps {
  lang: AppLanguage;
  t: Translations;
  authReady: boolean;
  authBusy: boolean;
  onChangeLanguage: (next: AppLanguage) => void;
  onGoogleSignIn: () => void;
}

export function AuthGateScreen({
  lang,
  t,
  authReady,
  authBusy,
  onChangeLanguage,
  onGoogleSignIn,
}: AuthGateScreenProps) {
  const isHi = lang === 'hi';

  const highlights = isHi
    ? [
        {
          icon: Music2,
          title: 'स्टेज के लिए साफ़ हिंदी लिरिक्स',
          desc: 'मोबाइल पर आसानी से पढ़ने योग्य हिंदी बोल और ₹49 में एचडी पीडीएफ सॉन्गबुक्स।',
        },
        {
          icon: Sparkles,
          title: 'अलग-अलग राग और स्पीड पैनल',
          desc: 'मेजर, माइनर और सारंग के अंदर तेज़, धीमे और मध्यम गानों की व्यवस्थित सूची।',
        },
        {
          icon: ListMusic,
          title: '12 कैटेगरी और 6 स्पेशल रिदम',
          desc: 'शादी, बैंड पार्टी, ऑर्केस्ट्रा, भजन, बॉलीवुड, क़व्वाली और खास तालों की सीधी लिस्ट।',
        },
      ]
    : [
        {
          icon: Music2,
          title: 'Stage-Ready Hindi Lyrics',
          desc: 'Crisp, easy-to-read Devanagari lyrics and ₹49 HD PDF Songbooks.',
        },
        {
          icon: Sparkles,
          title: 'Smart Scale & Tempo Panels',
          desc: 'Dedicated Major, Minor & Sarang sections neatly split into Fast, Slow & Medium.',
        },
        {
          icon: ListMusic,
          title: '12 Categories & 6 Special Rhythms',
          desc: 'Wedding, Band Party, Orchestra, Bhajan, Bollywood, Qawwali & classic Taal lists.',
        },
      ];

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 sm:pt-9 pb-12 flex flex-col">
      {/* Top Language Switcher */}
      <div className="flex justify-end mb-6">
        <div className="inline-flex items-center gap-1.5 shrink-0" role="group" aria-label="Language">
          <button
            type="button"
            onClick={() => onChangeLanguage('hi')}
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
            onClick={() => onChangeLanguage('en')}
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

      {/* Centered Circular Logo + Brand + One-Tap Google Sign-In + Attractive Site Bio */}
      <div className="my-auto space-y-6">
        <header className="text-center flex flex-col items-center space-y-2.5">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-[#FBBF4A]/80 shadow-[0_0_32px_rgba(251,191,74,0.28)] bg-[#140928] shrink-0">
            <img
              src={siteLogoUrl}
              alt={`${t.brandName} — Official Hindi Song Lyrics Book Logo`}
              width={112}
              height={112}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.18]"
            />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.08] font-devanagari">
            {t.brandName}
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#FBBF4A] font-devanagari">
            {t.subtitle}
          </p>
        </header>

        {!authReady ? (
          <div className="bg-[#160D2B]/90 border border-[#3B2B61] rounded-2xl p-6 space-y-4 animate-pulse max-w-lg mx-auto w-full">
            <div className="h-5 w-1/2 mx-auto rounded-lg bg-[#251645]" />
            <div className="h-12 w-full rounded-xl bg-[#251645]" />
          </div>
        ) : (
          <section
            aria-label={isHi ? 'गूगल से साइन इन करें' : 'Sign in with Google'}
            className="bg-[#160D2B]/92 border border-[#3B2B61] rounded-2xl p-5 sm:p-7 shadow-2xl space-y-6"
          >
            <div className="text-center space-y-4 max-w-md mx-auto">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white font-devanagari">
                  {isHi ? 'गूगल अकाउंट से तुरंत साइन इन करें' : 'Sign in with your Google Account'}
                </h2>
                <p className="text-sm text-[#B8AACF] leading-relaxed font-devanagari">
                  {isHi
                    ? 'पासवर्ड डालने की कोई ज़रूरत नहीं — बस अपना गूगल अकाउंट चुनें और पूरी वेबसाइट देखें।'
                    : 'No password required — select your Google account once to unlock the full website.'}
                </p>
              </div>

              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={authBusy}
                className="w-full inline-flex items-center justify-center gap-3 min-h-[52px] px-5 py-3 rounded-xl bg-white hover:bg-[#F5F0FF] active:scale-[0.99] text-[#170C2B] text-base font-bold disabled:opacity-60 transition-all cursor-pointer font-devanagari"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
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
                {authBusy ? t.googleSigningIn : t.googleContinueBtn}
              </button>
            </div>

            {/* Attractive Site Bio Directly Below Continue with Google */}
            <div className="pt-5 border-t border-[#2E1E50] space-y-4">
              <div className="text-center space-y-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#FBBF4A] font-devanagari">
                  {isHi
                    ? 'लाइव सिंगर्स, ऑर्केस्ट्रा और बैंड पार्टी कलाकारों की डिजिटल सॉन्गबुक'
                    : 'Your Stage-Ready Digital Songbook for Live Performances'}
                </h3>
                <p className="text-sm sm:text-[15px] text-[#DDD3F2] leading-relaxed font-devanagari">
                  {isHi
                    ? 'माई सॉन्ग्स लिरिक्स को खास तौर पर लाइव गायकों, बैंड पार्टी, ऑर्केस्ट्रा टीमों, भजन मंडली और संगीत प्रेमियों के लिए तैयार किया गया है। यहाँ शादी-ब्याह, मायरा, राजस्थानी मांड, गरबा-डांडिया, भजन, बॉलीवुड और क़व्वाली जैसे सभी गीत राग (मेजर, माइनर, सारंग) और स्पीड (तेज़, धीमा, मध्यम) के अनुसार साफ-सुथरे क्रम में मिलते हैं—साथ ही दादरा, रूपक, दीपचंदी, विलंबित कहरवा, तीन ताल और झपताल की सीधी गानों की लिस्ट भी उपलब्ध है।'
                    : 'Built for live singers, band parties, orchestra teams, bhajan groups, and stage musicians. Discover clean Hindi lyrics neatly organized by show category, musical scale (Major, Minor & Sarang), and tempo (Fast, Slow & Medium) — along with instant Special Rhythm song lists for Dadra, Rupak, Deepchandi, Vilmbit Kahrawa, Teen Tal, and Japtal.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {highlights.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl bg-[#110823]/90 border border-[#2D1E4E] p-3.5 space-y-1.5 text-left"
                    >
                      <div className="flex items-center gap-2 text-[#FBBF4A]">
                        <Icon className="w-4 h-4 shrink-0" />
                        <h4 className="text-xs sm:text-sm font-bold text-white leading-snug font-devanagari">
                          {item.title}
                        </h4>
                      </div>
                      <p className="text-xs text-[#B8AACF] leading-relaxed font-devanagari">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
