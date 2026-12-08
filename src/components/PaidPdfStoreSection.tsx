import { useEffect, useState } from 'react';
import { ChevronDown, Clock } from 'lucide-react';
import { PdfBundleSummary } from '../types/pdfBundle';
import { AppLanguage } from '../lib/i18n';

interface PaidPdfStoreSectionProps {
  lang: AppLanguage;
}

export function PaidPdfStoreSection({ lang }: PaidPdfStoreSectionProps) {
  const [bundles, setBundles] = useState<PdfBundleSummary[]>([]);
  const [selectedBundleId, setSelectedBundleId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const isHi = lang === 'hi';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);

    fetch('/api/pdf-bundles')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch PDF collections');
        return res.json() as Promise<{ bundles: PdfBundleSummary[] }>;
      })
      .then((data) => {
        if (!active) return;
        setBundles(data.bundles || []);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedBundle = bundles.find((b) => b.id === selectedBundleId) ?? null;

  return (
    <section
      id="paid-pdf-store"
      aria-labelledby="paid-pdf-store-heading"
      className="mt-10 pt-8 border-t border-[#2E1E50]/90 space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="paid-pdf-store-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight"
          >
            {isHi ? 'प्रीमियम PDF सॉन्गबुक्स — ₹49' : 'Paid PDF Songbooks — ₹49'}
          </h2>
          <p className="mt-1 text-sm text-[#B8AACF]">
            {isHi
              ? 'हर कैटेगरी में Slow, Medium और Fast अनुसार PDF सॉन्गबुक्स जल्द उपलब्ध होंगी।'
              : 'Category-wise (Slow, Medium & Fast) PDF songbooks — coming soon.'}
          </p>
        </div>

        <p className="text-xs font-semibold text-[#FBBF4A] tabular-nums whitespace-nowrap">
          {isHi ? '7 कैटेगरी · ₹49 / PDF · Coming Soon' : '7 Categories · ₹49 / PDF · Coming Soon'}
        </p>
      </div>

      {/* Loading / Error / Dropdown Selector */}
      {loading ? (
        <div className="h-[52px] w-full rounded-xl bg-[#160D2B] border border-[#322154] animate-pulse" />
      ) : loadError ? (
        <div className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 text-center">
          <p className="text-sm text-[#D6CBEB]">
            {isHi
              ? 'PDF सूची अभी लोड नहीं हो सकी। कृपया पेज रीफ्रेश करें।'
              : 'Could not load Paid PDF categories right now. Please refresh the page.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <label htmlFor="paid-pdf-category-select" className="sr-only">
              {isHi ? 'PDF सॉन्गबुक कैटेगरी चुनें' : 'Select Paid PDF Songbook Category'}
            </label>
            <select
              id="paid-pdf-category-select"
              value={selectedBundleId}
              onChange={(e) => setSelectedBundleId(e.target.value)}
              className="w-full appearance-none min-h-[52px] pl-4 pr-11 py-3 rounded-xl border border-[#3B2B61] bg-[#130C24]/90 text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer"
            >
              <option value="" className="bg-[#160D2B] text-white">
                {isHi
                  ? '-- PDF सॉन्गबुक कैटेगरी चुनें (7 कैटेगरी) --'
                  : '-- Select Paid PDF Category (7 Categories) --'}
              </option>
              {bundles.map((bundle) => {
                const label = isHi ? bundle.titleHi : bundle.titleEn;
                return (
                  <option key={bundle.id} value={bundle.id} className="bg-[#160D2B] text-white">
                    {label} — ₹{bundle.priceInr} (Coming Soon)
                  </option>
                );
              })}
            </select>
            <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {selectedBundle && (
            <article className="bg-[#160D2B] border border-[#322154] rounded-2xl p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug font-devanagari">
                      {isHi ? selectedBundle.titleHi : selectedBundle.titleEn}
                    </h3>
                    <p className="text-xs text-[#9B8DB8] mt-0.5 truncate">
                      {isHi ? selectedBundle.titleEn : selectedBundle.titleHi}
                    </p>
                  </div>
                  <span className="font-display text-xl font-bold text-[#FBBF4A] tabular-nums shrink-0">
                    ₹{selectedBundle.priceInr}
                  </span>
                </div>

                <p className="text-xs font-semibold text-[#D6CBEB] tabular-nums">
                  {selectedBundle.totalSongs} {isHi ? 'गाने' : 'Songs'} · Slow · Medium · Fast
                </p>

                <p className="text-xs sm:text-sm text-[#A99BC4] leading-relaxed">
                  {isHi ? selectedBundle.descriptionHi : selectedBundle.descriptionEn}
                </p>
              </div>

              <div className="pt-3.5 border-t border-[#291B45] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#9B8DB8] tabular-nums">
                  {isHi ? 'कीमत: ₹49/-' : 'Price: ₹49/-'}
                </span>
                <span className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#22143E] border border-[#3E2A66] text-xs font-bold text-[#FBBF4A] whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {isHi ? 'Coming Soon (जल्द आ रहा है)' : 'Coming Soon'}
                </span>
              </div>
            </article>
          )}
        </div>
      )}
    </section>
  );
}
