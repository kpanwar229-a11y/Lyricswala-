import type { PdfBundleId, PdfBundleSummary } from '../../src/types/pdfBundle.ts';
import { PDF_BUNDLE_SLOTS } from '../../src/data/paidPdfBundles.ts';

export { PDF_BUNDLE_SLOTS };

export const ALLOWED_BUNDLE_ID_SET = new Set<string>(PDF_BUNDLE_SLOTS.map((b) => b.id));

export function isValidBundleId(value: unknown): value is PdfBundleId {
  return typeof value === 'string' && ALLOWED_BUNDLE_ID_SET.has(value);
}

export function getPublicBundleSummaries(): PdfBundleSummary[] {
  return [...PDF_BUNDLE_SLOTS];
}
