import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';

const isProd = process.env.NODE_ENV === 'production';

function resolveJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (isProd) {
    throw new Error('JWT_SECRET must be defined (at least 16 chars) in production.');
  }
  // Ephemeral dev fallback when .env is not configured yet
  console.warn('[atlas-api] JWT_SECRET not set in .env — using ephemeral development secret.');
  return crypto.randomBytes(32).toString('hex');
}

export const CONFIG = {
  port: Number(process.env.PORT ?? 3001),
  isProd,
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  cookieName: 'atlas_session',
  sqlitePath: path.resolve(process.cwd(), process.env.SQLITE_DB_PATH?.trim() || './server/data/atlas.sqlite'),
  corsOrigin: process.env.CORS_ORIGIN?.trim() || '',
} as const;
