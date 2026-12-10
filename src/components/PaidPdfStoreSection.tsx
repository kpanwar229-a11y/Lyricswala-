import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { AppLanguage, Translations } from '../lib/i18n';
import { copyTextToClipboard } from '../lib/exportSong';
import {
  exportCategoryBookPdf,
  getCategoryArrangementSummary,
} from '../lib/exportCategoryBookPdf';
import { PaymentGatewayMode } from '../types/pdfBundle';
import { Song, SONG_CATEGORIES, SongCategory } from '../types/song';

interface PaidPdfStoreSectionProps {
  lang: AppLanguage;
  t: Translations;
  user: User | null;
  songs: Song[];
  showPlaylistSongs: Song[];
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

interface CreatedOrderResponse {
  orderId: string;
  mode: PaymentGatewayMode;
  amountInr: number;
  amountPaise: number;
  currency: string;
  category: SongCategory;
  songCount: number;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  upiVpa?: string;
  upiPayeeName?: string;
  upiUrl?: string;
  buyerName: string;
  buyerEmail: string;
}

interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: () => void) => void;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
}

const PRICE_INR = 49;

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as RazorpayWindow).Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function isSafeUpiUrl(url: string | undefined): url is string {
  return Boolean(url && /^upi:\/\/pay\?/i.test(url));
}

export function PaidPdfStoreSection({
  lang,
  t,
  user,
  songs,
  showPlaylistSongs,
  onNotify,
}: PaidPdfStoreSectionProps) {
  const isHi = lang === 'hi';
  const [selectedCategory, setSelectedCategory] = useState<'' | SongCategory>('');

  // Payment Gateway modal state
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [order, setOrder] = useState<CreatedOrderResponse | null>(null);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState<'upi' | 'card'>('upi');
  const [upiUtr, setUpiUtr] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfPageProgress, setPdfPageProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [completedReceiptId, setCompletedReceiptId] = useState<string | null>(null);

  // Live song list for every Songs category (updates automatically whenever Admin adds new songs)
  const categorySongsMap = useMemo(() => {
    const map = {} as Record<SongCategory, Song[]>;
    for (const cat of SONG_CATEGORIES) {
      map[cat] = [];
    }
    for (const song of songs) {
      if (song.category !== 'My show playlist' && map[song.category]) {
        map[song.category].push(song);
      }
    }
    map['My show playlist'] = showPlaylistSongs;
    return map;
  }, [songs, showPlaylistSongs]);

  const selectedSongs = selectedCategory ? categorySongsMap[selectedCategory] || [] : [];
  const selectedCount = selectedSongs.length;
  const arrangementSummary = useMemo(
    () => getCategoryArrangementSummary(selectedSongs),
    [selectedSongs]
  );

  const formatCategoryOfferLabel = (cat: SongCategory, count: number): string => {
    const catName = t.categories[cat];
    if (isHi) {
      return `${count} ${catName} पीडीएफ डाउनलोड सिर्फ ₹${PRICE_INR}/- में`;
    }
    return `${count} ${catName} PDF download in just ${PRICE_INR}/- Rs`;
  };

  const closeGateway = () => {
    if (verifying || generatingPdf) return;
    setGatewayOpen(false);
    setOrder(null);
    setGatewayError(null);
    setUpiUtr('');
    setCompletedReceiptId(null);
    setPdfProgress(0);
    setPdfPageProgress(null);
  };

  const triggerHdPdfDownload = async (
    category: SongCategory,
    categorySongs: Song[],
    receiptId: string
  ) => {
    setGeneratingPdf(true);
    setPdfProgress(2);
    setPdfPageProgress({ current: 0, total: categorySongs.length });
    try {
      await exportCategoryBookPdf({
        category,
        categoryLabel: t.categories[category],
        songs: categorySongs,
        receiptId,
        buyerName: user?.displayName || user?.email?.split('@')[0] || undefined,
        onProgress: (pct, currentPage, totalPages) => {
          setPdfProgress(pct);
          if (typeof currentPage === 'number' && typeof totalPages === 'number') {
            setPdfPageProgress({ current: currentPage, total: totalPages });
          }
        },
      });
      setCompletedReceiptId(receiptId);
      onNotify(
        isHi
          ? `भुगतान सफल! ${categorySongs.length} ${t.categories[category]} (${categorySongs.length} पेज · A4 Full UHD PDF) डाउनलोड हो गई।`
          : `Payment successful! ${categorySongs.length} ${category} (${categorySongs.length} Pages · A4 Full UHD PDF) downloaded.`
      );
    } catch {
      setGatewayError(
        isHi
          ? 'Full UHD A4 पीडीएफ बनाने में समस्या आई। कृपया दोबारा प्रयास करें।'
          : 'Could not generate the Full UHD A4 PDF right now. Please try again.'
      );
    } finally {
      setGeneratingPdf(false);
      setPdfPageProgress(null);
    }
  };

  const verifyOrderAndDownload = async (
    activeOrder: CreatedOrderResponse,
    extraPayload: Record<string, string> = {}
  ) => {
    if (!user) return;
    setVerifying(true);
    setGatewayError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          orderId: activeOrder.orderId,
          ...extraPayload,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        receiptId?: string;
        error?: string;
      };
      if (!res.ok || !data.verified || !data.receiptId) {
        throw new Error(
          data.error ||
            (isHi ? 'भुगतान सत्यापित नहीं हो सका।' : 'Could not verify payment.')
        );
      }

      const songsToExport = categorySongsMap[activeOrder.category] || [];
      setVerifying(false);
      await triggerHdPdfDownload(activeOrder.category, songsToExport, data.receiptId);
    } catch (err) {
      setVerifying(false);
      setGatewayError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'भुगतान पूरा नहीं हो सका।'
            : 'Payment verification failed.'
      );
    }
  };

  const handleOpenPaymentGateway = async () => {
    if (!selectedCategory || selectedCount === 0 || !user) return;
    setGatewayOpen(true);
    setCreatingOrder(true);
    setGatewayError(null);
    setOrder(null);
    setCompletedReceiptId(null);
    setUpiUtr('');
    setPdfProgress(0);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          category: selectedCategory,
          songCount: selectedCount,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as CreatedOrderResponse & {
        error?: string;
      };
      if (!res.ok || !data.orderId) {
        throw new Error(
          data.error ||
            (isHi ? 'पेमेंट गेटवे शुरू नहीं हो सका।' : 'Could not start payment gateway.')
        );
      }

      setOrder(data);
      setCreatingOrder(false);

      // If live Razorpay is configured on server, open official Razorpay Checkout immediately
      if (data.mode === 'razorpay' && data.razorpayKeyId && data.razorpayOrderId) {
        const loaded = await loadRazorpayCheckoutScript();
        const RazorpayCtor = (window as RazorpayWindow).Razorpay;
        if (!loaded || !RazorpayCtor) {
          setGatewayError(
            isHi
              ? 'Razorpay चेकआउट लोड नहीं हो सका। कृपया इंटरनेट जांचें।'
              : 'Could not load Razorpay Checkout. Please check your connection.'
          );
          return;
        }
        const rz = new RazorpayCtor({
          key: data.razorpayKeyId,
          amount: data.amountPaise,
          currency: data.currency,
          name: 'My Songs Lyrics',
          description: `${data.songCount} ${data.category} HD PDF Songbook`,
          order_id: data.razorpayOrderId,
          prefill: {
            name: data.buyerName,
            email: data.buyerEmail,
          },
          theme: { color: '#FF3B7F' },
          handler: (response: RazorpaySuccessPayload) => {
            void verifyOrderAndDownload(data, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
          },
        });
        rz.on('payment.failed', () => {
          setGatewayError(
            isHi
              ? 'भुगतान असफल रहा। कृपया दोबारा कोशिश करें।'
              : 'Payment failed or was cancelled. Please try again.'
          );
        });
        rz.open();
      }
    } catch (err) {
      setCreatingOrder(false);
      setGatewayError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'पेमेंट गेटवे से कनेक्ट नहीं हो सका।'
            : 'Could not connect to payment gateway.'
      );
    }
  };

  const handleCopyUpiId = async () => {
    if (!order?.upiVpa) return;
    const ok = await copyTextToClipboard(order.upiVpa);
    if (ok) {
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2200);
    }
  };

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
            className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight font-devanagari"
          >
            {isHi ? 'पेड पीडीएफ सॉन्गबुक्स — ₹49' : 'Paid PDF Songbooks — ₹49'}
          </h2>
          <p className="mt-1 text-sm text-[#B8AACF] font-devanagari">
            {isHi
              ? 'अपनी गाने की कैटेगरी चुनें और A4 पेपर साइज़, Full UHD क्वालिटी में पूरी लिरिक्स (1 गाना = 1 पेज) के साथ पीडीएफ डाउनलोड करें।'
              : 'Select a Songs category and download a Full UHD A4 print-ready PDF with complete lyrics (strictly 1 song per page).'}
          </p>
        </div>

        <p className="text-xs font-semibold text-[#FBBF4A] tabular-nums whitespace-nowrap font-devanagari">
          {isHi
            ? `${SONG_CATEGORIES.length} कैटेगरी · A4 Full UHD · ₹49/-`
            : `${SONG_CATEGORIES.length} Categories · A4 Full UHD · ₹49/-`}
        </p>
      </div>

      {/* Live Songs Category Dropdown (Dynamic counts update automatically as new songs are added) */}
      <div className="space-y-4">
        <div className="relative">
          <label htmlFor="paid-pdf-category-select" className="sr-only">
            {isHi ? 'पेड पीडीएफ के लिए गाने की कैटेगरी चुनें' : 'Select Songs category for Paid PDF'}
          </label>
          <select
            id="paid-pdf-category-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as '' | SongCategory)}
            className="w-full appearance-none min-h-[54px] pl-4 pr-11 py-3 rounded-xl border border-[#3B2B61] bg-[#130C24]/90 text-sm sm:text-base font-semibold text-white focus:outline-none focus:border-[#FBBF4A] transition-colors cursor-pointer font-devanagari"
          >
            <option value="" className="bg-[#160D2B] text-white">
              {isHi
                ? '— पेड पीडीएफ सॉन्गबुक कैटेगरी चुनें (सिर्फ ₹49/-) —'
                : '— Select Songs category for HD PDF (Just ₹49/-) —'}
            </option>
            {SONG_CATEGORIES.map((cat) => {
              const count = (categorySongsMap[cat] || []).length;
              return (
                <option key={cat} value={cat} className="bg-[#160D2B] text-white">
                  {formatCategoryOfferLabel(cat, count)}
                </option>
              );
            })}
          </select>
          <ChevronDown className="w-5 h-5 text-[#B8AACF] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Selected Category Paid HD PDF Card (NO lyrics preview — strictly arrangement summary + ₹49 Download Gateway) */}
        {selectedCategory && (
          <article className="bg-[#160D2B]/95 border border-[#3B2B61] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FBBF4A] font-devanagari">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  {isHi
                    ? `A4 पेपर साइज़ · Full UHD क्वालिटी · ${selectedCount} पेज (1 गाना = 1 पेज)`
                    : `A4 Paper Size · Full UHD 300 DPI · ${selectedCount} Pages (1 Song = 1 Page)`}
                </p>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug font-devanagari">
                  {formatCategoryOfferLabel(selectedCategory, selectedCount)}
                </h3>
              </div>
              <span className="font-display text-2xl font-bold text-[#FBBF4A] tabular-nums shrink-0">
                ₹{PRICE_INR}/-
              </span>
            </div>

            {selectedCount === 0 ? (
              <p className="text-sm text-[#B8AACF] font-devanagari">
                {isHi
                  ? 'इस कैटेगरी में अभी कोई गाना नहीं जोड़ा गया है। जैसे ही गाने जुड़ेंगे, यहाँ उनकी संख्या अपने आप बढ़ जाएगी।'
                  : 'No songs have been added to this category yet. As soon as songs are added, the count updates here automatically.'}
              </p>
            ) : (
              <>
                {/* Scale & Tempo Arrangement Preview (Counts Only — Zero Lyrics Shown) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#100822] border border-[#2D1E4E] p-3.5 space-y-1.5">
                    <p className="text-xs font-bold text-[#FBBF4A] font-devanagari">
                      {isHi ? 'राग के अनुसार व्यवस्था' : 'Arranged by Scale / Raga'}
                    </p>
                    <p className="text-xs sm:text-sm text-[#E5DCF8] font-medium tabular-nums font-devanagari">
                      {t.ragaGenres.Major}: {arrangementSummary.byRaga.Major} ·{' '}
                      {t.ragaGenres.Minor}: {arrangementSummary.byRaga.Minor} ·{' '}
                      {t.ragaGenres.Sarang}: {arrangementSummary.byRaga.Sarang}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#100822] border border-[#2D1E4E] p-3.5 space-y-1.5">
                    <p className="text-xs font-bold text-[#FF85B0] font-devanagari">
                      {isHi ? 'स्पीड के अनुसार व्यवस्था' : 'Arranged by Tempo / Speed'}
                    </p>
                    <p className="text-xs sm:text-sm text-[#E5DCF8] font-medium tabular-nums font-devanagari">
                      {t.speeds.Fast}: {arrangementSummary.bySpeed.Fast} ·{' '}
                      {t.speeds.Medium}: {arrangementSummary.bySpeed.Medium} ·{' '}
                      {t.speeds.Slow}: {arrangementSummary.bySpeed.Slow}
                    </p>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[#291B45] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#B8AACF] font-devanagari">
                    <Lock className="w-3.5 h-3.5 text-[#FBBF4A] shrink-0" />
                    {isHi
                      ? `₹49/- भुगतान के तुरंत बाद ${selectedCount} पेज की A4 Full UHD पीडीएफ (पूरी लिरिक्स सहित) डाउनलोड होगी`
                      : `Instant ${selectedCount}-page A4 Full UHD PDF (complete lyrics) right after ₹49/- payment`}
                  </p>

                  <button
                    type="button"
                    onClick={() => void handleOpenPaymentGateway()}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] active:scale-[0.99] text-white text-sm sm:text-base font-bold transition-all whitespace-nowrap cursor-pointer font-devanagari"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    {isHi
                      ? `Full UHD A4 पीडीएफ डाउनलोड करें — ₹${PRICE_INR}/-`
                      : `Download Full UHD A4 PDF — ₹${PRICE_INR}/-`}
                  </button>
                </div>
              </>
            )}
          </article>
        )}
      </div>

      {/* Payment Gateway Checkout Modal */}
      {gatewayOpen && selectedCategory && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-gateway-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGateway();
          }}
        >
          <div className="w-full sm:max-w-md bg-[#160D2B] border border-[#3E2A66] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden text-white">
            {/* Header */}
            <div className="px-5 pt-4 pb-3.5 bg-[#1C1036] border-b border-[#2E1F4F] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#FBBF4A]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{isHi ? 'सुरक्षित पेमेंट गेटवे' : 'Secure Payment Gateway'}</span>
                </div>
                <h3
                  id="payment-gateway-title"
                  className="mt-1 font-display text-lg font-bold text-white leading-snug font-devanagari"
                >
                  {formatCategoryOfferLabel(selectedCategory, selectedCount)}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeGateway}
                disabled={verifying || generatingPdf}
                aria-label={t.close}
                className="min-h-[42px] min-w-[42px] -mr-2 flex items-center justify-center rounded-xl text-[#B8AACF] hover:text-white hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Order Summary Box */}
              <div className="rounded-xl bg-[#100822] border border-[#2D1E4E] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#A89AC4] font-devanagari">
                    {isHi
                      ? 'मेजर · माइनर · सारंग (तेज़ · मध्यम · धीमा)'
                      : 'Major · Minor · Sarang (Fast · Medium · Slow)'}
                  </p>
                  <p className="text-sm font-bold text-white truncate font-devanagari">
                    {selectedCount} {t.categories[selectedCategory]} · {selectedCount}{' '}
                    {isHi ? 'पेज · A4 Full UHD PDF' : 'Pages · A4 Full UHD PDF'}
                  </p>
                </div>
                <span className="font-display text-2xl font-bold text-[#FBBF4A] tabular-nums shrink-0">
                  ₹{PRICE_INR}/-
                </span>
              </div>

              {gatewayError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FF3B7F]/60 bg-[#FF3B7F]/15 px-3.5 py-2.5 text-xs sm:text-sm text-[#FFD2E2] font-devanagari"
                >
                  {gatewayError}
                </div>
              )}

              {creatingOrder ? (
                <div className="py-8 text-center space-y-2">
                  <div className="w-8 h-8 border-2 border-[#FBBF4A] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm text-[#C8BBE2] font-devanagari">
                    {isHi ? 'पेमेंट गेटवे खुल रहा है...' : 'Opening payment gateway...'}
                  </p>
                </div>
              ) : generatingPdf ? (
                <div className="py-6 space-y-3 text-center">
                  <div className="w-9 h-9 border-2 border-[#FBBF4A] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm font-bold text-white font-devanagari">
                    {isHi
                      ? `Full UHD A4 पीडीएफ तैयार हो रही है... ${pdfProgress}%`
                      : `Generating Full UHD A4 PDF... ${pdfProgress}%`}
                  </p>
                  {pdfPageProgress && pdfPageProgress.total > 0 && (
                    <p className="text-xs text-[#B8AACF] tabular-nums font-devanagari">
                      {isHi
                        ? `पेज ${pdfPageProgress.current} / ${pdfPageProgress.total} (A4 · 300 DPI UHD)`
                        : `Page ${pdfPageProgress.current} / ${pdfPageProgress.total} (A4 · 300 DPI UHD)`}
                    </p>
                  )}
                  <div className="w-full h-2 rounded-full bg-[#100822] overflow-hidden border border-[#2D1E4E]">
                    <div
                      className="h-full bg-[#FBBF4A] transition-all duration-200"
                      style={{ width: `${pdfProgress}%` }}
                    />
                  </div>
                </div>
              ) : completedReceiptId ? (
                <div className="py-4 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-white font-devanagari">
                      {isHi ? 'भुगतान सफल और एचडी पीडीएफ डाउनलोड हो गई!' : 'Payment Verified & HD PDF Downloaded!'}
                    </p>
                    <p className="text-xs text-[#B8AACF] tabular-nums">
                      {isHi ? 'रसीद नंबर:' : 'Receipt:'} {completedReceiptId}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        void triggerHdPdfDownload(
                          selectedCategory,
                          selectedSongs,
                          completedReceiptId
                        )
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      {isHi ? 'फिर से डाउनलोड करें' : 'Download Again'}
                    </button>
                    <button
                      type="button"
                      onClick={closeGateway}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#3E2A66] text-sm font-semibold text-[#D6CBEB] hover:text-white cursor-pointer"
                    >
                      {t.close}
                    </button>
                  </div>
                </div>
              ) : order?.mode === 'razorpay' ? (
                <div className="py-4 text-center space-y-3">
                  <p className="text-sm text-[#D6CBEB] font-devanagari">
                    {isHi
                      ? 'Razorpay विंडो में ₹49/- का भुगतान पूरा करें — भुगतान होते ही एचडी पीडीएफ अपने आप डाउनलोड हो जाएगी।'
                      : 'Complete your ₹49/- payment in the Razorpay popup — your HD PDF downloads automatically right after.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleOpenPaymentGateway()}
                    disabled={verifying}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] text-white text-sm font-bold cursor-pointer"
                  >
                    {verifying
                      ? isHi
                        ? 'भुगतान सत्यापित हो रहा है...'
                        : 'Verifying payment...'
                      : isHi
                        ? 'Razorpay पेमेंट फिर से खोलें (₹49/-)'
                        : 'Reopen Razorpay Checkout (₹49/-)'}
                  </button>
                </div>
              ) : order?.mode === 'upi' ? (
                <div className="space-y-3.5">
                  <div className="rounded-xl bg-[#100822] border border-[#2D1E4E] p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[#FBBF4A] font-devanagari">
                      {isHi ? 'स्टेप 1: UPI से ₹49/- भेजें' : 'Step 1: Pay ₹49/- via UPI'}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white break-all">{order.upiVpa}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopyUpiId()}
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#3E2A66] text-xs font-semibold text-[#FBBF4A] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedUpi ? (isHi ? 'कॉपी हुआ' : 'Copied') : isHi ? 'कॉपी' : 'Copy'}
                      </button>
                    </div>
                    {isSafeUpiUrl(order.upiUrl) && (
                      <a
                        href={order.upiUrl}
                        className="w-full min-h-[44px] mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FBBF4A] hover:bg-[#F3B034] text-[#170C2B] text-sm font-bold transition-colors"
                      >
                        <Smartphone className="w-4 h-4" />
                        {isHi ? 'UPI ऐप (GPay / PhonePe / Paytm) खोलें' : 'Open UPI App (GPay / PhonePe / Paytm)'}
                      </a>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="upi-utr-input" className="block text-xs font-bold text-[#C8BBE2] font-devanagari">
                      {isHi ? 'स्टेप 2: 12 अंकों का UPI UTR / रेफ़रेंस नंबर डालें' : 'Step 2: Enter 12-Digit UPI UTR / Reference Number'}
                    </label>
                    <input
                      id="upi-utr-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      value={upiUtr}
                      onChange={(e) => setUpiUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                      placeholder="123456789012"
                      className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#3B2B61] bg-[#100822] text-base font-semibold text-white tracking-widest focus:outline-none focus:border-[#FBBF4A]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={verifying || upiUtr.length !== 12}
                    onClick={() => void verifyOrderAndDownload(order, { upiUtr })}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] disabled:opacity-50 text-white text-sm font-bold cursor-pointer font-devanagari"
                  >
                    {verifying
                      ? isHi
                        ? 'सत्यापित हो रहा है...'
                        : 'Verifying...'
                      : isHi
                        ? 'भुगतान सत्यापित करें और एचडी पीडीएफ डाउनलोड करें'
                        : 'Verify ₹49/- & Download HD PDF'}
                  </button>
                </div>
              ) : order ? (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPayMethod('upi')}
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        selectedPayMethod === 'upi'
                          ? 'border-[#FBBF4A] bg-[#FBBF4A]/15 text-[#FBBF4A]'
                          : 'border-[#322154] bg-[#100822] text-[#C8BBE2]'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 shrink-0" />
                      UPI / GPay / PhonePe
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPayMethod('card')}
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        selectedPayMethod === 'card'
                          ? 'border-[#FBBF4A] bg-[#FBBF4A]/15 text-[#FBBF4A]'
                          : 'border-[#322154] bg-[#100822] text-[#C8BBE2]'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 shrink-0" />
                      {isHi ? 'डेबिट / क्रेडिट कार्ड' : 'Debit / Credit Card'}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => void verifyOrderAndDownload(order)}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#FF3B7F] hover:bg-[#E62E6E] active:scale-[0.99] disabled:opacity-50 text-white text-sm sm:text-base font-bold transition-all cursor-pointer font-devanagari"
                  >
                    {verifying
                      ? isHi
                        ? 'भुगतान प्रक्रिया में है...'
                        : 'Processing ₹49/- payment...'
                      : isHi
                        ? `₹${PRICE_INR}/- पेमेंट करें और एचडी पीडीएफ डाउनलोड करें`
                        : `Pay ₹${PRICE_INR}/- & Download HD PDF`}
                  </button>

                  <p className="text-[11px] text-[#9B8DB8] text-center leading-relaxed font-devanagari">
                    {isHi
                      ? 'टेस्ट पेमेंट मोड सक्रिय है। लाइव भुगतान के लिए Settings → Secrets में RAZORPAY_KEY_ID व RAZORPAY_KEY_SECRET (या UPI_VPA) जोड़ें।'
                      : 'Test checkout mode is active. Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET (or UPI_VPA) in Settings → Secrets for live billing.'}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
