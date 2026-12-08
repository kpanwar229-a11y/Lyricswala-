import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { getPublicBundleSummaries } from './server/data/pdfBundlesCatalog.ts';
import type { PaymentGatewayMode } from './src/types/pdfBundle.ts';
import { verifyAdminAuthorizationHeader } from './server/auth/verifyAdminToken.ts';

const PORT = Number(process.env.PORT) || 3000;
const AUTHORITATIVE_PRICE_INR = 49;

function getPaymentGatewayMode(): PaymentGatewayMode {
  const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const upiVpa = (process.env.UPI_VPA || '').trim();

  if (razorpayKeyId && razorpayKeySecret) return 'razorpay';
  if (upiVpa) return 'upi';
  return 'test';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Public Paid PDF Songbook catalog (all 7 categories currently marked Coming Soon until owner uploads PDFs)
  app.get('/api/pdf-bundles', (_req: Request, res: Response) => {
    res.json({
      currency: 'INR',
      priceInr: AUTHORITATIVE_PRICE_INR,
      paymentMode: getPaymentGatewayMode(),
      bundles: getPublicBundleSummaries(),
    });
  });

  // Payment & PDF content endpoints stay disabled while PDFs are Coming Soon
  app.post('/api/payments/create-order', (_req: Request, res: Response) => {
    res.status(503).json({ error: 'PDF songbooks are coming soon.' });
  });

  app.post('/api/payments/verify', (_req: Request, res: Response) => {
    res.status(503).json({ error: 'PDF songbooks are coming soon.' });
  });

  app.get('/api/pdf-bundles/:bundleId/content', (_req: Request, res: Response) => {
    res.status(503).json({ error: 'PDF songbooks are coming soon.' });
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
      totalBundles: bundles.length,
      totalPdfSongs: bundles.reduce((sum, b) => sum + b.totalSongs, 0),
      totalOrders: 0,
      totalRevenueInr: 0,
      recentOrders: [],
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
