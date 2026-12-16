import { NextResponse } from 'next/server';
import {
  assertSameOrigin,
  destroyAllUserSessions,
  createSession,
  getCurrentUser,
  toSafeUser,
} from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { jsonError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { changePasswordSchema, updateProfileSchema } from '@/lib/schemas';
import { isDemoEmail } from '@/lib/demo';

export async function PATCH(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: parsed.name },
    });

    return NextResponse.json({ user: toSafeUser(updated) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
    const safeUser = await getCurrentUser();
    if (!safeUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (isDemoEmail(safeUser.email)) {
      return NextResponse.json(
        { error: 'Password changes are disabled for demo accounts.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = changePasswordSchema.parse(body);

    const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: safeUser.id } });
    if (!verifyPassword(parsed.currentPassword, dbUser.passwordHash)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 403 });
    }

    await prisma.user.update({
      where: { id: dbUser.id },
      data: { passwordHash: hashPassword(parsed.newPassword) },
    });

    // Rotate all existing sessions for security
    await destroyAllUserSessions(dbUser.id);
    const context = extractRequestContext(request, dbUser.id);
    await createSession(dbUser.id, context);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
