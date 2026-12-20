import type { NextFunction, Request, Response } from 'express';
import { CONFIG } from './config.js';
import { db } from './db.js';
import type { PublicUser } from './db.js';
import { clearSessionCookie, verifySessionToken } from './security.js';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

const selectPublicUserStmt = db.prepare(
  'SELECT id, username, created_at FROM users WHERE id = ?'
);

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[CONFIG.cookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }
  return null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Not authenticated.', code: 'UNAUTHENTICATED' });
    return;
  }

  const verified = verifySessionToken(token);
  if (!verified) {
    clearSessionCookie(res);
    res.status(401).json({ error: 'Session expired or invalid.', code: 'INVALID_SESSION' });
    return;
  }

  const row = selectPublicUserStmt.get(verified.userId) as PublicUser | undefined;
  if (!row) {
    clearSessionCookie(res);
    res.status(401).json({ error: 'Account no longer exists.', code: 'ACCOUNT_NOT_FOUND' });
    return;
  }

  req.user = {
    id: row.id,
    username: row.username,
    created_at: row.created_at,
  };
  next();
}
