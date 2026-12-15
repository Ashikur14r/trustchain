import { NextResponse } from 'next/server';
import { assertSameOrigin, getCurrentUser } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { jsonError } from '@/lib/http';
import { cancelTransactionSchema } from '@/lib/schemas';
import { cancelTransaction } from '@/services/transaction.service';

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
    const parsed = cancelTransactionSchema.parse(body);

    const transaction = await cancelTransaction({
      transactionId: id,
      actorUserId: user.id,
      cancelReason: parsed.cancelReason,
      context: extractRequestContext(request, user.id),
    });

    return NextResponse.json({ transaction });
  } catch (error) {
    return jsonError(error);
  }
}
