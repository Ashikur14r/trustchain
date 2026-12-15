import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { extractRequestContext, recordAudit } from '@/lib/audit';
import { jsonError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { readVerifiedEvidenceBuffer } from '@/lib/storage';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await context.params;
    const evidence = await prisma.evidence.findUnique({
      where: { id },
      include: { device: { include: { transaction: true } } },
    });

    if (!evidence || !evidence.device?.transaction) {
      return NextResponse.json({ error: 'Evidence not found.' }, { status: 404 });
    }

    const tx = evidence.device.transaction;
    if (tx.sellerId !== user.id && tx.buyerId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    let fileData;
    try {
      fileData = await readVerifiedEvidenceBuffer(evidence.filePath, evidence.fileHash);
    } catch {
      return NextResponse.json(
        { error: 'Evidence file is missing from storage.' },
        { status: 404 }
      );
    }

    if (!fileData.integrityValid) {
      return NextResponse.json(
        { error: 'Integrity check failed: stored file hash does not match SHA-256 record.' },
        { status: 409 }
      );
    }

    await recordAudit({
      entityType: 'EVIDENCE',
      entityId: evidence.id,
      action: 'evidence.downloaded',
      metadata: { fileName: evidence.fileName, fileHash: evidence.fileHash },
      context: extractRequestContext(request, user.id),
    });

    return new NextResponse(new Uint8Array(fileData.buffer), {
      status: 200,
      headers: {
        'Content-Type': evidence.mimeType,
        'Content-Disposition': `attachment; filename="${evidence.fileName}"`,
        'X-Content-Type-Options': 'nosniff',
        'X-TrustChain-SHA256': evidence.fileHash,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
