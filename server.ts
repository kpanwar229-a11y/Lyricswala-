import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { getPublicBundleSummaries } from './server/data/pdfBundlesCatalog.ts';
import type { PaymentGatewayMode } from './src/types/pdfBundle.ts';
import { SONG_CATEGORIES, type SongCategory } from './src/types/song.ts';
import {
  SUGGESTION_LIMITS,
  SUGGESTION_STATUSES,
  type SuggestionStatus,
} from './src/types/suggestion.ts';
import {
  verifyAdminAuthorizationHeader,
  verifyFirebaseUserAuthorizationHeader,
} from './server/auth/verifyAdminToken.ts';
import {
  getPublishedPublicSongs,
  updateAdminSyncedPublicSongs,
} from './server/lib/publicSongsStore.ts';
import {
  applySeoToHtmlTemplate,
  buildCategorySeoMeta,
  buildHomepageSeoMeta,
  buildRobotsTxt,
  buildSitemapXml,
  buildSongSeoMeta,
} from './server/lib/seoRenderer.ts';
import {
  findSongBySlug,
  getCategoryBySlug,
  getCategoryPath,
  getSongCanonicalSlug,
  SITE_DEFAULT_DESCRIPTION,
  SITE_NAME,
} from './src/lib/seo.ts';

const PORT = Number(process.env.PORT) || 3000;
const OWNER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'kpanwar229@gmail.com').trim().toLowerCase();
const AUTHORITATIVE_PRICE_INR = 49;
const AUTHORITATIVE_AMOUNT_PAISE = AUTHORITATIVE_PRICE_INR * 100;
const PAYMENT_SIGNING_SECRET =
  (process.env.PAYMENT_TOKEN_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

interface PendingPaymentOrder {
  orderId: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  category: SongCategory;
  songCount: number;
  amountInr: number;
  mode: PaymentGatewayMode;
  razorpayOrderId?: string;
  createdAtMs: number;
  verified: boolean;
}

interface VerifiedOrderRecord {
  receiptId: string;
  bundleId: string;
  bundleTitle: string;
  buyerName: string;
  amountInr: number;
  mode: PaymentGatewayMode;
  paidAtMs: number;
}

const pendingOrders = new Map<string, PendingPaymentOrder>();
const verifiedOrders: VerifiedOrderRecord[] = [];
const MAX_PENDING_ORDERS = 1000;
const ORDER_TTL_MS = 30 * 60 * 1000;

interface ServerSongSuggestionRecord {
  id: string;
  userId: string;
  suggestedByName: string;
  songName: string;
  category: SongCategory;
  singerOrNote: string;
  status: SuggestionStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

const SUGGESTIONS_FILE = path.resolve(process.cwd(), '.data', 'song-suggestions.json');
const MAX_SERVER_SUGGESTIONS = 500;

function loadServerSuggestionsFromDisk(): ServerSongSuggestionRecord[] {
  try {
    if (!fs.existsSync(SUGGESTIONS_FILE)) return [];
    const raw = fs.readFileSync(SUGGESTIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ServerSongSuggestionRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ServerSongSuggestionRecord).id === 'string' &&
        typeof (item as ServerSongSuggestionRecord).songName === 'string'
    );
  } catch {
    return [];
  }
}

let serverSuggestions: ServerSongSuggestionRecord[] = loadServerSuggestionsFromDisk();

function saveServerSuggestionsToDisk(): void {
  try {
    fs.mkdirSync(path.dirname(SUGGESTIONS_FILE), { recursive: true });
    fs.writeFileSync(SUGGESTIONS_FILE, JSON.stringify(serverSuggestions, null, 2), 'utf8');
  } catch {
    // Keep in-memory store active even on read-only filesystems
  }
}

function isValidSuggestionStatus(value: unknown): value is SuggestionStatus {
  return (
    typeof value === 'string' && (SUGGESTION_STATUSES as readonly string[]).includes(value)
  );
}

function pruneExpiredOrders(): void {
  const cutoff = Date.now() - ORDER_TTL_MS;
  for (const [id, order] of pendingOrders.entries()) {
    if (order.createdAtMs < cutoff) {
      pendingOrders.delete(id);
    }
  }
  if (pendingOrders.size > MAX_PENDING_ORDERS) {
    const oldest = Array.from(pendingOrders.keys()).slice(
      0,
      pendingOrders.size - MAX_PENDING_ORDERS
    );
    for (const key of oldest) pendingOrders.delete(key);
  }
}

function getPaymentGatewayMode(): PaymentGatewayMode {
  const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const upiVpa = (process.env.UPI_VPA || '').trim();

  if (razorpayKeyId && razorpayKeySecret) return 'razorpay';
  if (upiVpa) return 'upi';
  return 'test';
}

function isValidSongCategory(value: unknown): value is SongCategory {
  return typeof value === 'string' && (SONG_CATEGORIES as readonly string[]).includes(value);
}

function signDownloadReceipt(receiptId: string, uid: string, category: SongCategory): string {
  const payload = `${receiptId}:${uid}:${category}:${AUTHORITATIVE_PRICE_INR}`;
  return crypto.createHmac('sha256', PAYMENT_SIGNING_SECRET).update(payload).digest('hex');
}

function safeTimingEqualHex(a: string, b: string): boolean {
  if (!/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b) || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

async function createRazorpayOrder(
  orderId: string,
  category: SongCategory
): Promise<{ id: string }> {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: AUTHORITATIVE_AMOUNT_PAISE,
      currency: 'INR',
      receipt: orderId.slice(0, 40),
      notes: {
        category,
        product: 'HD PDF Songbook',
      },
    }),
  });

  if (!response.ok) {
    throw new Error('Could not create Razorpay payment order.');
  }
  const data = (await response.json()) as { id?: unknown };
  if (typeof data.id !== 'string' || !data.id) {
    throw new Error('Invalid order response from Razorpay.');
  }
  return { id: data.id };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Verified Owner-Admin SEO Sync: must be registered BEFORE the global 64kb JSON parser.
  // Auth runs BEFORE body parsing so unauthenticated requests are rejected immediately without buffering large payloads.
  app.post(
    '/api/seo/sync-songs',
    async (req: Request, res: Response, next) => {
      const authResult = await verifyAdminAuthorizationHeader(req.headers.authorization);
      if (!authResult.ok) {
        res.status(authResult.status).json({ error: authResult.error });
        return;
      }
      next();
    },
    express.json({ limit: '10mb' }),
    (req: Request, res: Response) => {
      const body = (req.body || {}) as { songs?: unknown };
      if (!Array.isArray(body.songs)) {
        res.status(400).json({ error: 'Expected songs array.' });
        return;
      }
      const indexedCount = updateAdminSyncedPublicSongs(body.songs);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ synced: true, indexedCount });
    }
  );

  app.use(express.json({ limit: '64kb' }));

  const resolvePublicBaseUrl = (req: Request): string => {
    const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (configured && /^https?:\/\//i.test(configured)) {
      return configured;
    }
    const proto =
      (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() ||
      req.protocol ||
      'https';
    const host =
      (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() ||
      req.get('host') ||
      '';
    return host ? `${proto}://${host}` : '';
  };

  // Search Engine Discovery: robots.txt and dynamic sitemap.xml from published Firebase songs
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('text/plain; charset=utf-8').send(buildRobotsTxt(baseUrl));
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req) || 'https://example.com';
    const publishedSongs = await getPublishedPublicSongs();
    const xml = buildSitemapXml(baseUrl, publishedSongs);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // Public read-only SEO APIs (strictly published public songs, zero private/draft data or PII)
  app.get('/api/public/songs', async (_req: Request, res: Response) => {
    const songs = await getPublishedPublicSongs();
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ songs });
  });

  app.get('/api/public/songs/:slug', async (req: Request, res: Response) => {
    const rawSlug = typeof req.params.slug === 'string' ? req.params.slug : '';
    const songs = await getPublishedPublicSongs();
    const song = findSongBySlug(songs, rawSlug);
    if (!song) {
      res.status(404).json({ error: 'Song not found.' });
      return;
    }
    const canonicalSlug = getSongCanonicalSlug(song, songs);
    const relatedSongs = songs
      .filter((other) => other.id !== song.id && other.category === song.category)
      .slice(0, 8);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ song, canonicalSlug, relatedSongs });
  });

  // Public website logo for WhatsApp, Facebook & Instagram OpenGraph preview cards
  app.get('/share-logo.jpg', (_req: Request, res: Response) => {
    const publicLogo = path.resolve(process.cwd(), 'public', 'share-logo.jpg');
    const distLogo = path.resolve(process.cwd(), 'dist', 'share-logo.jpg');
    const logoPath = fs.existsSync(publicLogo) ? publicLogo : distLogo;
    if (fs.existsSync(logoPath)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.type('image/jpeg').sendFile(logoPath);
    } else {
      res.status(404).end();
    }
  });

  // Google Search Console HTML verification file at site root
  app.get('/googlec91edd28dac1f558.html', (_req: Request, res: Response) => {
    const publicFile = path.resolve(process.cwd(), 'public', 'googlec91edd28dac1f558.html');
    const distFile = path.resolve(process.cwd(), 'dist', 'googlec91edd28dac1f558.html');
    const filePath = fs.existsSync(publicFile) ? publicFile : distFile;
    if (fs.existsSync(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.type('text/html; charset=utf-8').sendFile(filePath);
    } else {
      res.status(404).end();
    }
  });

  // Service worker file at site root (/sw.js)
  app.get('/sw.js', (_req: Request, res: Response) => {
    const publicFile = path.resolve(process.cwd(), 'public', 'sw.js');
    const distFile = path.resolve(process.cwd(), 'dist', 'sw.js');
    const filePath = fs.existsSync(publicFile) ? publicFile : distFile;
    if (fs.existsSync(filePath)) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
      res.type('application/javascript; charset=utf-8').sendFile(filePath);
    } else {
      res.status(404).end();
    }
  });

  // Public payment gateway configuration (never exposes secret keys)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const mode = getPaymentGatewayMode();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      currency: 'INR',
      priceInr: AUTHORITATIVE_PRICE_INR,
      paymentMode: mode,
      upiPayeeName: (process.env.UPI_PAYEE_NAME || 'My Songs Lyrics').trim(),
    });
  });

  app.get('/api/pdf-bundles', (_req: Request, res: Response) => {
    res.json({
      currency: 'INR',
      priceInr: AUTHORITATIVE_PRICE_INR,
      paymentMode: getPaymentGatewayMode(),
      bundles: getPublicBundleSummaries(),
    });
  });

  // Step 1: Create authoritative ₹49 payment order for any signed-in user
  app.post('/api/payments/create-order', async (req: Request, res: Response) => {
    const authResult = await verifyFirebaseUserAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const body = (req.body || {}) as { category?: unknown; songCount?: unknown };
    if (!isValidSongCategory(body.category)) {
      res.status(400).json({ error: 'Please select a valid Songs category.' });
      return;
    }

    const rawCount = typeof body.songCount === 'number' ? Math.floor(body.songCount) : 0;
    if (!Number.isFinite(rawCount) || rawCount < 1 || rawCount > 5000) {
      res.status(400).json({ error: 'This category does not have any songs yet.' });
      return;
    }

    pruneExpiredOrders();
    const mode = getPaymentGatewayMode();
    const orderId = `ord_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

    let razorpayOrderId: string | undefined;
    let razorpayKeyId: string | undefined;
    let upiUrl: string | undefined;
    let upiVpa: string | undefined;
    const upiPayeeName = (process.env.UPI_PAYEE_NAME || 'My Songs Lyrics').trim();

    if (mode === 'razorpay') {
      try {
        const rzOrder = await createRazorpayOrder(orderId, body.category);
        razorpayOrderId = rzOrder.id;
        razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
      } catch {
        res.status(502).json({ error: 'Could not initialize Razorpay checkout right now.' });
        return;
      }
    } else if (mode === 'upi') {
      upiVpa = (process.env.UPI_VPA || '').trim();
      const note = `${rawCount} ${body.category} HD PDF`;
      const params = new URLSearchParams({
        pa: upiVpa,
        pn: upiPayeeName,
        am: String(AUTHORITATIVE_PRICE_INR),
        cu: 'INR',
        tn: note.slice(0, 60),
        tr: orderId,
      });
      upiUrl = `upi://pay?${params.toString()}`;
    }

    pendingOrders.set(orderId, {
      orderId,
      buyerUid: authResult.user.uid,
      buyerName: authResult.user.name,
      buyerEmail: authResult.user.email,
      category: body.category,
      songCount: rawCount,
      amountInr: AUTHORITATIVE_PRICE_INR,
      mode,
      razorpayOrderId,
      createdAtMs: Date.now(),
      verified: false,
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      orderId,
      mode,
      amountInr: AUTHORITATIVE_PRICE_INR,
      amountPaise: AUTHORITATIVE_AMOUNT_PAISE,
      currency: 'INR',
      category: body.category,
      songCount: rawCount,
      razorpayOrderId,
      razorpayKeyId,
      upiVpa,
      upiPayeeName,
      upiUrl,
      buyerName: authResult.user.name,
      buyerEmail: authResult.user.email,
    });
  });

  // Step 2: Verify ₹49 payment on the server before unlocking HD PDF generation
  app.post('/api/payments/verify', async (req: Request, res: Response) => {
    const authResult = await verifyFirebaseUserAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const body = (req.body || {}) as {
      orderId?: unknown;
      razorpayOrderId?: unknown;
      razorpayPaymentId?: unknown;
      razorpaySignature?: unknown;
      upiUtr?: unknown;
    };

    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    if (!orderId || !/^ord_[a-zA-Z0-9_]+$/.test(orderId)) {
      res.status(400).json({ error: 'Invalid payment order ID.' });
      return;
    }

    const order = pendingOrders.get(orderId);
    if (!order || order.buyerUid !== authResult.user.uid) {
      res.status(404).json({ error: 'Payment session not found or expired. Please try again.' });
      return;
    }

    if (order.mode === 'razorpay') {
      const rzOrderId = typeof body.razorpayOrderId === 'string' ? body.razorpayOrderId.trim() : '';
      const rzPaymentId =
        typeof body.razorpayPaymentId === 'string' ? body.razorpayPaymentId.trim() : '';
      const rzSignature =
        typeof body.razorpaySignature === 'string' ? body.razorpaySignature.trim() : '';

      if (!rzOrderId || !rzPaymentId || !rzSignature || rzOrderId !== order.razorpayOrderId) {
        res.status(400).json({ error: 'Incomplete Razorpay payment verification payload.' });
        return;
      }

      const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${rzOrderId}|${rzPaymentId}`)
        .digest('hex');

      if (!safeTimingEqualHex(expectedSig, rzSignature)) {
        res.status(400).json({ error: 'Payment signature verification failed.' });
        return;
      }
    } else if (order.mode === 'upi') {
      const utr = typeof body.upiUtr === 'string' ? body.upiUtr.trim() : '';
      if (!/^\d{12}$/.test(utr)) {
        res.status(400).json({ error: 'Please enter a valid 12-digit UPI UTR / Reference number.' });
        return;
      }
    }

    const receiptId = `RCP-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    if (!order.verified) {
      order.verified = true;
      verifiedOrders.unshift({
        receiptId,
        bundleId: order.category,
        bundleTitle: `${order.songCount} ${order.category} HD PDF`,
        buyerName: order.buyerName,
        amountInr: order.amountInr,
        mode: order.mode,
        paidAtMs: Date.now(),
      });
      if (verifiedOrders.length > 200) {
        verifiedOrders.length = 200;
      }
    }

    const downloadToken = signDownloadReceipt(receiptId, order.buyerUid, order.category);
    pendingOrders.delete(orderId);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      verified: true,
      receiptId,
      downloadToken,
      category: order.category,
      amountInr: order.amountInr,
      mode: order.mode,
    });
  });

  // Owner-only Admin Panel overview (requires valid RS256 Firebase ID Token of owner email)
  app.get('/api/admin/overview', async (req: Request, res: Response) => {
    const authResult = await verifyAdminAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const paymentMode = getPaymentGatewayMode();
    const bundles = getPublicBundleSummaries();

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      adminEmail: authResult.admin.email,
      paymentMode,
      razorpayConfigured: paymentMode === 'razorpay',
      upiConfigured: Boolean((process.env.UPI_VPA || '').trim()),
      totalBundles: SONG_CATEGORIES.length,
      totalPdfSongs: bundles.reduce((sum, b) => sum + b.totalSongs, 0),
      totalOrders: verifiedOrders.length,
      totalRevenueInr: verifiedOrders.reduce((sum, o) => sum + o.amountInr, 0),
      recentOrders: verifiedOrders.slice(0, 50),
      bundles,
    });
  });

  // Song Suggestions API (verified Google users submit & see their own; verified Admin sees all, updates status, deletes)
  app.get('/api/suggestions', async (req: Request, res: Response) => {
    const authResult = await verifyFirebaseUserAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const isAdmin =
      authResult.user.emailVerified && authResult.user.email === OWNER_ADMIN_EMAIL;

    const visible = isAdmin
      ? serverSuggestions.slice(0, 200)
      : serverSuggestions.filter((item) => item.userId === authResult.user.uid).slice(0, 100);

    res.setHeader('Cache-Control', 'no-store');
    res.json({ suggestions: visible });
  });

  app.post('/api/suggestions', async (req: Request, res: Response) => {
    const authResult = await verifyFirebaseUserAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }
    if (!authResult.user.emailVerified) {
      res.status(403).json({ error: 'Verified Google account is required.' });
      return;
    }

    const body = (req.body || {}) as {
      songName?: unknown;
      category?: unknown;
      singerOrNote?: unknown;
    };

    const songName =
      typeof body.songName === 'string'
        ? body.songName.trim().slice(0, SUGGESTION_LIMITS.SONG_NAME_MAX)
        : '';
    if (songName.length < SUGGESTION_LIMITS.SONG_NAME_MIN) {
      res.status(400).json({ error: 'Please enter a song name.' });
      return;
    }

    const category: SongCategory = isValidSongCategory(body.category)
      ? body.category
      : 'Wedding Songs';
    const singerOrNote =
      typeof body.singerOrNote === 'string'
        ? body.singerOrNote.trim().slice(0, SUGGESTION_LIMITS.NOTE_MAX)
        : '';

    const now = Date.now();
    const suggestion: ServerSongSuggestionRecord = {
      id: `sug_${now}_${crypto.randomBytes(5).toString('hex')}`,
      userId: authResult.user.uid,
      suggestedByName: authResult.user.name.slice(0, SUGGESTION_LIMITS.SUGGESTED_BY_NAME_MAX),
      songName,
      category,
      singerOrNote,
      status: 'pending',
      createdAtMs: now,
      updatedAtMs: now,
    };

    serverSuggestions.unshift(suggestion);
    if (serverSuggestions.length > MAX_SERVER_SUGGESTIONS) {
      serverSuggestions = serverSuggestions.slice(0, MAX_SERVER_SUGGESTIONS);
    }
    saveServerSuggestionsToDisk();

    res.status(201).json({ suggestion });
  });

  app.patch('/api/suggestions/:id', async (req: Request, res: Response) => {
    const authResult = await verifyAdminAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      res.status(400).json({ error: 'Invalid suggestion ID.' });
      return;
    }

    const body = (req.body || {}) as { status?: unknown };
    if (!isValidSuggestionStatus(body.status)) {
      res.status(400).json({ error: 'Invalid suggestion status.' });
      return;
    }

    const target = serverSuggestions.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Suggestion not found.' });
      return;
    }

    target.status = body.status;
    target.updatedAtMs = Date.now();
    saveServerSuggestionsToDisk();

    res.json({ suggestion: target });
  });

  app.delete('/api/suggestions/:id', async (req: Request, res: Response) => {
    const authResult = await verifyAdminAuthorizationHeader(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      res.status(400).json({ error: 'Invalid suggestion ID.' });
      return;
    }

    const before = serverSuggestions.length;
    serverSuggestions = serverSuggestions.filter((item) => item.id !== id);
    if (serverSuggestions.length === before) {
      res.status(404).json({ error: 'Suggestion not found.' });
      return;
    }

    saveServerSuggestionsToDisk();
    res.json({ deleted: true, id });
  });

  const isProd =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  let viteDevServer: { transformIndexHtml: (url: string, html: string) => Promise<string> } | null =
    null;

  const distDir = path.resolve(process.cwd(), 'dist');

  const getHtmlTemplate = async (req: Request): Promise<string | null> => {
    const templatePath = isProd
      ? path.join(distDir, 'index.html')
      : path.resolve(process.cwd(), 'index.html');
    if (!fs.existsSync(templatePath)) return null;
    const raw = fs.readFileSync(templatePath, 'utf8');
    if (!isProd && viteDevServer) {
      return viteDevServer.transformIndexHtml(req.originalUrl, raw);
    }
    return raw;
  };

  // Helper to serve SSR-prerendered SEO HTML for crawlers & direct deep links
  const sendSeoHtml = async (req: Request, res: Response): Promise<void> => {
    const reqPath = req.path;

    // Normalize duplicate trailing slashes (except root '/') with a permanent 301 redirect
    if (reqPath.length > 1 && reqPath.endsWith('/')) {
      const cleanPath = reqPath.replace(/\/+$/, '');
      const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      res.redirect(301, `${cleanPath}${qs}`);
      return;
    }

    const template = await getHtmlTemplate(req);
    if (!template) {
      res.status(404).send('Build not found.');
      return;
    }

    const baseUrl = resolvePublicBaseUrl(req) || `http://localhost:${PORT}`;
    const publishedSongs = await getPublishedPublicSongs();

    // 1. Dynamic Song Page: /songs/:slug
    const songMatch = reqPath.match(/^\/songs\/([^/]+)$/);
    if (songMatch) {
      const rawSlug = songMatch[1];
      const song = findSongBySlug(publishedSongs, rawSlug);
      if (song) {
        const canonicalSlug = getSongCanonicalSlug(song, publishedSongs);
        if (rawSlug !== canonicalSlug) {
          res.redirect(301, `/songs/${canonicalSlug}`);
          return;
        }
        const meta = buildSongSeoMeta(song, baseUrl, publishedSongs);
        const html = applySeoToHtmlTemplate(template, meta);
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
        res.type('text/html; charset=utf-8').send(html);
        return;
      }

      // Song not found or private/draft -> return proper 404 with noindex (no homepage canonical)
      const notFoundHtml = applySeoToHtmlTemplate(template, {
        title: `Song Not Found – ${SITE_NAME}`,
        description: SITE_DEFAULT_DESCRIPTION,
        canonicalUrl: null,
        ogType: 'website',
        imageUrl: `${baseUrl}/share-logo.jpg`,
        robots: 'noindex, nofollow',
        jsonLd: buildHomepageSeoMeta(baseUrl, publishedSongs).jsonLd,
      });
      res
        .status(404)
        .setHeader('X-Robots-Tag', 'noindex, nofollow')
        .setHeader('Cache-Control', 'no-store')
        .type('text/html; charset=utf-8')
        .send(notFoundHtml);
      return;
    }

    // 2. Dynamic Public Category Page: /category/:slug
    const categoryMatch = reqPath.match(/^\/category\/([^/]+)$/);
    if (categoryMatch) {
      const rawSlug = categoryMatch[1];
      const category = getCategoryBySlug(rawSlug);
      if (category) {
        const canonicalPath = getCategoryPath(category);
        if (reqPath !== canonicalPath) {
          res.redirect(301, canonicalPath);
          return;
        }
        const meta = buildCategorySeoMeta(category, baseUrl, publishedSongs);
        const html = applySeoToHtmlTemplate(template, meta);
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
        res.type('text/html; charset=utf-8').send(html);
        return;
      }

      const notFoundHtml = applySeoToHtmlTemplate(template, {
        title: `Category Not Found – ${SITE_NAME}`,
        description: SITE_DEFAULT_DESCRIPTION,
        canonicalUrl: null,
        ogType: 'website',
        imageUrl: `${baseUrl}/share-logo.jpg`,
        robots: 'noindex, nofollow',
        jsonLd: buildHomepageSeoMeta(baseUrl, publishedSongs).jsonLd,
      });
      res
        .status(404)
        .setHeader('X-Robots-Tag', 'noindex, nofollow')
        .setHeader('Cache-Control', 'no-store')
        .type('text/html; charset=utf-8')
        .send(notFoundHtml);
      return;
    }

    // 3. Private/Admin/Login paths (if hit directly) -> strict noindex, nofollow & no homepage canonical
    const isPrivatePath = /^\/(admin|login|private|my-show-playlist)(\/|$)/i.test(reqPath);
    const homeMeta = buildHomepageSeoMeta(baseUrl, publishedSongs);
    if (isPrivatePath) {
      homeMeta.robots = 'noindex, nofollow';
      homeMeta.canonicalUrl = null;
      homeMeta.title = `${SITE_NAME} – Private Access`;
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    const html = applySeoToHtmlTemplate(template, homeMeta);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.type('text/html; charset=utf-8').send(html);
  };

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    viteDevServer = vite;
    app.use(vite.middlewares);
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      void sendSeoHtml(req, res).catch(next);
    });
  } else {
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      void sendSeoHtml(req, res).catch(next);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My Songs Lyrics server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
