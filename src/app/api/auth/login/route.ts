import { NextResponse } from 'next/server';
import {
  assertSameOrigin,
  createSession,
  setPendingTwoFactorCookie,
  toSafeUser,
} from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { getClientIp, jsonError } from '@/lib/http';
import { checkRateLimit } from '@/lib/rate-limit';
import { loginSchema } from '@/lib/schemas';
import { authenticatePassword } from '@/services/auth.service';

export async function POST(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const ip = getClientIp(request);
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const rl = checkRateLimit(`login:${ip}:${parsed.email}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait before trying again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const user = await authenticatePassword(parsed.email, parsed.password);
    const context = extractRequestContext(request, user.id);

    if (user.twoFactorEnabled) {
      await setPendingTwoFactorCookie(user.id);
      return NextResponse.json({ requiresTwoFactor: true });
    }

    await createSession(user.id, context);
    return NextResponse.json({ requiresTwoFactor: false, user: toSafeUser(user) });
  } catch (error) {
    return jsonError(error);
  }
}
