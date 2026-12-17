import { NextResponse } from 'next/server';
import { getClientIp, jsonError } from '@/lib/http';
import { checkRateLimit } from '@/lib/rate-limit';
import { verifyCertificateByQuery } from '@/services/certificate.service';

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const rl = checkRateLimit(`verify:${getClientIp(request)}`, 30, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before verifying again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const { token } = await context.params;
    const result = await verifyCertificateByQuery(decodeURIComponent(token));

    // Redact full serial/IMEI in unauthenticated public API responses to prevent scraping
    const publicResult =
      result.found && result.transaction?.device
        ? {
            ...result,
            transaction: {
              ...result.transaction,
              device: {
                ...result.transaction.device,
                serialNumber: result.transaction.device.serialNumberMasked,
                imei: result.transaction.device.imeiMasked,
              },
            },
            provenance: result.provenance
              ? {
                  ...result.provenance,
                  serialNumber: result.transaction.device.serialNumberMasked,
                  imei: result.transaction.device.imeiMasked,
                }
              : null,
          }
        : result;

    return NextResponse.json(publicResult, {
      status: result.found ? 200 : 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return jsonError(error);
  }
}
