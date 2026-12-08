import { useEffect, useState } from 'react';
import { Check, Copy, Mail, X } from 'lucide-react';
import { AppLanguage } from '../lib/i18n';
import { copyTextToClipboard } from '../lib/exportSong';

export type InfoPageId = 'about' | 'contact' | 'privacy' | 'disclaimer';

interface InfoPageModalProps {
  page: InfoPageId | null;
  lang: AppLanguage;
  onClose: () => void;
  onSwitchPage: (page: InfoPageId) => void;
}

const CONTACT_EMAIL = 'kpanwar229@gmail.com';

interface PageSection {
  heading: string;
  paragraphs: string[];
}

interface PageCopy {
  title: string;
  updated: string;
  sections: PageSection[];
}

const PAGE_CONTENT: Record<AppLanguage, Record<InfoPageId, PageCopy>> = {
  en: {
    about: {
      title: 'About Us',
      updated: 'Last updated: December 2026',
      sections: [
        {
          heading: 'Welcome to My Songs Lyrics',
          paragraphs: [
            'My Songs Lyrics is a simple, mobile-friendly setlist and Hindi lyrics notebook built for live singers, band parties, orchestra teams, bhajan mandalis, and music lovers.',
            'Our goal is to help performers organize songs across popular categories—including Wedding Songs, Birthday Songs, Band Party Songs, Orchestra Collection, Mayra Songs, Rajasthani Mand, Garba & Dandiya, Jain Songs, Hindi Bhajan, Bollywood Songs, Qawwali, and personal show playlists—with Major, Minor, and Sarang scale tags.',
          ],
        },
        {
          heading: 'What You Can Do Here',
          paragraphs: [
            'Anyone can add new songs and Hindi lyrics, adjust text size for easy stage reading, copy lyrics in one tap, or download clean PDF and TXT sheets for offline stage performances.',
            'If you have suggestions or want to report an issue, feel free to reach out through our Contact Us page.',
          ],
        },
      ],
    },
    contact: {
      title: 'Contact Us',
      updated: 'We usually respond within 24–48 hours',
      sections: [
        {
          heading: 'Get in Touch',
          paragraphs: [
            'Have questions, feedback, category suggestions, or need help with My Songs Lyrics? You can contact the site administrator directly via email.',
            'For copyright or content removal requests, please mention the exact song title and category in your email so we can review and take prompt action.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      updated: 'Effective Date: December 2026',
      sections: [
        {
          heading: '1. Information We Collect',
          paragraphs: [
            'My Songs Lyrics respects your privacy. Songs and preferences you create on your device are stored locally in your browser (localStorage) so your setlists remain available between visits.',
            'When an administrator or user chooses to sign in with Google (powered by Firebase Authentication), basic account details such as display name, email address, and verification status are used solely to verify admin permissions and enable cloud song sync.',
          ],
        },
        {
          heading: '2. Google AdSense & Third-Party Cookies',
          paragraphs: [
            'We may display advertisements served by Google AdSense. Google and its partners may use cookies (such as the DoubleClick cookie) to serve ads based on your prior visits to this website or other websites.',
            'You can opt out of personalized advertising at any time by visiting Google Ads Settings (https://adssettings.google.com).',
          ],
        },
        {
          heading: '3. External Links',
          paragraphs: [
            'Our website includes convenient links to Google Search so users can search for song lyrics externally. We are not responsible for the privacy practices or content of external websites.',
          ],
        },
        {
          heading: '4. Data Security & Contact',
          paragraphs: [
            'We do not sell or rent your personal information to third parties. If you have any privacy questions or wish to request deletion of your synced data, please email us at kpanwar229@gmail.com.',
          ],
        },
      ],
    },
    disclaimer: {
      title: 'Disclaimer',
      updated: 'Last updated: December 2026',
      sections: [
        {
          heading: '1. General Information',
          paragraphs: [
            'All song metadata, scale/raga tags (Major, Minor, Sarang), and lyrics available on My Songs Lyrics are provided strictly for personal practice, educational reference, and live stage performance preparation.',
          ],
        },
        {
          heading: '2. Copyright & User-Submitted Content',
          paragraphs: [
            'We respect all intellectual property and copyright laws. Traditional folk songs and public-domain devotional works are shared for cultural preservation. Any lyrics added by users remain the sole responsibility of the user who submits them.',
            'All song titles, film names, and artist names belong to their respective copyright holders. If you are a copyright owner and believe any content on this website infringes your rights, please contact kpanwar229@gmail.com and we will promptly remove it.',
          ],
        },
        {
          heading: '3. External Search Disclaimer',
          paragraphs: [
            'The "Search by Google" feature simply opens standard Google Search results in a new browser tab. My Songs Lyrics does not host, control, or endorse third-party websites shown in Google Search results.',
          ],
        },
      ],
    },
  },
  hi: {
    about: {
      title: 'हमारे बारे में (About Us)',
      updated: 'अंतिम अपडेट: दिसंबर 2026',
      sections: [
        {
          heading: 'My Songs Lyrics में आपका स्वागत है',
          paragraphs: [
            'My Songs Lyrics एक सरल और मोबाइल-फ्रेंडली हिंदी लिरिक्स और सेटलिस्ट वेबसाइट है, जिसे लाइव सिंगर्स, बैंड पार्टी, ऑर्केस्ट्रा टीम, भजन मंडली और संगीत प्रेमियों के लिए बनाया गया है।',
            'यहाँ आप Wedding Songs, Birthday songs, Band Party Song, Orchestra Collection, Mayra Songs, Rajasthani Mand, Garba & Dandiya, Jain songs, Hindi bhajan, Bollywood songs, Qawwali और My show playlist जैसी सभी कैटेगरी में Major, Minor और Sarang राग/स्केल के साथ अपने गाने व्यवस्थित कर सकते हैं।',
          ],
        },
        {
          heading: 'मुख्य सुविधाएँ',
          paragraphs: [
            'कोई भी यूज़र नए गाने और हिंदी लिरिक्स जोड़ सकता है, स्टेज पर आसानी से पढ़ने के लिए अक्षरों का आकार बढ़ा-घटा सकता है, और एक टैप में लिरिक्स कॉपी या PDF/TXT में डाउनलोड कर सकता है।',
            'किसी भी सुझाव या सहायता के लिए आप Contact Us पेज के ज़रिए हमसे संपर्क कर सकते हैं।',
          ],
        },
      ],
    },
    contact: {
      title: 'संपर्क करें (Contact Us)',
      updated: 'हम आमतौर पर 24–48 घंटे में जवाब देते हैं',
      sections: [
        {
          heading: 'हमसे जुड़ें',
          paragraphs: [
            'अगर आपका कोई सवाल, सुझाव, नई कैटेगरी की रिक्वेस्ट या वेबसाइट से जुड़ी कोई समस्या है, तो आप नीचे दिए गए ईमेल पर सीधे एडमिन से संपर्क कर सकते हैं।',
            'किसी कॉपीराइट या कंटेंट हटाने के अनुरोध के लिए कृपया ईमेल में गाने का नाम और कैटेगरी ज़रूर लिखें ताकि हम तुरंत कार्रवाई कर सकें।',
          ],
        },
      ],
    },
    privacy: {
      title: 'गोपनीयता नीति (Privacy Policy)',
      updated: 'प्रभावी तिथि: दिसंबर 2026',
      sections: [
        {
          heading: '1. हम कौन सी जानकारी सुरक्षित रखते हैं',
          paragraphs: [
            'My Songs Lyrics आपकी गोपनीयता का पूरा सम्मान करता है। आपके द्वारा जोड़े गए गाने और भाषा की पसंद आपके ब्राउज़र के लोकल स्टोरेज (localStorage) में सेव रहती है।',
            'जब एडमिन या कोई यूज़र Google (Firebase Authentication) से लॉग-इन करता है, तो केवल बुनियादी अकाउंट जानकारी (नाम और ईमेल) का उपयोग एडमिन अनुमति और क्लाउड सिंक के लिए किया जाता है।',
          ],
        },
        {
          heading: '2. Google AdSense और कुकीज़',
          paragraphs: [
            'इस वेबसाइट पर Google AdSense के माध्यम से विज्ञापन दिखाए जा सकते हैं। Google और उसके पार्टनर आपकी पिछली विज़िट के आधार पर उपयुक्त विज्ञापन दिखाने के लिए कुकीज़ का उपयोग कर सकते हैं।',
            'आप कभी भी Google Ads Settings (https://adssettings.google.com) पर जाकर पर्सनलाइज़्ड विज्ञापनों को बंद कर सकते हैं।',
          ],
        },
        {
          heading: '3. बाहरी लिंक',
          paragraphs: [
            'वेबसाइट में Google पर लिरिक्स खोजने के लिए बाहरी लिंक दिए गए हैं। बाहरी वेबसाइटों की सामग्री या उनकी गोपनीयता नीति के लिए हम उत्तरदायी नहीं हैं।',
          ],
        },
        {
          heading: '4. डेटा सुरक्षा और संपर्क',
          paragraphs: [
            'हम आपकी किसी भी व्यक्तिगत जानकारी को किसी तीसरे पक्ष को नहीं बेचते या साझा नहीं करते। गोपनीयता से जुड़े किसी भी प्रश्न के लिए kpanwar229@gmail.com पर ईमेल करें।',
          ],
        },
      ],
    },
    disclaimer: {
      title: 'अस्वीकरण (Disclaimer)',
      updated: 'अंतिम अपडेट: दिसंबर 2026',
      sections: [
        {
          heading: '1. सामान्य जानकारी',
          paragraphs: [
            'My Songs Lyrics पर दी गई सभी गानों की जानकारी, राग/स्केल (Major, Minor, Sarang) और लिरिक्स केवल व्यक्तिगत अभ्यास, शैक्षणिक संदर्भ और लाइव स्टेज परफॉर्मेंस की तैयारी के उद्देश्य से हैं।',
          ],
        },
        {
          heading: '2. कॉपीराइट और यूज़र कंटेंट',
          paragraphs: [
            'हम सभी कॉपीराइट कानूनों का सम्मान करते हैं। पारंपरिक लोकगीत और भक्ति भजन सांस्कृतिक संरक्षण के लिए शामिल किए गए हैं। यूज़र्स द्वारा जोड़े गए किसी भी कंटेंट की ज़िम्मेदारी स्वयं उसी यूज़र की होती है।',
            'सभी गानों के नाम, फ़िल्म और कलाकारों के अधिकार उनके संबंधित स्वामियों के पास सुरक्षित हैं। यदि किसी कॉपीराइट स्वामी को किसी सामग्री पर आपत्ति हो, तो कृपया kpanwar229@gmail.com पर सूचित करें—हम उसे तुरंत हटा देंगे।',
          ],
        },
        {
          heading: '3. बाहरी Google सर्च',
          paragraphs: [
            'वेबसाइट में दिया गया "Search by Google" विकल्प केवल नए टैब में Google Search खोलता है। उन बाहरी वेबसाइटों की सामग्री पर हमारा कोई नियंत्रण नहीं है।',
          ],
        },
      ],
    },
  },
};

const NAV_ITEMS: { id: InfoPageId; en: string; hi: string }[] = [
  { id: 'about', en: 'About Us', hi: 'हमारे बारे में' },
  { id: 'contact', en: 'Contact Us', hi: 'संपर्क करें' },
  { id: 'privacy', en: 'Privacy Policy', hi: 'गोपनीयता नीति' },
  { id: 'disclaimer', en: 'Disclaimer', hi: 'अस्वीकरण' },
];

export function InfoPageModal({ page, lang, onClose, onSwitchPage }: InfoPageModalProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!page) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [page, onClose]);

  useEffect(() => {
    setCopiedEmail(false);
  }, [page]);

  if (!page) return null;

  const content = PAGE_CONTENT[lang][page];

  const handleCopyEmail = async () => {
    const ok = await copyTextToClipboard(CONTACT_EMAIL);
    if (ok) {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-page-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] bg-[#130B25] rounded-t-3xl sm:rounded-3xl border border-[#3B2861] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#1A0F33] border-b border-[#322154] px-5 sm:px-6 pt-3 sm:pt-4 pb-3.5 shrink-0">
          <div className="w-10 h-1.5 bg-[#46326E] rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="info-page-title" className="font-display text-xl sm:text-2xl font-bold text-white">
                {content.title}
              </h2>
              <p className="mt-0.5 text-xs text-[#A89AC4]">{content.updated}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
              className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#B8AACF] hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Switcher Tabs */}
          <nav
            aria-label="Info pages"
            className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSwitchPage(item.id)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  page === item.id
                    ? 'bg-[#FBBF4A] text-[#170C2B]'
                    : 'bg-[#120A23] border border-[#322154] text-[#C8BBE2] hover:text-white'
                }`}
              >
                {lang === 'hi' ? item.hi : item.en}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 pb-safe">
          {content.sections.map((section) => (
            <section
              key={section.heading}
              className="bg-[#190F30] border border-[#322154] rounded-2xl p-4 sm:p-5 space-y-2.5"
            >
              <h3 className="font-display text-base font-bold text-[#FBBF4A]">{section.heading}</h3>
              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-base text-[#E3DAF5] leading-relaxed font-devanagari"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          {page === 'contact' && (
            <div className="bg-[#190F30] border border-[#FBBF4A]/40 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FBBF4A]">
                <Mail className="w-4 h-4" />
                <span>{lang === 'hi' ? 'संपर्क ईमेल (Email)' : 'Official Contact Email'}</span>
              </div>
              <p className="text-base font-bold text-white break-all">{CONTACT_EMAIL}</p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                    'My Songs Lyrics — Inquiry'
                  )}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-sm font-bold transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" />
                  {lang === 'hi' ? 'ईमेल भेजें' : 'Send Email'}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#44316B] bg-[#130B25] hover:border-[#FBBF4A] text-[#E3DAF5] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      {lang === 'hi' ? 'कॉपी हो गया' : 'Copied'}
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      {lang === 'hi' ? 'ईमेल कॉपी करें' : 'Copy Email'}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
