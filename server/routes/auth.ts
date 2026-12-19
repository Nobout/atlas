import { Router } from 'express';
import { db } from '../db.js';
import type { PublicUser, UserRow } from '../db.js';
import { requireAuth } from '../middleware.js';
import type { AuthenticatedRequest } from '../middleware.js';
import {
  clearSessionCookie,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../security.js';
import {
  validateDeleteAccountInput,
  validateLoginInput,
  validateRegisterInput,
} from '../validation.js';

const findUserByUsernameStmt = db.prepare<[string], UserRow>(
  'SELECT id, username, password_hash, created_at FROM users WHERE username = ?'
);

const findUserByIdStmt = db.prepare<[number], UserRow>(
  'SELECT id, username, password_hash, created_at FROM users WHERE id = ?'
);

const insertUserStmt = db.prepare<[string, string, string]>(
  'INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)'
);

const deleteUserStmt = db.prepare<[number]>('DELETE FROM users WHERE id = ?');

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const validated = validateRegisterInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.message, code: validated.code });
      return;
    }

    const { username, password } = validated.data;
    const existing = findUserByUsernameStmt.get(username);
    if (existing) {
      res.status(409).json({
        error: 'This username is already taken.',
        code: 'USERNAME_TAKEN',
      });
      return;
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();

    let newUserId: number;
    try {
      const info = insertUserStmt.run(username, passwordHash, createdAt);
      newUserId = Number(info.lastInsertRowid);
    } catch (err) {
      const sqliteErr = err as { code?: string };
      if (sqliteErr.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        res.status(409).json({
          error: 'This username is already taken.',
          code: 'USERNAME_TAKEN',
        });
        return;
      }
      throw err;
    }

    const user: PublicUser = {
      id: newUserId,
      username,
      created_at: createdAt,
    };

    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const validated = validateLoginInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.message, code: validated.code });
      return;
    }

    const { username, password } = validated.data;
    const row = findUserByUsernameStmt.get(username);
    const isValid = await verifyPassword(password, row?.password_hash ?? null);

    if (!row || !isValid) {
      res.status(401).json({
        error: 'Invalid username or password.',
        code: 'INVALID_CREDENTIALS',
      });
      return;
    }

    const user: PublicUser = {
      id: row.id,
      username: row.username,
      created_at: row.created_at,
    };

    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.status(200).json({ ok: true });
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.status(200).json({ user: req.user });
});

authRouter.delete('/account', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const validated = validateDeleteAccountInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.message, code: validated.code });
      return;
    }

    const currentUser = req.user;
    if (!currentUser) {
      res.status(401).json({ error: 'Not authenticated.', code: 'UNAUTHENTICATED' });
      return;
    }

    const row = findUserByIdStmt.get(currentUser.id);
    const isValid = await verifyPassword(validated.data.password, row?.password_hash ?? null);
    if (!row || !isValid) {
      res.status(403).json({
        error: 'Incorrect password.',
        code: 'INVALID_PASSWORD',
      });
      return;
    }

    // ON DELETE CASCADE removes all associated quiz_results automatically
    deleteUserStmt.run(currentUser.id);
    clearSessionCookie(res);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
});
