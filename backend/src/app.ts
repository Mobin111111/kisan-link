import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { prisma } from './db/client.js';
import authRoutes from './routes/auth.routes.js';
import listingRoutes from './routes/listing.routes.js';
import requirementRoutes from './routes/requirement.routes.js';
import farmerMarketRoutes from './routes/farmer-market.routes.js';
import buyerMarketRoutes from './routes/buyer-market.routes.js';
import offerRoutes from './routes/offer.routes.js';
import transactionRoutes from './routes/transaction.routes.js';
import publicMarketRoutes from './routes/public-market.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import adminRoutes from './routes/admin.routes.js';
import messageRoutes from './routes/message.routes.js';

function parseAllowedOrigins(): string[] | undefined {
  const raw = process.env.FRONTEND_URL?.trim();
  if (!raw) return undefined; // allow all in dev; restrict in prod via env
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function createApp() {
  const app = express();

  // Behind Render/Vercel proxy — needed for rate-limit + secure cookies later
  app.set('trust proxy', 1);

  app.use(helmet());
  const allowedOrigins = parseAllowedOrigins();
  app.use(
    cors({
      origin: allowedOrigins ?? true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10kb' }));

  // Rate-limit auth endpoints (brute-force protection)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/health/db', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'connected' });
    } catch (err) {
      res.status(500).json({ status: 'error', database: 'disconnected', error: String(err) });
    }
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/farmer/listings', listingRoutes);
  app.use('/api/buyer/requirements', requirementRoutes);
  app.use('/api/farmer/best-place-to-sell', farmerMarketRoutes);
  app.use('/api/buyer/matching-farmers', buyerMarketRoutes);
  app.use('/api/offers', offerRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/market', publicMarketRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/messages', messageRoutes);

  // 404 for unknown routes
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Global error handler — must be last, never leak stack in production
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : String(err);
    res.status(500).json({ error: message });
  });

  return app;
}
