import { NextResponse } from 'next/server';
import { assertSameOrigin, getCurrentUser } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { jsonError } from '@/lib/http';
import { twoFactorCodeSchema } from '@/lib/schemas';
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
} from '@/services/auth.service';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const data = await beginTwoFactorSetup(user.id);
    return NextResponse.json(data);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { code } = twoFactorCodeSchema.parse(body);
    const context = extractRequestContext(request, user.id);

    const { recoveryCodes } = await confirmTwoFactorSetup({
      userId: user.id,
      code,
      context,
    });

    return NextResponse.json({ enabled: true, recoveryCodes });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!assertSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const currentPassword = String(body?.currentPassword ?? '');
    const context = extractRequestContext(request, user.id);

    await disableTwoFactor({ userId: user.id, currentPassword, context });
    return NextResponse.json({ enabled: false });
  } catch (error) {
    return jsonError(error);
  }
}
