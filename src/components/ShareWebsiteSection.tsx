import { useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import siteLogoUrl from '../assets/images/site_music_logo_1796792394838.jpg';

interface ShareWebsiteSectionProps {
  lang: AppLanguage;
  t: Translations;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

function getWebsiteShareUrl(): string {
  try {
    return `${window.location.origin}/`;
  } catch {
    return 'https://my-songs-lyrics.web.app/';
  }
}

async function copyShareTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

async function buildLogoShareFile(): Promise<File | null> {
  try {
    const response = await fetch(siteLogoUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    return new File([blob], 'my-songs-lyrics-logo.jpg', {
      type: blob.type || 'image/jpeg',
    });
  } catch {
    return null;
  }
}

export function ShareWebsiteSection({ lang, t, onNotify }: ShareWebsiteSectionProps) {
  const isHi = lang === 'hi';
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);

  const shareUrl = getWebsiteShareUrl();
  const shareTitle = t.brandName;
  const shareMessage = isHi
    ? `🎵 ${t.brandName} — ${t.subtitle}\nशादी, बैंड पार्टी, ऑर्केस्ट्रा, भजन, राजस्थानी मांड और स्पेशल रिदम गानों की लाइव हिंदी लिरिक्स देखें:\n${shareUrl}`
    : `🎵 ${t.brandName} — ${t.subtitle}\nExplore live Hindi lyrics for Wedding, Band Party, Orchestra, Bhajan, Rajasthani Mand & Special Rhythm Songs:\n${shareUrl}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(
    isHi
      ? `${t.brandName} — लाइव गायकों, बैंड पार्टी और ऑर्केस्ट्रा के लिए हिंदी लिरिक्स`
      : `${t.brandName} — Performing Hindi Lyrics for Live Singers, Band Party & Orchestra`
  )}`;

  const shareWithNativeSheet = async (forInstagram = false) => {
    if (sharingNative) return;
    setSharingNative(true);
    try {
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (typeof nav.share === 'function') {
        const logoFile = await buildLogoShareFile();
        if (logoFile && typeof nav.canShare === 'function' && nav.canShare({ files: [logoFile] })) {
          try {
            await nav.share({
              title: shareTitle,
              text: shareMessage,
              url: shareUrl,
              files: [logoFile],
            });
            return;
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            // Fallback to link+text native share below
          }
        }

        try {
          await nav.share({
            title: shareTitle,
            text: shareMessage,
            url: shareUrl,
          });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      // Fallback when Web Share API is unavailable (e.g., desktop browsers)
      const ok = await copyShareTextToClipboard(shareMessage);
      if (ok) {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2600);
        onNotify(
          forInstagram
            ? isHi
              ? 'वेबसाइट का लिंक कॉपी हो गया! अब Instagram DM या Story में पेस्ट करके शेयर करें।'
              : 'Website link copied! Paste it in Instagram DM, Story, or Bio to share.'
            : isHi
              ? 'वेबसाइट का लिंक कॉपी हो गया! अब जहाँ चाहें पेस्ट करके शेयर करें।'
              : 'Website link copied! Paste anywhere to share with friends.'
        );
      }
    } finally {
      setSharingNative(false);
    }
  };

  const handleCopyOnlyLink = async () => {
    const ok = await copyShareTextToClipboard(shareMessage);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
      onNotify(
        isHi ? 'वेबसाइट लिंक कॉपी हो गया!' : 'Website link copied to clipboard!'
      );
    } else {
      onNotify(
        isHi ? 'लिंक कॉपी नहीं हो सका।' : 'Could not copy link.',
        'error'
      );
    }
  };

  return (
    <section
      id="share-website"
      aria-label={isHi ? 'वेबसाइट शेयर करें' : 'Share Website'}
      className="mt-8 pt-6 border-t border-[#2E1E50]/80"
    >
      <div className="bg-[#160D2B]/95 border border-[#36245B] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 overflow-x-auto">
        <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#FBBF4A]/65 bg-[#100820] shrink-0">
          <img
            src={siteLogoUrl}
            alt={`${t.brandName} — Website Share Logo`}
            width={36}
            height={36}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Sleek Single-Row Horizontal Professional Share Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* WhatsApp */}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isHi ? 'WhatsApp पर शेयर करें' : 'Share on WhatsApp'}
            title="WhatsApp"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366] border border-[#25D366]/45 text-[#4BE686] hover:text-[#082211] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
              <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.88 9.88 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.88-9.91 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
            </svg>
            <span>WhatsApp</span>
          </a>

          {/* Facebook */}
          <a
            href={facebookHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isHi ? 'Facebook पर शेयर करें' : 'Share on Facebook'}
            title="Facebook"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[#1877F2]/15 hover:bg-[#1877F2] border border-[#1877F2]/45 text-[#66A8FF] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
              <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
            </svg>
            <span>Facebook</span>
          </a>

          {/* Instagram */}
          <button
            type="button"
            onClick={() => void shareWithNativeSheet(true)}
            disabled={sharingNative}
            aria-label={isHi ? 'Instagram पर शेयर करें' : 'Share on Instagram'}
            title="Instagram"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[#DD2A7B]/15 hover:bg-gradient-to-r hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] border border-[#DD2A7B]/45 text-[#FF7AB8] hover:text-white text-xs font-bold disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069ZM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
            </svg>
            <span>Instagram</span>
          </button>

          {/* Native Share Anywhere */}
          <button
            type="button"
            onClick={() => void shareWithNativeSheet(false)}
            disabled={sharingNative}
            aria-label={isHi ? 'कहीं भी शेयर करें' : 'Share anywhere'}
            title={isHi ? 'कहीं भी शेयर करें' : 'Share anywhere'}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[#FBBF4A]/15 hover:bg-[#FBBF4A] border border-[#FBBF4A]/45 text-[#FBBF4A] hover:text-[#170C2B] text-xs font-bold disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-devanagari"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>{isHi ? 'अन्य' : 'Share'}</span>
          </button>

          {/* Copy Link */}
          <button
            type="button"
            onClick={() => void handleCopyOnlyLink()}
            aria-label={isHi ? 'लिंक कॉपी करें' : 'Copy link'}
            title={isHi ? 'लिंक कॉपी करें' : 'Copy link'}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-[#3E2C66] bg-[#1E1138] hover:border-[#FBBF4A] text-[#D8CCF0] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer font-devanagari"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <Link2 className="w-3.5 h-3.5 text-[#FBBF4A] shrink-0" />
            )}
            <span>{copiedLink ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'लिंक' : 'Link'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
