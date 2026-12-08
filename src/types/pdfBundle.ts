export type SongTempo = 'Slow' | 'Medium' | 'Fast';

export const SONG_TEMPOS: readonly SongTempo[] = ['Slow', 'Medium', 'Fast'] as const;

export type PdfBundleId =
  | 'jain-bhakti-30'
  | 'mayra-songs-30'
  | 'band-party-50'
  | 'marwadi-bhajan-30'
  | 'khatushyam-bhajan-30'
  | 'musical-phere-30'
  | 'rajasthani-mehfil-30';

export type PdfBundleStatus = 'coming_soon';

export interface PdfBundleSummary {
  id: PdfBundleId;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  totalSongs: number;
  priceInr: number;
  status: PdfBundleStatus;
}

export type PaymentGatewayMode = 'razorpay' | 'upi' | 'test';
