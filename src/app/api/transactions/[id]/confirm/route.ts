import { NextResponse } from 'next/server';
import { assertSameOrigin, getCurrentUser } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { jsonError } from '@/lib/http';
import { confirmTransactionSchema } from '@/lib/schemas';
import { confirmTransaction } from '@/services/transaction.service';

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
    const body = await request.json().catch(() => ({}));
    const parsed = confirmTransactionSchema.parse(body);

    const result = await confirmTransaction({
      transactionId: id,
      actorUserId: user.id,
      buyerNotes: parsed.buyerNotes,
      context: extractRequestContext(request, user.id),
    });

    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
