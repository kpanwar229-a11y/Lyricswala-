import { jsPDF } from 'jspdf';
import { Song } from '../types/song';

function sanitizeFileName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 64);
  return cleaned || 'my-song-lyrics';
}

export function formatSongAsText(
  song: Song,
  section: 'all' | 'hindi' | 'english' | 'notes' = 'all'
): string {
  if (section === 'hindi') {
    return `${song.title}${song.singer ? ` — ${song.singer}` : ''}\n\n${song.hindiLyrics || '(No Hindi lyrics added)'}`;
  }
  if (section === 'english') {
    return `${song.title}${song.singer ? ` — ${song.singer}` : ''}\n\n${song.englishLyrics || '(No English lyrics added)'}`;
  }
  if (section === 'notes') {
    return `${song.title}${song.singer ? ` — ${song.singer}` : ''}\n\n${song.musicalNotes || '(No musical notes added)'}`;
  }

  const lines: string[] = [
    song.title,
    '='.repeat(Math.min(Math.max(song.title.length, 16), 56)),
    `Singer: ${song.singer || 'Unknown Artist'}`,
    `Category: ${song.category}`,
    '',
  ];

  if (song.hindiLyrics.trim()) {
    lines.push('--- HINDI LYRICS ---', song.hindiLyrics.trim(), '');
  }
  if (song.englishLyrics.trim()) {
    lines.push('--- ENGLISH LYRICS ---', song.englishLyrics.trim(), '');
  }
  if (song.musicalNotes.trim()) {
    lines.push('--- MUSICAL NOTES ---', song.musicalNotes.trim(), '');
  }

  lines.push('Saved with My Songs Lyrics');
  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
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
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function exportSongAsTxt(song: Song): void {
  const content = formatSongAsText(song, 'all');
  // Prepend UTF-8 BOM so Hindi Devanagari displays cleanly across Android & Windows viewers
  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFileName(song.title)}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface RenderBlock {
  type: 'heading' | 'body' | 'mono' | 'spacer';
  text?: string;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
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
        if (currentLine) {
          wrapped.push(currentLine);
        }
        // Handle single very long words without spaces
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
    if (currentLine) {
      wrapped.push(currentLine);
    }
  }

  return wrapped;
}

/**
 * Exports a crisp, multi-page A4 PDF using high-DPI Canvas rendering so
 * Hindi Devanagari ligatures, English lyrics, and monospace Musical Notes
 * render identically to the browser without missing-glyph boxes.
 */
export async function exportSongAsPdf(song: Song): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available system/web fonts
    }
  }

  // A4 at ~150 DPI (1240 x 1754 px) gives crisp print readability and quick mobile export
  const PAGE_W = 1240;
  const PAGE_H = 1754;
  const MARGIN_X = 92;
  const MARGIN_TOP = 92;
  const MARGIN_BOTTOM = 96;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const pages: HTMLCanvasElement[] = [];

  const createPage = (pageIndex: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; y: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize canvas for PDF export.');
    }

    // Crisp white paper background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Top subtle purple brand hairline accent
    ctx.fillStyle = '#6D28D9';
    ctx.fillRect(0, 0, PAGE_W, 10);

    // Subtle footer
    ctx.fillStyle = '#E9E3F5';
    ctx.fillRect(MARGIN_X, PAGE_H - 64, CONTENT_W, 1);
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#7C6F96';
    ctx.fillText('My Songs Lyrics', MARGIN_X, PAGE_H - 34);
    const pageLabel = `Page ${pageIndex + 1}`;
    const labelWidth = ctx.measureText(pageLabel).width;
    ctx.fillText(pageLabel, PAGE_W - MARGIN_X - labelWidth, PAGE_H - 34);

    let y = MARGIN_TOP;

    if (pageIndex === 0) {
      // Song Header Card Banner (clean lavender tint, no heavy borders)
      ctx.font = '700 44px "Outfit", "Noto Sans Devanagari", sans-serif';
      const titleLines = wrapTextLines(ctx, song.title, CONTENT_W - 48);
      const headerHeight = 96 + titleLines.length * 54;

      ctx.fillStyle = '#F7F4FD';
      ctx.beginPath();
      ctx.roundRect(MARGIN_X, y, CONTENT_W, headerHeight, 20);
      ctx.fill();

      ctx.strokeStyle = '#E6DCF8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      let innerY = y + 54;
      ctx.fillStyle = '#1A132B';
      for (const line of titleLines) {
        ctx.fillText(line, MARGIN_X + 28, innerY);
        innerY += 54;
      }

      // Metadata line (unboxed, typographic dot separator)
      ctx.font = '500 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
      ctx.fillStyle = '#5D5275';
      const meta = [
        song.singer ? `Singer: ${song.singer}` : 'Singer: Unspecified',
        song.category,
        song.isFavourite ? 'Favourite' : null,
      ]
        .filter(Boolean)
        .join('  ·  ');
      ctx.fillText(meta, MARGIN_X + 28, innerY + 12);

      y += headerHeight + 48;
    } else {
      ctx.font = '600 20px "Outfit", "Noto Sans Devanagari", sans-serif';
      ctx.fillStyle = '#5D5275';
      ctx.fillText(`${song.title} (continued)`, MARGIN_X, y);
      y += 42;
    }

    pages.push(canvas);
    return { canvas, ctx, y };
  };

  // Build ordered render blocks
  const blocks: RenderBlock[] = [];
  if (song.hindiLyrics.trim()) {
    blocks.push({ type: 'heading', text: 'Hindi Lyrics' });
    blocks.push({ type: 'body', text: song.hindiLyrics.trim() });
    blocks.push({ type: 'spacer' });
  }
  if (song.englishLyrics.trim()) {
    blocks.push({ type: 'heading', text: 'English Lyrics' });
    blocks.push({ type: 'body', text: song.englishLyrics.trim() });
    blocks.push({ type: 'spacer' });
  }
  if (song.musicalNotes.trim()) {
    blocks.push({ type: 'heading', text: 'Musical Notes & Chords' });
    blocks.push({ type: 'mono', text: song.musicalNotes.trim() });
    blocks.push({ type: 'spacer' });
  }
  if (blocks.length === 0) {
    blocks.push({ type: 'body', text: 'No lyrics or musical notes have been added to this song yet.' });
  }

  let current = createPage(0);

  const ensureSpace = (needed: number) => {
    if (current.y + needed > PAGE_H - MARGIN_BOTTOM) {
      current = createPage(pages.length);
    }
  };

  for (const block of blocks) {
    if (block.type === 'spacer') {
      current.y += 28;
      continue;
    }

    if (block.type === 'heading' && block.text) {
      ensureSpace(64);
      current.ctx.font = '700 24px "Outfit", sans-serif';
      current.ctx.fillStyle = '#6D28D9';
      current.ctx.fillText(block.text, MARGIN_X, current.y);
      current.y += 14;
      current.ctx.fillStyle = '#EAE2FA';
      current.ctx.fillRect(MARGIN_X, current.y, CONTENT_W, 2);
      current.y += 34;
      continue;
    }

    if ((block.type === 'body' || block.type === 'mono') && block.text) {
      const isMono = block.type === 'mono';
      const font = isMono
        ? '400 22px "JetBrains Mono", "Noto Sans Devanagari", monospace'
        : '400 25px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
      const lineHeight = isMono ? 34 : 40;
      const textColor = isMono ? '#3B2C59' : '#241B38';

      current.ctx.font = font;
      const lines = wrapTextLines(current.ctx, block.text, CONTENT_W - (isMono ? 32 : 0));

      for (const line of lines) {
        ensureSpace(lineHeight + 8);
        current.ctx.font = font;
        if (isMono && line !== '') {
          current.ctx.fillStyle = '#FAF8FF';
          current.ctx.fillRect(MARGIN_X, current.y - 24, CONTENT_W, lineHeight);
        }
        current.ctx.fillStyle = textColor;
        if (line !== '') {
          current.ctx.fillText(line, MARGIN_X + (isMono ? 16 : 0), current.y);
        }
        current.y += line === '' ? Math.round(lineHeight * 0.65) : lineHeight;
      }
    }
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((canvas, idx) => {
    if (idx > 0) {
      pdf.addPage();
    }
    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  });

  pdf.save(`${sanitizeFileName(song.title)}.pdf`);
}
