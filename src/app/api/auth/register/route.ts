import { NextResponse } from 'next/server';
import { assertSameOrigin, createSession, toSafeUser } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { getClientIp, jsonError } from '@/lib/http';
import { checkRateLimit } from '@/lib/rate-limit';
import { registerSchema } from '@/lib/schemas';
import { registerUser } from '@/services/auth.service';

export async function POST(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const rl = checkRateLimit(`register:${getClientIp(request)}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const context = extractRequestContext(request);
    const user = await registerUser({ ...parsed, context });

    await createSession(user.id, context);

    return NextResponse.json({ user: toSafeUser(user) }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
