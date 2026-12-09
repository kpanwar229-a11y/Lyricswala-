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

export function arrangeSongsForPdf(songs: Song[]): ArrangedSongBucket[] {
  const buckets: ArrangedSongBucket[] = [];
  for (const raga of PDF_RAGA_ORDER) {
    for (const speed of PDF_SPEED_ORDER) {
      const matched = songs
        .filter((s) => s.ragaGenre === raga && (s.speed || 'Medium') === speed)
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
    const raga = (RAGA_GENRES as readonly string[]).includes(song.ragaGenre)
      ? song.ragaGenre
      : 'Major';
    const speed: SongSpeed = song.speed || 'Medium';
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

export interface ExportCategoryBookOptions {
  category: SongCategory;
  categoryLabel: string;
  songs: Song[];
  receiptId: string;
  buyerName?: string;
  onProgress?: (percent: number) => void;
}

/**
 * Generates an HD Quality (200 DPI A4) print-ready PDF Songbook arranged strictly by:
 *   Major -> Minor -> Sarang
 *   and inside each scale: Fast -> Medium -> Slow
 * Streams each canvas page directly into jsPDF to keep mobile memory usage low even for 100+ songs.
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

  // True 200 DPI A4 canvas (1654 x 2339 px) for razor-sharp HD Hindi Devanagari rendering
  const PAGE_W = 1654;
  const PAGE_H = 2339;
  const MARGIN_X = 116;
  const MARGIN_TOP = 128;
  const MARGIN_BOTTOM = 122;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const arrangedBuckets = arrangeSongsForPdf(songs);
  const summary = getCategoryArrangementSummary(songs);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  let pageNumber = 0;
  let canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize HD PDF renderer.');
  }

  const flushCurrentPage = () => {
    if (pageNumber > 1) {
      pdf.addPage();
    }
    const imgData = canvas.toDataURL('image/jpeg', 0.96);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  };

  const resetPageCanvas = (headerLeft: string, headerRight: string) => {
    pageNumber += 1;

    // Crisp white archival paper background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Top plum + gold dual hairline
    ctx.fillStyle = '#240E47';
    ctx.fillRect(0, 0, PAGE_W, 16);
    ctx.fillStyle = '#D99B26';
    ctx.fillRect(0, 16, PAGE_W, 5);

    if (pageNumber > 1) {
      // Running header
      ctx.font = '600 24px "Outfit", "Noto Sans Devanagari", sans-serif';
      ctx.fillStyle = '#5B4D78';
      ctx.fillText(headerLeft, MARGIN_X, 76);
      const rightW = ctx.measureText(headerRight).width;
      ctx.fillStyle = '#8F5B10';
      ctx.fillText(headerRight, PAGE_W - MARGIN_X - rightW, 76);

      ctx.fillStyle = '#E8E1F5';
      ctx.fillRect(MARGIN_X, 94, CONTENT_W, 2);
    }

    // Running footer
    ctx.fillStyle = '#E8E1F5';
    ctx.fillRect(MARGIN_X, PAGE_H - 86, CONTENT_W, 2);

    ctx.font = '500 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillStyle = '#6B5E86';
    const footerLeft = `My Songs Lyrics  ·  HD Stage Songbook  ·  ${receiptId}`;
    ctx.fillText(footerLeft, MARGIN_X, PAGE_H - 44);

    const pageLabel = `Page ${pageNumber}`;
    const pageW = ctx.measureText(pageLabel).width;
    ctx.fillStyle = '#3B2861';
    ctx.fillText(pageLabel, PAGE_W - MARGIN_X - pageW, PAGE_H - 44);
  };

  // --- PAGE 1: HD COVER PAGE + ARRANGEMENT SUMMARY ---
  resetPageCanvas('', '');
  let y = 175;

  // Brand top tag
  ctx.font = '700 28px "Outfit", sans-serif';
  ctx.fillStyle = '#9A6712';
  ctx.fillText('MY SONGS LYRICS  ·  HD STAGE EDITION', MARGIN_X, y);
  y += 38;

  // Main Cover Card
  const coverH = 540;
  ctx.fillStyle = '#180B30';
  ctx.beginPath();
  ctx.roundRect(MARGIN_X, y, CONTENT_W, coverH, 32);
  ctx.fill();

  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Category Title inside Cover Card
  ctx.font = '700 66px "Outfit", "Noto Sans Devanagari", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  const coverTitle = `${songs.length} ${categoryLabel}`;
  const coverTitleLines = wrapLines(ctx, coverTitle, CONTENT_W - 110);
  let cy = y + 122;
  for (const line of coverTitleLines.slice(0, 2)) {
    ctx.fillText(line, MARGIN_X + 56, cy);
    cy += 80;
  }

  ctx.font = '600 34px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillStyle = '#FBBF4A';
  ctx.fillText('Complete Hindi Lyrics Songbook (HD Print Quality)', MARGIN_X + 56, cy + 16);

  // Scale & Speed Arrangement pill line on cover
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#DDD3F2';
  ctx.fillText(
    'Arranged by Scale: Major · Minor · Sarang   |   Tempo: Fast · Medium · Slow',
    MARGIN_X + 56,
    y + coverH - 112
  );

  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#B8AACF';
  const issuedLine = [
    `Receipt: ${receiptId}`,
    buyerName ? `Issued to: ${buyerName}` : null,
    `Date: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`,
  ]
    .filter(Boolean)
    .join('   ·   ');
  ctx.fillText(issuedLine, MARGIN_X + 56, y + coverH - 54);

  y += coverH + 64;

  // Arrangement Breakdown Cards (Major/Minor/Sarang + Fast/Medium/Slow)
  ctx.font = '700 30px "Outfit", sans-serif';
  ctx.fillStyle = '#1E1138';
  ctx.fillText('Scale & Speed Arrangement Overview', MARGIN_X, y);
  y += 30;

  const boxGap = 24;
  const boxW = Math.floor((CONTENT_W - boxGap * 2) / 3);
  const boxH = 148;

  PDF_RAGA_ORDER.forEach((raga, idx) => {
    const bx = MARGIN_X + idx * (boxW + boxGap);
    ctx.fillStyle = '#F7F3FE';
    ctx.beginPath();
    ctx.roundRect(bx, y, boxW, boxH, 20);
    ctx.fill();
    ctx.strokeStyle = '#DFD3F7';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '700 28px "Outfit", sans-serif';
    ctx.fillStyle = '#5325A8';
    ctx.fillText(raga.toUpperCase(), bx + 28, y + 54);

    ctx.font = '700 42px "Outfit", sans-serif';
    ctx.fillStyle = '#1A112B';
    ctx.fillText(`${summary.byRaga[raga]} Songs`, bx + 28, y + 114);
  });

  y += boxH + 26;

  PDF_SPEED_ORDER.forEach((speed, idx) => {
    const bx = MARGIN_X + idx * (boxW + boxGap);
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.roundRect(bx, y, boxW, 120, 20);
    ctx.fill();
    ctx.strokeStyle = '#F1D48F';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '700 24px "Outfit", sans-serif';
    ctx.fillStyle = '#9A6712';
    ctx.fillText(`${speed.toUpperCase()} TEMPO`, bx + 28, y + 48);

    ctx.font = '700 34px "Outfit", sans-serif';
    ctx.fillStyle = '#1A112B';
    ctx.fillText(`${summary.bySpeed[speed]} Songs`, bx + 28, y + 96);
  });

  y += 168;

  // Compact Song Index on Cover / Overflow Index Pages
  ctx.font = '700 30px "Outfit", sans-serif';
  ctx.fillStyle = '#1E1138';
  ctx.fillText('Song Index (Major · Minor · Sarang  /  Fast · Medium · Slow)', MARGIN_X, y);
  y += 22;
  ctx.fillStyle = '#D99B26';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 3);
  y += 40;

  let indexNum = 0;
  for (const bucket of arrangedBuckets) {
    if (y + 56 > PAGE_H - MARGIN_BOTTOM) {
      flushCurrentPage();
      resetPageCanvas(`${categoryLabel} — Index`, 'Major · Minor · Sarang');
      y = MARGIN_TOP + 20;
    }

    ctx.font = '700 25px "Outfit", sans-serif';
    ctx.fillStyle = '#6D28D9';
    ctx.fillText(
      `${bucket.raga.toUpperCase()}  ·  ${bucket.speed.toUpperCase()}  (${bucket.songs.length})`,
      MARGIN_X,
      y
    );
    y += 38;

    for (const song of bucket.songs) {
      indexNum += 1;
      if (y + 38 > PAGE_H - MARGIN_BOTTOM) {
        flushCurrentPage();
        resetPageCanvas(`${categoryLabel} — Index`, `${bucket.raga} · ${bucket.speed}`);
        y = MARGIN_TOP + 20;
      }

      ctx.font = '500 24px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#241B38';
      const rowText = `${String(indexNum).padStart(2, '0')}.  ${song.title}`;
      const truncated =
        ctx.measureText(rowText).width > CONTENT_W - 220
          ? `${rowText.slice(0, 62)}...`
          : rowText;
      ctx.fillText(truncated, MARGIN_X + 20, y);

      ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#7E6E9E';
      const tag = `${bucket.raga} · ${bucket.speed}`;
      const tagW = ctx.measureText(tag).width;
      ctx.fillText(tag, PAGE_W - MARGIN_X - tagW, y);

      y += 36;
    }
    y += 18;
  }

  flushCurrentPage();
  onProgress?.(18);

  // --- ARRANGED SONG LYRICS PAGES ---
  let globalSongNumber = 0;
  const totalSongs = songs.length;

  for (const bucket of arrangedBuckets) {
    const sectionHeaderLeft = `${categoryLabel}  (${totalSongs} Songs)`;
    const sectionHeaderRight = `${bucket.raga.toUpperCase()} · ${bucket.speed.toUpperCase()}`;

    // Start each (Raga × Speed) group on a fresh page for clean stage binder navigation
    resetPageCanvas(sectionHeaderLeft, sectionHeaderRight);
    y = MARGIN_TOP + 12;

    // Section Divider Banner
    ctx.fillStyle = '#1E0D3D';
    ctx.beginPath();
    ctx.roundRect(MARGIN_X, y, CONTENT_W, 108, 22);
    ctx.fill();
    ctx.strokeStyle = '#D99B26';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '700 38px "Outfit", sans-serif';
    ctx.fillStyle = '#FBBF4A';
    ctx.fillText(
      `${bucket.raga.toUpperCase()}  ·  ${bucket.speed.toUpperCase()}`,
      MARGIN_X + 38,
      y + 66
    );

    const bucketCountLabel = `${bucket.songs.length} ${bucket.songs.length === 1 ? 'Song' : 'Songs'}`;
    ctx.font = '600 28px "Outfit", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    const countW = ctx.measureText(bucketCountLabel).width;
    ctx.fillText(bucketCountLabel, PAGE_W - MARGIN_X - 38 - countW, y + 64);

    y += 146;

    for (const song of bucket.songs) {
      globalSongNumber += 1;

      const lyricsText =
        song.hindiLyrics.trim() || 'Hindi lyrics not added yet for this song.';

      ctx.font = '700 34px "Outfit", "Noto Sans Devanagari", sans-serif';
      const titleLines = wrapLines(
        ctx,
        `${String(globalSongNumber).padStart(2, '0')}.  ${song.title}`,
        CONTENT_W - 220
      );
      const songHeaderH = Math.max(82, 42 + titleLines.length * 44);

      const lyricsFont = '400 31px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
      const lineHeight = 52;
      ctx.font = lyricsFont;
      const lyricsLines = wrapLines(ctx, lyricsText, CONTENT_W - 24);

      // Keep song header together with at least first 3 lyric lines
      const minBlockNeeded = songHeaderH + 26 + Math.min(lyricsLines.length, 3) * lineHeight;
      if (y + minBlockNeeded > PAGE_H - MARGIN_BOTTOM) {
        flushCurrentPage();
        resetPageCanvas(sectionHeaderLeft, sectionHeaderRight);
        y = MARGIN_TOP + 12;
      }

      // Song Title Header Box
      ctx.fillStyle = '#F6F2FD';
      ctx.beginPath();
      ctx.roundRect(MARGIN_X, y, CONTENT_W, songHeaderH, 16);
      ctx.fill();
      ctx.strokeStyle = '#DDD2F5';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left gold accent pill inside song header
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(MARGIN_X, y + 14, 8, songHeaderH - 28);

      ctx.font = '700 34px "Outfit", "Noto Sans Devanagari", sans-serif';
      ctx.fillStyle = '#180D2E';
      let ty = y + 52;
      for (const tLine of titleLines) {
        ctx.fillText(tLine, MARGIN_X + 32, ty);
        ty += 44;
      }

      // Right scale/speed tag
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#6D28D9';
      const metaTag = `${bucket.raga} · ${bucket.speed}`;
      const metaTagW = ctx.measureText(metaTag).width;
      ctx.fillText(metaTag, PAGE_W - MARGIN_X - 28 - metaTagW, y + 50);

      y += songHeaderH + 34;

      // Render HD Hindi Devanagari Lyrics
      ctx.font = lyricsFont;
      ctx.fillStyle = '#1A1426';
      for (const line of lyricsLines) {
        if (y + lineHeight > PAGE_H - MARGIN_BOTTOM) {
          flushCurrentPage();
          resetPageCanvas(sectionHeaderLeft, `${song.title.slice(0, 32)} (cont.)`);
          y = MARGIN_TOP + 24;
          ctx.font = lyricsFont;
          ctx.fillStyle = '#1A1426';
        }
        if (line !== '') {
          ctx.fillText(line, MARGIN_X + 16, y);
        }
        y += line === '' ? Math.round(lineHeight * 0.55) : lineHeight;
      }

      // Clean spacing between songs
      y += 42;
      if (y < PAGE_H - MARGIN_BOTTOM - 80) {
        ctx.fillStyle = '#ECE6F8';
        ctx.fillRect(MARGIN_X, y - 22, CONTENT_W, 2);
      }

      const pct = Math.min(95, 18 + Math.round((globalSongNumber / totalSongs) * 77));
      onProgress?.(pct);

      // Yield briefly every 6 songs so browser UI stays silky smooth on mobile
      if (globalSongNumber % 6 === 0) {
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
    }

    flushCurrentPage();
  }

  // Release canvas memory cleanly
  canvas.width = 0;
  canvas.height = 0;

  onProgress?.(100);
  const fileName = `${songs.length}-${sanitizeFileName(category)}-HD-Songbook.pdf`;
  pdf.save(fileName);
}
