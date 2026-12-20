import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { prisma } from './db/client.js';
import authRoutes from './routes/auth.routes.js';
import listingRoutes from './routes/listing.routes.js';
import requirementRoutes from './routes/requirement.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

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

  app.use('/api/auth', authRoutes);
  app.use('/api/farmer/listings', listingRoutes);
  app.use('/api/buyer/requirements', requirementRoutes);

  return app;
}
