import { NextResponse } from 'next/server';
import {
  assertSameOrigin,
  clearPendingTwoFactorCookie,
  createSession,
  readPendingTwoFactorUserId,
} from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { getClientIp, jsonError } from '@/lib/http';
import { checkRateLimit } from '@/lib/rate-limit';
import { twoFactorCodeSchema } from '@/lib/schemas';
import { verifyTwoFactorChallenge } from '@/services/auth.service';

export async function POST(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const userId = await readPendingTwoFactorUserId();
    if (!userId) {
      return NextResponse.json(
        { error: 'Two-factor session expired. Please sign in again.' },
        { status: 401 }
      );
    }

    const rl = checkRateLimit(`2fa:${userId}:${getClientIp(request)}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many verification attempts. Wait 60 seconds and try again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const { code } = twoFactorCodeSchema.parse(body);
    const context = extractRequestContext(request, userId);

    const ok = await verifyTwoFactorChallenge({ userId, code, context });
    if (!ok) {
      return NextResponse.json(
        { error: 'Invalid, expired, or already-used authenticator code.' },
        { status: 422 }
      );
    }

    await clearPendingTwoFactorCookie();
    await createSession(userId, context);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
