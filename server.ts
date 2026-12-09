import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { getPublicBundleSummaries } from './server/data/pdfBundlesCatalog.ts';
import type { PaymentGatewayMode } from './src/types/pdfBundle.ts';
import { SONG_CATEGORIES, type SongCategory } from './src/types/song.ts';
import {
  verifyAdminAuthorizationHeader,
  verifyFirebaseUserAuthorizationHeader,
} from './server/auth/verifyAdminToken.ts';

const PORT = Number(process.env.PORT) || 3000;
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

  // Search Engine Discovery: robots.txt and sitemap.xml for Google Search Console
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      ...(baseUrl ? ['', `Sitemap: ${baseUrl}/sitemap.xml`] : []),
      '',
    ];
    res.type('text/plain; charset=utf-8').send(lines.join('\n'));
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req) || 'https://example.com';
    const lastMod = new Date().toISOString().slice(0, 10);
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      '  <url>',
      `    <loc>${baseUrl}/</loc>`,
      `    <lastmod>${lastMod}</lastmod>`,
      '    <changefreq>daily</changefreq>',
      '    <priority>1.0</priority>',
      '  </url>',
      '</urlset>',
      '',
    ].join('\n');
    res.type('application/xml; charset=utf-8').send(xml);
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

  const isProd =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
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
