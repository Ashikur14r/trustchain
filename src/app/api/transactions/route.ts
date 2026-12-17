import { NextResponse } from 'next/server';
import { assertSameOrigin, getCurrentUser } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { getClientIp, jsonError } from '@/lib/http';
import { checkRateLimit } from '@/lib/rate-limit';
import { prisma } from '@/lib/prisma';
import { createTransactionSchema, MAX_EVIDENCE_FILES } from '@/lib/schemas';
import {
  createTransaction,
  type UploadedEvidenceInput,
} from '@/services/transaction.service';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rl = checkRateLimit(`tx-create:${user.id}:${getClientIp(request)}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many transfer creation requests. Please wait a moment before creating another.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    const where: Record<string, unknown> = {};
    if (role === 'seller') {
      where.sellerId = user.id;
    } else if (role === 'buyer') {
      where.buyerId = user.id;
    } else {
      where.OR = [{ sellerId: user.id }, { buyerId: user.id }];
    }

    if (status && ['PENDING', 'CONFIRMED', 'CANCELLED', 'DISPUTED'].includes(status)) {
      where.status = status;
    }

    if (search) {
      where.AND = [
        {
          OR: [
            { transactionCode: { contains: search } },
            { device: { brand: { contains: search } } },
            { device: { model: { contains: search } } },
            { device: { serialNumber: { contains: search } } },
            { device: { imei: { contains: search } } },
          ],
        },
      ];
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        device: true,
        seller: { select: { id: true, name: true, email: true } },
        buyer: { select: { id: true, name: true, email: true } },
        certificate: { select: { id: true, certificateNumber: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ transactions });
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

    const rl = checkRateLimit(`tx-create:${user.id}:${getClientIp(request)}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many transfer creation requests. Please wait a moment before creating another.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let payload: Record<string, unknown>;
    const evidenceFiles: UploadedEvidenceInput[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawAccessories = formData.get('accessories');
      let accessories: Array<{ name: string; condition: string }> = [];
      if (typeof rawAccessories === 'string' && rawAccessories.trim()) {
        accessories = JSON.parse(rawAccessories);
      }

      payload = {
        buyerEmail: String(formData.get('buyerEmail') ?? ''),
        deviceType: String(formData.get('deviceType') ?? ''),
        brand: String(formData.get('brand') ?? ''),
        model: String(formData.get('model') ?? ''),
        serialNumber: formData.get('serialNumber')
          ? String(formData.get('serialNumber'))
          : null,
        imei: formData.get('imei') ? String(formData.get('imei')) : null,
        agreedPrice: formData.get('agreedPrice'),
        conditionDescription: String(formData.get('conditionDescription') ?? ''),
        sellerNotes: formData.get('sellerNotes') ? String(formData.get('sellerNotes')) : null,
        accessories,
      };

      const files = formData.getAll('evidenceFiles');
      const types = formData.getAll('evidenceTypes');
      const descriptions = formData.getAll('evidenceDescriptions');

      if (files.length > MAX_EVIDENCE_FILES) {
        return NextResponse.json(
          { error: `You can upload at most ${MAX_EVIDENCE_FILES} evidence files.` },
          { status: 422 }
        );
      }

      for (let i = 0; i < files.length; i++) {
        const entry = files[i];
        if (entry instanceof File && entry.size > 0) {
          const arrayBuffer = await entry.arrayBuffer();
          evidenceFiles.push({
            originalName: entry.name,
            buffer: Buffer.from(arrayBuffer),
            evidenceType: typeof types[i] === 'string' ? String(types[i]) : 'condition',
            description: typeof descriptions[i] === 'string' ? String(descriptions[i]) : null,
          });
        }
      }
    } else {
      payload = await request.json();
    }

    const parsed = createTransactionSchema.parse(payload);
    const context = extractRequestContext(request, user.id);

    const transaction = await createTransaction({
      sellerId: user.id,
      buyerEmail: parsed.buyerEmail,
      deviceType: parsed.deviceType,
      brand: parsed.brand,
      model: parsed.model,
      serialNumber: parsed.serialNumber,
      imei: parsed.imei,
      agreedPrice: parsed.agreedPrice,
      conditionDescription: parsed.conditionDescription,
      sellerNotes: parsed.sellerNotes,
      accessories: parsed.accessories,
      evidenceFiles,
      context,
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
