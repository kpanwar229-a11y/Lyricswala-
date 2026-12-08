import type { PdfBundleId, PdfBundleSummary } from '../../src/types/pdfBundle.ts';

export const PDF_BUNDLE_SLOTS: readonly PdfBundleSummary[] = [
  {
    id: 'jain-bhakti-30',
    titleEn: '30 Jain Bhakti Songs PDF',
    titleHi: '30 जैन भक्ति गीत PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Jain Bhakti PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 30 जैन भक्ति गीत PDF — जल्द आ रहा है।',
    totalSongs: 30,
    priceInr: 49,
    status: 'coming_soon',
  },
  {
    id: 'mayra-songs-30',
    titleEn: '30 Mayra Songs PDF',
    titleHi: '30 मायरा सॉन्ग्स PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Mayra Songs PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 30 मायरा सॉन्ग्स PDF — जल्द आ रहा है।',
    totalSongs: 30,
    priceInr: 49,
    status: 'coming_soon',
  },
  {
    id: 'band-party-50',
    titleEn: '50 Band Party Songs PDF',
    titleHi: '50 बैंड पार्टी सॉन्ग्स PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Band Party Songs PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 50 बैंड पार्टी सॉन्ग्स PDF — जल्द आ रहा है।',
    totalSongs: 50,
    priceInr: 49,
    status: 'coming_soon',
  },
  {
    id: 'marwadi-bhajan-30',
    titleEn: '30 Marwadi Bhajan PDF',
    titleHi: '30 मारवाड़ी भजन PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Marwadi Bhajan PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 30 मारवाड़ी भजन PDF — जल्द आ रहा है।',
    totalSongs: 30,
    priceInr: 49,
    status: 'coming_soon',
  },
  {
    id: 'khatushyam-bhajan-30',
    titleEn: '30 Khatu Shyam Bhajan PDF',
    titleHi: '30 खाटू श्याम भजन PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Khatu Shyam Bhajan PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 30 खाटू श्याम भजन PDF — जल्द आ रहा है।',
    totalSongs: 30,
    priceInr: 49,
    status: 'coming_soon',
  },
  {
    id: 'musical-phere-30',
    titleEn: '30 Musical Phere Songs PDF',
    titleHi: '30 म्यूज़िकल फेरे सॉन्ग्स PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Musical Phere Songs PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 30 म्यूज़िकल फेरे सॉन्ग्स PDF — जल्द आ रहा है।',
    totalSongs: 30,
    priceInr: 49,
    status: 'coming_soon',
  },
  {
    id: 'rajasthani-mehfil-30',
    titleEn: '30 Rajasthani Mehfil Songs PDF',
    titleHi: '30 राजस्थानी महफ़िल सॉन्ग्स PDF',
    descriptionEn: 'Category-wise (Slow, Medium & Fast) Rajasthani Mehfil Songs PDF — coming soon.',
    descriptionHi: 'Slow, Medium और Fast कैटेगरी के साथ 30 राजस्थानी महफ़िल सॉन्ग्स PDF — जल्द आ रहा है।',
    totalSongs: 30,
    priceInr: 49,
    status: 'coming_soon',
  },
] as const;

export const ALLOWED_BUNDLE_ID_SET = new Set<string>(PDF_BUNDLE_SLOTS.map((b) => b.id));

export function isValidBundleId(value: unknown): value is PdfBundleId {
  return typeof value === 'string' && ALLOWED_BUNDLE_ID_SET.has(value);
}

export function getPublicBundleSummaries(): PdfBundleSummary[] {
  return [...PDF_BUNDLE_SLOTS];
}
