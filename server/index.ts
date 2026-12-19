import cookieParser from 'cookie-parser';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { CONFIG } from './config.js';
import { db } from './db.js';
import { authRouter } from './routes/auth.js';
import { resultsRouter } from './routes/results.js';

const app = express();

app.disable('x-powered-by');

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// Optional explicit CORS for split-origin deployments
if (CONFIG.corsOrigin) {
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', CONFIG.corsOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
}

app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', sqlite: true });
});

app.use('/api/auth', authRouter);
app.use('/api/results', resultsRouter);

// JSON 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.', code: 'NOT_FOUND' });
});

// Centralized error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && 'status' in err) {
    res.status(400).json({ error: 'Malformed JSON payload.', code: 'INVALID_JSON' });
    return;
  }
  console.error('[atlas-api] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.', code: 'INTERNAL_ERROR' });
});

const server = app.listen(CONFIG.port, () => {
  console.log(`[atlas-api] Listening on http://localhost:${CONFIG.port}`);
  console.log(`[atlas-api] SQLite3 database: ${CONFIG.sqlitePath}`);
});

function shutdown(signal: string): void {
  console.log(`[atlas-api] Received ${signal}, shutting down...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
