import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { jsonError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { getDeviceProvenance } from '@/services/provenance.service';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await context.params;
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        device: { include: { accessories: true, evidence: true } },
        seller: { select: { id: true, name: true, email: true } },
        buyer: { select: { id: true, name: true, email: true } },
        certificate: true,
        disputes: {
          include: {
            openedByUser: { select: { id: true, name: true } },
            resolvedByUser: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    if (transaction.sellerId !== user.id && transaction.buyerId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const provenance = transaction.device
      ? await getDeviceProvenance(transaction.device.serialNumber, transaction.device.imei)
      : null;

    const auditLogs = await prisma.auditLog.findMany({
      where: {
        OR: [
          { entityType: 'TRANSACTION', entityId: transaction.id },
          ...(transaction.device
            ? [{ entityType: 'DEVICE', entityId: transaction.device.id }]
            : []),
        ],
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return NextResponse.json({ transaction, provenance, auditLogs });
  } catch (error) {
    return jsonError(error);
  }
}
