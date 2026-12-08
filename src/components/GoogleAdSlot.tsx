import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

interface GoogleAdSlotProps {
  slotId?: string;
  label: string;
  placeholderTitle: string;
  placeholderSub: string;
  variant?: 'banner' | 'rectangle';
  className?: string;
}

const ADSENSE_CLIENT_ID = (import.meta.env.VITE_ADSENSE_CLIENT_ID || '').trim();
const ADSENSE_SCRIPT_ID = 'google-adsense-script';

function ensureAdSenseScript(clientId: string): void {
  if (typeof document === 'undefined' || !clientId) return;
  if (document.getElementById(ADSENSE_SCRIPT_ID)) return;

  const script = document.createElement('script');
  script.id = ADSENSE_SCRIPT_ID;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
  document.head.appendChild(script);
}

export function GoogleAdSlot({
  slotId,
  label,
  placeholderTitle,
  placeholderSub,
  variant = 'banner',
  className = '',
}: GoogleAdSlotProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  const cleanSlotId = (slotId || '').trim();
  const isLiveAdConfigured = Boolean(ADSENSE_CLIENT_ID && cleanSlotId);

  useEffect(() => {
    if (!isLiveAdConfigured) return;
    ensureAdSenseScript(ADSENSE_CLIENT_ID);

    if (pushedRef.current) return;
    const el = insRef.current;
    if (!el || el.getAttribute('data-adsbygoogle-status')) return;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense push errors when blocked by browser ad-blockers
    }
  }, [isLiveAdConfigured]);

  const heightClass =
    variant === 'rectangle' ? 'min-h-[180px] sm:min-h-[210px]' : 'min-h-[96px] sm:min-h-[110px]';

  return (
    <aside
      aria-label={label}
      className={`w-full rounded-2xl border border-[#322154]/90 bg-[#140B26]/75 px-3.5 py-3 overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9586B5]">
          {label}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8E7FB0]">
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
          Google Ads
        </span>
      </div>

      {isLiveAdConfigured ? (
        <div className={`w-full ${heightClass} flex items-center justify-center`}>
          <ins
            ref={insRef}
            className="adsbygoogle block w-full"
            data-ad-client={ADSENSE_CLIENT_ID}
            data-ad-slot={cleanSlotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      ) : (
        <div
          className={`w-full ${heightClass} rounded-xl border border-dashed border-[#44316B] bg-[#0E071D]/80 px-4 py-4 flex flex-col items-center justify-center text-center gap-1.5`}
        >
          <p className="text-sm font-semibold text-[#D4C7EC]">{placeholderTitle}</p>
          <p className="text-xs text-[#9586B5] max-w-md">{placeholderSub}</p>
        </div>
      )}
    </aside>
  );
}
