import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/authCrypto.ts';
import { findUserByUid, getOrCreateUser } from '../db/users.ts';

export interface AuthUser {
  uid: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  role: 'user' | 'admin';
  authProvider: 'firebase' | 'phone' | 'admin_passcode';
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

async function resolveBearerUser(token: string): Promise<AuthUser | null> {
  // 1. Check custom signed Bearer session token (Phone user or Admin Passcode session)
  if (token.startsWith('vlt.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;

    if (payload.authProvider === 'admin_passcode') {
      return {
        uid: payload.uid,
        email: payload.email,
        phone: payload.phone,
        name: payload.name ?? 'Admin Console',
        role: 'admin',
        authProvider: 'admin_passcode',
      };
    }

    const dbUser = await findUserByUid(payload.uid);
    if (!dbUser) return null;
    return {
      uid: dbUser.uid,
      email: dbUser.email ?? null,
      phone: dbUser.phone ?? null,
      name: dbUser.displayName ?? dbUser.phone ?? null,
      role: dbUser.role === 'admin' ? 'admin' : 'user',
      authProvider: 'phone',
    };
  }

  // 2. Otherwise verify Firebase ID token (Google Auth)
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const synced = await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email ?? null,
      decodedToken.name ?? null
    );
    return {
      uid: decodedToken.uid,
      email: synced?.email ?? decodedToken.email ?? null,
      phone: synced?.phone ?? null,
      name: synced?.displayName ?? decodedToken.name ?? null,
      role: synced?.role === 'admin' ? 'admin' : 'user',
      authProvider: 'firebase',
    };
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '请先登录账号（支持手机号或 Google 登录）以执行此操作。' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const user = await resolveBearerUser(token);
  if (!user) {
    return res.status(401).json({ error: '登录凭证无效或已过期，请重新登录。' });
  }

  req.user = user;
  return next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '需要管理员身份验证，请通过独立管理端 (/admin) 登录。' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const user = await resolveBearerUser(token);
  if (!user) {
    return res.status(401).json({ error: '管理员会话无效或已过期，请重新登录管理端。' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: '权限不足：该操作仅限后台管理员执行。' });
  }

  req.user = user;
  return next();
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const user = await resolveBearerUser(token);
    if (user) {
      req.user = user;
    }
  }
  return next();
};
