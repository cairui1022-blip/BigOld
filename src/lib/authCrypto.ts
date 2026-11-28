import crypto from 'crypto';

const SESSION_SECRET: string =
  process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.trim().length >= 16
    ? process.env.AUTH_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const SCRYPT_KEYLEN = 64;
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionTokenPayload {
  uid: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  role: 'user' | 'admin';
  authProvider: 'phone' | 'admin_passcode';
  iat: number;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(keyHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signSessionToken(
  payload: Omit<SessionTokenPayload, 'iat' | 'exp'>,
  ttlSeconds = TOKEN_TTL_SECONDS
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionTokenPayload = {
    ...payload,
    iat: now,
    exp: now + ttlSeconds,
  };
  const headerSegment = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadSegment = base64UrlEncode(JSON.stringify(fullPayload));
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(signingInput)
    .digest();
  const sigSegment = base64UrlEncode(sig);
  return `vlt.${signingInput}.${sigSegment}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token.startsWith('vlt.')) return null;
  const raw = token.slice(4);
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  const [headerSegment, payloadSegment, sigSegment] = parts;
  if (!headerSegment || !payloadSegment || !sigSegment) return null;

  const signingInput = `${headerSegment}.${payloadSegment}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(signingInput).digest()
  );

  if (!constantTimeEquals(sigSegment, expectedSig)) return null;

  try {
    const decoded = JSON.parse(base64UrlDecode(payloadSegment)) as SessionTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!decoded.uid || typeof decoded.exp !== 'number' || decoded.exp <= now) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function normalizePhoneNumber(countryCode: string, rawPhone: string): string | null {
  const cleanedCode = countryCode.replace(/[^\d+]/g, '');
  const code = cleanedCode.startsWith('+') ? cleanedCode : `+${cleanedCode}`;
  const digits = rawPhone.replace(/\D/g, '');
  if (!/^\+[1-9]\d{0,3}$/.test(code)) return null;
  if (code === '+86') {
    if (!/^1[3-9]\d{9}$/.test(digits)) return null;
    return `+86${digits}`;
  }
  if (digits.length < 6 || digits.length > 15) return null;
  return `${code}${digits}`;
}

// Simple in-memory sliding-window rate limiter for auth endpoints
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 15, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = (rateBuckets.get(key) ?? []).filter((ts) => ts > windowStart);
  if (existing.length >= maxRequests) {
    rateBuckets.set(key, existing);
    return false;
  }
  existing.push(now);
  rateBuckets.set(key, existing);
  return true;
}
