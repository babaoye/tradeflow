import http from 'http';
import app from './app';
import { env, validateEnv } from './config/env';
import { initSocket } from './sockets';
import { initJobs } from './jobs';

// 25.6 — Error monitoring via Sentry
if (process.env.SENTRY_DSN) {
  import('@sentry/node').then(({ init, setupExpressErrorHandler }) => {
    init({ dsn: process.env.SENTRY_DSN, environment: env.NODE_ENV, tracesSampleRate: 0.2 });
    setupExpressErrorHandler(app);
    console.log('[Sentry] Error monitoring initialised');
  }).catch(() => {});
}

// Validate required environment variables before starting
validateEnv();

const server = http.createServer(app);

// Attach Socket.io to the HTTP server
initSocket(server);

const PORT = env.PORT;

server.listen(PORT, () => {
  console.log(`[Server] TradeFlow API running on port ${PORT} (${env.NODE_ENV})`);
  // Initialise background job queues after the server is up
  initJobs().catch((err) => {
    console.warn('[Server] initJobs failed:', err);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received — shutting down gracefully');
  server.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received — shutting down gracefully');
  server.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('[Server] Unhandled rejection:', reason);
  server.close(() => process.exit(1));
});

export default server;
