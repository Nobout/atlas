import crypto from 'node:crypto';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { CONFIG } from './config.js';
import type { PublicUser } from './db.js';

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = { N: 16384, r: 8, p: 1 };

// Pre-computed dummy hash for constant-time comparison when user does not exist
const DUMMY_SALT = '00112233445566778899aabbccddeeff';
const DUMMY_HASH = crypto
  .scryptSync('dummy-password-for-timing', DUMMY_SALT, SCRYPT_KEY_LENGTH, SCRYPT_OPTIONS)
  .toString('hex');
const DUMMY_STORED = `scrypt$${DUMMY_SALT}$${DUMMY_HASH}`;

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

export function verifyPassword(password: string, storedHash: string | null): Promise<boolean> {
  const target = storedHash ?? DUMMY_STORED;
  const parts = target.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return Promise.resolve(false);
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return Promise.resolve(false);
  }

  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      if (expectedBuf.length !== derivedKey.length) {
        resolve(false);
        return;
      }
      const matches = crypto.timingSafeEqual(derivedKey, expectedBuf);
      resolve(storedHash !== null && matches);
    });
  });
}

interface SessionTokenPayload {
  sub: string;
  username: string;
}

export function signSessionToken(user: PublicUser): string {
  const payload: SessionTokenPayload = {
    sub: String(user.id),
    username: user.username,
  };
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: CONFIG.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, CONFIG.jwtSecret, options);
}

export function verifySessionToken(token: string): { userId: number } | null {
  try {
    const decoded = jwt.verify(token, CONFIG.jwtSecret, { algorithms: ['HS256'] });
    if (typeof decoded !== 'object' || decoded === null || typeof decoded.sub !== 'string') {
      return null;
    }
    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }
    return { userId };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(CONFIG.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(CONFIG.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.isProd,
    path: '/',
  });
}
