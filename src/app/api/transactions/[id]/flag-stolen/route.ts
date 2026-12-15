import { NextResponse } from 'next/server';
import { assertSameOrigin, getCurrentUser } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { jsonError } from '@/lib/http';
import { clearStolenSchema, flagStolenSchema } from '@/lib/schemas';
import {
  clearDeviceStolenFlag,
  flagDeviceStolen,
} from '@/services/transaction.service';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await context.params;
    const body = await request.json();
    const parsed = flagStolenSchema.parse(body);

    const device = await flagDeviceStolen({
      transactionId: id,
      actorUserId: user.id,
      reason: parsed.reason,
      context: extractRequestContext(request, user.id),
    });

    return NextResponse.json({ device });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await context.params;
    const body = await request.json();
    const parsed = clearStolenSchema.parse(body);

    const device = await clearDeviceStolenFlag({
      transactionId: id,
      actorUserId: user.id,
      reason: parsed.reason,
      context: extractRequestContext(request, user.id),
    });

    return NextResponse.json({ device });
  } catch (error) {
    return jsonError(error);
  }
}
