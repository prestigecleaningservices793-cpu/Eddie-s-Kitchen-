import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { readStore, writeStore, type AdminCredential } from './store';
import type { AdminAuthMode } from '../src/types';

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export function getAdminAuthMode(): AdminAuthMode {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    return 'env';
  }
  const store = readStore();
  if (store.adminCredential) {
    return 'claimed';
  }
  return 'unclaimed';
}

export function hashPassword(password: string): AdminCredential {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScryptPassword(password: string, credential: AdminCredential): boolean {
  const derived = crypto.scryptSync(password, credential.salt, 64);
  const stored = Buffer.from(credential.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function verifyEnvPassword(password: string, envPassword: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

export function verifyOwnerPassword(password: string): boolean {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    return verifyEnvPassword(password, envPass);
  }
  const store = readStore();
  if (!store.adminCredential) {
    return false;
  }
  return verifyScryptPassword(password, store.adminCredential);
}

export function claimInitialOwnerPassword(password: string): boolean {
  const mode = getAdminAuthMode();
  if (mode !== 'unclaimed') {
    return false;
  }
  const store = readStore();
  store.adminCredential = hashPassword(password);
  writeStore(store);
  return true;
}

export function issueOwnerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

export function verifyOwnerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyOwnerToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}
