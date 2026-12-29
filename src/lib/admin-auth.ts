import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { getServerEnv } from '@/lib/env';

export const ADMIN_SESSION_COOKIE = 'vt_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 ngày

function getSigningKey(passcode: string): Buffer {
  return crypto.createHash('sha256').update(`vt-admin-session-v1:${passcode}`).digest();
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(getServerEnv().ADMIN_PASSCODE);
}

/**
 * So sánh mật khẩu an toàn thời gian hằng (constant-time) để chống timing attack.
 */
export function verifyAdminPasscode(candidate: string): boolean {
  const configured = getServerEnv().ADMIN_PASSCODE;
  if (!configured) return false;

  const expectedHash = crypto.createHash('sha256').update(configured, 'utf8').digest();
  const actualHash = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  return crypto.timingSafeEqual(expectedHash, actualHash);
}

export function createAdminSessionToken(): string {
  const configured = getServerEnv().ADMIN_PASSCODE;
  if (!configured) {
    throw new Error('ADMIN_PASSCODE chưa được cấu hình.');
  }
  const payload = {
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    n: crypto.randomBytes(12).toString('base64url'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey(configured))
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  const configured = getServerEnv().ADMIN_PASSCODE;
  if (!configured || !token || token.length > 512) return false;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx !== token.lastIndexOf('.')) return false;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey(configured))
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    return typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function isAdminRequestAuthenticated(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export async function isServerAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifyAdminSessionToken(store.get(ADMIN_SESSION_COOKIE)?.value);
}

export function setAdminSessionCookie(res: NextResponse, req: NextRequest): void {
  const token = createAdminSessionToken();
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(req.nextUrl.hostname);
  const isHttps = req.headers.get('x-forwarded-proto') === 'https' || req.nextUrl.protocol === 'https:';

  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isHttps || !isLocal,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(res: NextResponse, req?: NextRequest): void {
  const isLocal = req ? ['localhost', '127.0.0.1', '[::1]'].includes(req.nextUrl.hostname) : false;
  const isHttps = req
    ? req.headers.get('x-forwarded-proto') === 'https' || req.nextUrl.protocol === 'https:'
    : process.env.NODE_ENV === 'production';

  res.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: isHttps || !isLocal,
    path: '/',
    maxAge: 0,
  });
}
