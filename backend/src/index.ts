import 'dotenv/config';
import { createApp } from './app.js';
import { prisma } from './db/client.js';

const PORT = Number(process.env.PORT ?? 3001);
const app = createApp();

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Kisan Link API running on http://0.0.0.0:${PORT}`);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // Force exit if graceful shutdown stalls
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
