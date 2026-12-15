import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { hmacSign, hmacVerify, randomHex, sha256 } from './crypto';
import type { User } from '@prisma/client';

export const SESSION_COOKIE_NAME = 'tc_session';
export const PENDING_2FA_COOKIE_NAME = 'tc_2fa_pending';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const PENDING_2FA_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type SafeUser = Pick<
  User,
  'id' | 'name' | 'email' | 'twoFactorEnabled' | 'createdAt' | 'updatedAt'
>;

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function createSession(
  userId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): Promise<string> {
  const rawToken = randomHex(32);
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      ipAddress: meta?.ipAddress ?? null,
      userAgent: meta?.userAgent?.slice(0, 255) ?? null,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });

  return rawToken;
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 32) {
    return null;
  }

  const tokenHash = sha256(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session || session.expiresAt.getTime() <= Date.now()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    }
    return null;
  }

  return toSafeUser(session.user);
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function destroyAllUserSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}

/**
 * Signed, short-lived pending 2FA challenge cookie (bound to userId + expiry).
 */
export async function setPendingTwoFactorCookie(userId: string): Promise<void> {
  const expiresAt = Date.now() + PENDING_2FA_TTL_MS;
  const payload = `${userId}.${expiresAt}`;
  const sig = hmacSign(`2fa:${payload}`);
  const cookieStore = await cookies();
  cookieStore.set(PENDING_2FA_COOKIE_NAME, `${payload}.${sig}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 300,
  });
}

export async function readPendingTwoFactorUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(PENDING_2FA_COOKIE_NAME)?.value;
  if (!value) return null;

  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [userId, expiresStr, sig] = parts;
  if (!userId || !expiresStr || !sig) return null;

  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return null;
  }

  if (!hmacVerify(`2fa:${userId}.${expiresStr}`, sig)) {
    return null;
  }
  return userId;
}

export async function clearPendingTwoFactorCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(PENDING_2FA_COOKIE_NAME);
}

/**
 * Verify Origin/Referer header on state-changing requests to mitigate CSRF.
 */
export function assertSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return true;
  }
  const host = request.headers.get('host');
  if (!host) {
    return process.env.NODE_ENV !== 'production';
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  // Allow server-to-server / CLI requests that send neither Origin nor Referer,
  // while blocking any browser cross-origin request (browsers always send Origin on POST/PUT/PATCH/DELETE).
  return true;
}
