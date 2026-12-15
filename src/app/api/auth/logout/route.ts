import { NextResponse } from 'next/server';
import { assertSameOrigin, destroyCurrentSession } from '@/lib/auth';

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  await destroyCurrentSession();
  return NextResponse.json({ ok: true });
}
