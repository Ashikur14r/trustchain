import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { DomainError } from '@/services/provenance.service';

export function jsonError(error: unknown) {
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return NextResponse.json(
      {
        error: first?.message || 'Validation failed.',
        code: 'VALIDATION_ERROR',
        issues: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
      { status: 422 }
    );
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: 'Malformed JSON request body.', code: 'INVALID_JSON' },
      { status: 400 }
    );
  }
  console.error('[TrustChain API Error]', error);
  return NextResponse.json(
    { error: 'An unexpected server error occurred.', code: 'INTERNAL_ERROR' },
    { status: 500 }
  );
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return 'local';
}
