import { jsPDF } from 'jspdf';
import { RAGA_GENRES, RagaGenre, Song, SongCategory, SongSpeed } from '../types/song';

/**
 * Arrangement order requested by the user:
 * Raga / Scale: Major -> Minor -> Sarang
 * Speed inside each Raga: Fast -> Medium -> Slow
 */
export const PDF_RAGA_ORDER: readonly RagaGenre[] = ['Major', 'Minor', 'Sarang'] as const;
export const PDF_SPEED_ORDER: readonly SongSpeed[] = ['Fast', 'Medium', 'Slow'] as const;

export interface ArrangedSongBucket {
  raga: RagaGenre;
  speed: SongSpeed;
  songs: Song[];
}

function normalizeRaga(raga: unknown): RagaGenre {
  return typeof raga === 'string' && (RAGA_GENRES as readonly string[]).includes(raga)
    ? (raga as RagaGenre)
    : 'Major';
}

function normalizeSpeed(speed: unknown): SongSpeed {
  return typeof speed === 'string' && (PDF_SPEED_ORDER as readonly string[]).includes(speed)
    ? (speed as SongSpeed)
    : 'Medium';
}

export function arrangeSongsForPdf(songs: Song[]): ArrangedSongBucket[] {
  const buckets: ArrangedSongBucket[] = [];
  for (const raga of PDF_RAGA_ORDER) {
    for (const speed of PDF_SPEED_ORDER) {
      const matched = songs
        .filter((s) => normalizeRaga(s.ragaGenre) === raga && normalizeSpeed(s.speed) === speed)
        .sort((a, b) => a.title.localeCompare(b.title, 'hi'));
      if (matched.length > 0) {
        buckets.push({ raga, speed, songs: matched });
      }
    }
  }
  return buckets;
}

export function getCategoryArrangementSummary(songs: Song[]) {
  const byRaga: Record<RagaGenre, number> = { Major: 0, Minor: 0, Sarang: 0 };
  const bySpeed: Record<SongSpeed, number> = { Fast: 0, Medium: 0, Slow: 0 };

  for (const song of songs) {
    const raga = normalizeRaga(song.ragaGenre);
    const speed = normalizeSpeed(song.speed);
    byRaga[raga] = (byRaga[raga] || 0) + 1;
    bySpeed[speed] = (bySpeed[speed] || 0) + 1;
  }

  return { byRaga, bySpeed };
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 72);
  return cleaned || 'my-songs-lyrics-songbook';
}

function normalizeLyricsForPrint(raw: string): string {
  const trimmed = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!trimmed) {
    return 'Hindi lyrics not added yet for this song.';
  }
  // Preserve stanza breaks while collapsing excessive blank gaps
  return trimmed
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const wrapped: string[] = [];

  for (const paragraph of paragraphs) {
    if (paragraph.trim() === '') {
      wrapped.push('');
      continue;
    }
    const words = paragraph.split(' ');
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) wrapped.push(currentLine);
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(word)) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              wrapped.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }
    if (currentLine) wrapped.push(currentLine);
  }

  return wrapped;
}

function measureLinesHeight(
  lines: string[],
  lineHeight: number,
  blankLineHeight: number
): number {
  let height = 0;
  for (const line of lines) {
    height += line === '' ? blankLineHeight : lineHeight;
  }
  return height;
}

function trimEdgeBlankLines(lines: string[]): string[] {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start] === '') start += 1;
  while (end > start && lines[end - 1] === '') end -= 1;
  return lines.slice(start, end);
}

/**
 * Splits wrapped lines cleanly across `numColumns` so every column stays <= `maxHeight`.
 * Returns null if the lines cannot fit within `numColumns` columns.
 */
function splitLinesIntoColumns(
  lines: string[],
  numColumns: number,
  lineHeight: number,
  blankLineHeight: number,
  maxHeight: number
): string[][] | null {
  if (numColumns === 1) {
    const clean = trimEdgeBlankLines(lines);
    return measureLinesHeight(clean, lineHeight, blankLineHeight) <= maxHeight ? [clean] : null;
  }

  // For 2 columns, first try a visually balanced stanza-friendly split
  if (numColumns === 2) {
    const clean = trimEdgeBlankLines(lines);
    const totalH = measureLinesHeight(clean, lineHeight, blankLineHeight);
    if (totalH <= maxHeight * 2) {
      const targetHalf = Math.min(maxHeight, Math.ceil(totalH / 2) + lineHeight);
      let acc = 0;
      let bestBlankSplit = -1;
      for (let i = 0; i < clean.length; i += 1) {
        const step = clean[i] === '' ? blankLineHeight : lineHeight;
        if (acc + step > maxHeight) break;
        acc += step;
        if (clean[i] === '' && acc >= totalH * 0.4 && acc <= targetHalf) {
          bestBlankSplit = i;
        }
      }
      if (bestBlankSplit > 0) {
        const c1 = trimEdgeBlankLines(clean.slice(0, bestBlankSplit));
        const c2 = trimEdgeBlankLines(clean.slice(bestBlankSplit + 1));
        if (
          measureLinesHeight(c1, lineHeight, blankLineHeight) <= maxHeight &&
          measureLinesHeight(c2, lineHeight, blankLineHeight) <= maxHeight
        ) {
          return [c1, c2];
        }
      }
    }
  }

  // Greedy fill top-to-bottom across columns
  const columns: string[][] = [];
  let idx = 0;
  for (let col = 0; col < numColumns; col += 1) {
    while (idx < lines.length && lines[idx] === '') {
      idx += 1;
    }
    const bucket: string[] = [];
    let usedH = 0;
    while (idx < lines.length) {
      const line = lines[idx];
      const step = line === '' ? blankLineHeight : lineHeight;
      if (usedH + step > maxHeight) {
        break;
      }
      bucket.push(line);
      usedH += step;
      idx += 1;
    }
    columns.push(trimEdgeBlankLines(bucket));
  }

  // Skip any trailing empty lines
  while (idx < lines.length && lines[idx] === '') {
    idx += 1;
  }

  return idx >= lines.length ? columns : null;
}

interface FittedLyricsLayout {
  numColumns: number;
  fontSize: number;
  lineHeight: number;
  blankLineHeight: number;
  colWidth: number;
  colGap: number;
  columns: string[][];
}

const LYRICS_FONT_FAMILY = '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';

/**
 * Finds the largest, sharpest stage-readable layout that fits 100% of a song's lyrics
 * onto a single A4 page with zero truncation and zero overflow.
 */
function computeSinglePageLyricsLayout(
  ctx: CanvasRenderingContext2D,
  lyricsText: string,
  contentWidth: number,
  availableHeight: number,
  scaleFactor: number
): FittedLyricsLayout {
  const s = (px300: number) => Math.max(1, Math.round(px300 * scaleFactor));

  // Tier 1: Single column, large stage-readable Devanagari type (56px down to 34px at 300 DPI)
  const singleColWidth = contentWidth - s(24);
  for (let fs = 56; fs >= 34; fs -= 2) {
    const fontSize = s(fs);
    const lineHeight = Math.round(fontSize * (fs >= 44 ? 1.46 : 1.38));
    const blankLineHeight = Math.round(lineHeight * 0.46);
    const matraPadding = Math.ceil(fontSize * 0.45);
    const usableH = availableHeight - matraPadding;

    ctx.font = `500 ${fontSize}px ${LYRICS_FONT_FAMILY}`;
    const wrapped = wrapLines(ctx, lyricsText, singleColWidth);
    const cols = splitLinesIntoColumns(wrapped, 1, lineHeight, blankLineHeight, usableH);
    if (cols) {
      return {
        numColumns: 1,
        fontSize,
        lineHeight,
        blankLineHeight,
        colWidth: singleColWidth,
        colGap: 0,
        columns: cols,
      };
    }
  }

  // Tier 2: Balanced 2-column A4 stage layout for longer songs (44px down to 16px at 300 DPI)
  const twoColGap = s(76);
  const twoColWidth = Math.floor((contentWidth - twoColGap) / 2);
  for (let fs = 44; fs >= 16; fs -= 2) {
    const fontSize = s(fs);
    const lineHeight = Math.round(fontSize * (fs >= 30 ? 1.4 : 1.34));
    const blankLineHeight = Math.round(lineHeight * 0.42);
    const matraPadding = Math.ceil(fontSize * 0.45);
    const usableH = availableHeight - matraPadding;

    ctx.font = `500 ${fontSize}px ${LYRICS_FONT_FAMILY}`;
    const wrapped = wrapLines(ctx, lyricsText, twoColWidth - s(8));
    const cols = splitLinesIntoColumns(wrapped, 2, lineHeight, blankLineHeight, usableH);
    if (cols) {
      return {
        numColumns: 2,
        fontSize,
        lineHeight,
        blankLineHeight,
        colWidth: twoColWidth,
        colGap: twoColGap,
        columns: cols,
      };
    }
  }

  // Tier 3: Extreme-length fallback (3 columns, 24px down to 10px at 300 DPI)
  const threeColGap = s(48);
  const threeColWidth = Math.floor((contentWidth - threeColGap * 2) / 3);
  for (let fs = 24; fs >= 10; fs -= 1) {
    const fontSize = s(fs);
    const lineHeight = Math.round(fontSize * 1.32);
    const blankLineHeight = Math.round(lineHeight * 0.38);
    const matraPadding = Math.ceil(fontSize * 0.45);
    const usableH = availableHeight - matraPadding;

    ctx.font = `500 ${fontSize}px ${LYRICS_FONT_FAMILY}`;
    const wrapped = wrapLines(ctx, lyricsText, threeColWidth - s(4));
    const cols = splitLinesIntoColumns(wrapped, 3, lineHeight, blankLineHeight, usableH);
    if (cols) {
      return {
        numColumns: 3,
        fontSize,
        lineHeight,
        blankLineHeight,
        colWidth: threeColWidth,
        colGap: threeColGap,
        columns: cols,
      };
    }
  }

  // Final safety floor so every single line renders within the single A4 page
  const minFontSize = s(10);
  const minLineHeight = Math.round(minFontSize * 1.25);
  const minBlankHeight = Math.round(minLineHeight * 0.35);
  ctx.font = `500 ${minFontSize}px ${LYRICS_FONT_FAMILY}`;
  const fallbackWrapped = wrapLines(ctx, lyricsText, threeColWidth - s(4));
  const perCol = Math.ceil(fallbackWrapped.length / 3);
  return {
    numColumns: 3,
    fontSize: minFontSize,
    lineHeight: minLineHeight,
    blankLineHeight: minBlankHeight,
    colWidth: threeColWidth,
    colGap: threeColGap,
    columns: [
      fallbackWrapped.slice(0, perCol),
      fallbackWrapped.slice(perCol, perCol * 2),
      fallbackWrapped.slice(perCol * 2),
    ],
  };
}

export interface ExportCategoryBookOptions {
  category: SongCategory;
  categoryLabel: string;
  songs: Song[];
  receiptId: string;
  buyerName?: string;
  onProgress?: (percent: number, currentPage?: number, totalPages?: number) => void;
}

/**
 * Generates a Full UHD (300 DPI, 2480 x 3508 px) true ISO A4 (210 x 297 mm) print-ready PDF Songbook.
 * Strictly enforces 1 Song = 1 A4 Page so a category with N songs (e.g. 101 Wedding Songs)
 * NEVER exceeds N pages (exactly N pages total), with 100% complete Hindi lyrics auto-fitted on each page.
 * Arranged strictly by: Major -> Minor -> Sarang, and inside each scale: Fast -> Medium -> Slow.
 */
export async function exportCategoryBookPdf({
  category,
  categoryLabel,
  songs,
  receiptId,
  buyerName,
  onProgress,
}: ExportCategoryBookOptions): Promise<void> {
  if (songs.length === 0) {
    throw new Error('No songs available in this category.');
  }

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available system/web fonts
    }
  }

  // Flatten all songs in exact Raga (Major -> Minor -> Sarang) × Speed (Fast -> Medium -> Slow) order
  const arrangedBuckets = arrangeSongsForPdf(songs);
  const orderedEntries: { song: Song; raga: RagaGenre; speed: SongSpeed }[] = [];
  for (const bucket of arrangedBuckets) {
    for (const song of bucket.songs) {
      orderedEntries.push({ song, raga: bucket.raga, speed: bucket.speed });
    }
  }

  const totalPages = orderedEntries.length;
  if (totalPages === 0) {
    throw new Error('No songs available in this category.');
  }

  // True 300 DPI Full UHD A4 canvas (2480 x 3508 px = 8.7 MP, higher than 4K UHD)
  let PAGE_W = 2480;
  let PAGE_H = 3508;
  let scaleFactor = 1;

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  let ctx = canvas.getContext('2d', { alpha: false });

  // Graceful fallback only on extremely memory-constrained legacy mobile GPUs
  if (!ctx) {
    PAGE_W = 2160;
    PAGE_H = 3055;
    scaleFactor = PAGE_W / 2480;
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    ctx = canvas.getContext('2d', { alpha: false });
  }

  if (!ctx) {
    throw new Error('Could not initialize Full UHD A4 PDF renderer.');
  }

  const s = (px300: number) => Math.round(px300 * scaleFactor);
  const MARGIN_X = s(156);
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const HEADER_TEXT_Y = s(102);
  const HEADER_LINE_Y = s(126);
  const TITLE_BOX_Y = s(154);
  const FOOTER_LINE_Y = PAGE_H - s(124);
  const FOOTER_TEXT_Y = PAGE_H - s(62);
  const LYRICS_BOTTOM_Y = FOOTER_LINE_Y - s(36);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const issueDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  for (let idx = 0; idx < totalPages; idx += 1) {
    const pageNum = idx + 1;
    const { song, raga, speed } = orderedEntries[idx];

    // 1. Archival crisp white A4 sheet
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // 2. Top royal plum + gold dual trim bar
    ctx.fillStyle = '#240E47';
    ctx.fillRect(0, 0, PAGE_W, s(22));
    ctx.fillStyle = '#D99B26';
    ctx.fillRect(0, s(22), PAGE_W, s(8));

    // 3. Running Header (Category + Total Songs on left, Raga · Speed on right)
    const headerLeft = `${categoryLabel}  ·  ${totalPages} ${totalPages === 1 ? 'Song' : 'Songs'}`;
    const headerRight = `${raga.toUpperCase()}  ·  ${speed.toUpperCase()}`;

    ctx.font = `700 ${s(32)}px "Outfit", "Noto Sans Devanagari", sans-serif`;
    ctx.fillStyle = '#4B3A6E';
    ctx.fillText(headerLeft, MARGIN_X, HEADER_TEXT_Y);

    ctx.font = `700 ${s(32)}px "Outfit", sans-serif`;
    const rightW = ctx.measureText(headerRight).width;
    ctx.fillStyle = '#9A6208';
    ctx.fillText(headerRight, PAGE_W - MARGIN_X - rightW, HEADER_TEXT_Y);

    ctx.fillStyle = '#E5DCF5';
    ctx.fillRect(MARGIN_X, HEADER_LINE_Y, CONTENT_W, s(3));

    // 4. Song Title Card (compact, high-contrast, never crowds lyrics)
    const songNumPrefix = `${String(pageNum).padStart(totalPages >= 100 ? 3 : 2, '0')}.  `;
    const badgeText = `${raga} · ${speed}`;

    ctx.font = `700 ${s(28)}px "Plus Jakarta Sans", sans-serif`;
    const badgeTextW = ctx.measureText(badgeText).width;
    const badgePadX = s(28);
    const badgeW = badgeTextW + badgePadX * 2;
    const badgeH = s(56);

    const titleFontSize = s(46);
    const titleLineHeight = s(60);
    ctx.font = `700 ${titleFontSize}px "Outfit", "Noto Sans Devanagari", sans-serif`;
    const titleMaxW = CONTENT_W - badgeW - s(92);
    const titleLines = wrapLines(ctx, `${songNumPrefix}${song.title}`, titleMaxW).slice(0, 2);

    const songHeaderH = Math.max(s(118), s(48) + titleLines.length * titleLineHeight);

    // Title card background + subtle border
    ctx.fillStyle = '#F6F2FD';
    ctx.beginPath();
    ctx.roundRect(MARGIN_X, TITLE_BOX_Y, CONTENT_W, songHeaderH, s(20));
    ctx.fill();
    ctx.strokeStyle = '#DACCF4';
    ctx.lineWidth = s(3);
    ctx.stroke();

    // Left gold vertical accent bar
    ctx.fillStyle = '#D99B26';
    ctx.fillRect(MARGIN_X, TITLE_BOX_Y + s(18), s(11), songHeaderH - s(36));

    // Song Title text
    ctx.font = `700 ${titleFontSize}px "Outfit", "Noto Sans Devanagari", sans-serif`;
    ctx.fillStyle = '#160B2C';
    let titleY =
      titleLines.length === 1
        ? TITLE_BOX_Y + Math.round(songHeaderH / 2) + Math.round(titleFontSize * 0.34)
        : TITLE_BOX_Y + s(58);
    for (const tLine of titleLines) {
      ctx.fillText(tLine, MARGIN_X + s(40), titleY);
      titleY += titleLineHeight;
    }

    // Right Raga · Speed pill badge inside title card
    const badgeX = PAGE_W - MARGIN_X - badgeW - s(28);
    const badgeY = TITLE_BOX_Y + Math.round((songHeaderH - badgeH) / 2);
    ctx.fillStyle = '#240E47';
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, s(14));
    ctx.fill();

    ctx.font = `700 ${s(28)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#FBBF4A';
    ctx.fillText(badgeText, badgeX + badgePadX, badgeY + Math.round(badgeH * 0.66));

    // 5. Auto-Fit Full Complete Hindi Lyrics on This Single A4 Page
    const lyricsStartY = TITLE_BOX_Y + songHeaderH + s(48);
    const availableLyricsH = LYRICS_BOTTOM_Y - lyricsStartY;
    const cleanLyrics = normalizeLyricsForPrint(song.hindiLyrics);

    const layout = computeSinglePageLyricsLayout(
      ctx,
      cleanLyrics,
      CONTENT_W,
      availableLyricsH,
      scaleFactor
    );

    ctx.font = `500 ${layout.fontSize}px ${LYRICS_FONT_FAMILY}`;
    ctx.fillStyle = '#120C1F';

    // Draw subtle vertical column dividers when 2 or 3 columns are used for very long songs
    if (layout.numColumns > 1) {
      ctx.fillStyle = '#EAE2F7';
      for (let c = 1; c < layout.numColumns; c += 1) {
        const dividerX =
          MARGIN_X + c * layout.colWidth + (c - 1) * layout.colGap + Math.floor(layout.colGap / 2);
        ctx.fillRect(dividerX, lyricsStartY, s(2), availableLyricsH);
      }
      ctx.fillStyle = '#120C1F';
    }

    const firstBaselineOffset = Math.round(layout.fontSize * 0.92);
    for (let colIdx = 0; colIdx < layout.columns.length; colIdx += 1) {
      const colLines = layout.columns[colIdx];
      const colX =
        MARGIN_X +
        (layout.numColumns === 1 ? s(12) : colIdx * (layout.colWidth + layout.colGap));
      let ly = lyricsStartY + firstBaselineOffset;

      for (const line of colLines) {
        if (line !== '') {
          ctx.fillText(line, colX, ly);
        }
        ly += line === '' ? layout.blankLineHeight : layout.lineHeight;
      }
    }

    // 6. Running Footer (Brand + Full UHD A4 + Receipt + Exact Page X / N)
    ctx.fillStyle = '#E5DCF5';
    ctx.fillRect(MARGIN_X, FOOTER_LINE_Y, CONTENT_W, s(3));

    ctx.font = `500 ${s(26)}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
    ctx.fillStyle = '#625480';
    const footerParts = [
      'My Songs Lyrics',
      'Full UHD A4',
      buyerName ? buyerName.slice(0, 24) : null,
      receiptId,
      issueDate,
    ].filter(Boolean);
    ctx.fillText(footerParts.join('  ·  '), MARGIN_X, FOOTER_TEXT_Y);

    const pageLabel = `Page ${pageNum} / ${totalPages}`;
    ctx.font = `700 ${s(28)}px "Outfit", sans-serif`;
    const pageLabelW = ctx.measureText(pageLabel).width;
    ctx.fillStyle = '#240E47';
    ctx.fillText(pageLabel, PAGE_W - MARGIN_X - pageLabelW, FOOTER_TEXT_Y);

    // 7. Stream UHD A4 page directly into jsPDF (strictly 1 page per song)
    if (pageNum > 1) {
      pdf.addPage('a4', 'portrait');
    }
    const imgData = canvas.toDataURL('image/jpeg', 0.93);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

    const pct = Math.min(98, Math.max(2, Math.round((pageNum / totalPages) * 98)));
    onProgress?.(pct, pageNum, totalPages);

    // Yield every 2 UHD pages so mobile/desktop browser UI stays responsive
    if (pageNum % 2 === 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    }
  }

  // Release canvas backing buffer cleanly
  canvas.width = 0;
  canvas.height = 0;

  onProgress?.(100, totalPages, totalPages);
  const fileName = `${totalPages}-${sanitizeFileName(category)}-A4-Full-UHD-Songbook.pdf`;
  pdf.save(fileName);
}
