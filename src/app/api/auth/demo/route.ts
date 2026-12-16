import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  assertSameOrigin,
  createSession,
  destroyCurrentSession,
  toSafeUser,
} from '@/lib/auth';
import { extractRequestContext, recordAudit } from '@/lib/audit';
import { isDemoModeEnabled } from '@/lib/env';
import { getClientIp, jsonError } from '@/lib/http';
import { checkRateLimit } from '@/lib/rate-limit';
import { getDemoUser } from '@/services/demo.service';

const demoLoginSchema = z
  .object({
    persona: z.enum(['alice', 'bob', 'charlie']).optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    if (!isDemoModeEnabled()) {
      return NextResponse.json(
        { error: 'Demo mode is disabled on this server.' },
        { status: 403 }
      );
    }

    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`demo:${ip}`, 30, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many demo login requests. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    let rawBody: unknown = undefined;
    const text = await request.text();
    if (text.trim()) {
      rawBody = JSON.parse(text);
    }
    const parsed = demoLoginSchema.parse(rawBody);

    const { user, persona } = await getDemoUser(parsed?.persona);
    const context = extractRequestContext(request, user.id);

    await destroyCurrentSession();
    await createSession(user.id, context);

    await recordAudit({
      entityType: 'USER',
      entityId: user.id,
      action: 'auth.demo_login',
      metadata: { persona: persona.key },
      context,
    });

    return NextResponse.json({
      user: toSafeUser(user),
      persona,
    });
  } catch (error) {
    return jsonError(error);
  }
}
