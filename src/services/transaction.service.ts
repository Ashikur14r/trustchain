import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  computeChainHash,
  normalizeIdentifier,
  randomHex,
  signCertificatePayload,
} from '@/lib/crypto';
import { recordAudit, type AuditContext } from '@/lib/audit';
import { saveEvidenceBuffer, type StoredFileResult } from '@/lib/storage';
import {
  DomainError,
  findBlockingDeviceFlag,
  findLatestConfirmedTransferForDevice,
} from './provenance.service';

export interface UploadedEvidenceInput {
  originalName: string;
  buffer: Buffer;
  evidenceType: string;
  description?: string | null;
}

export interface CreateTransactionInput {
  sellerId: string;
  buyerEmail: string;
  deviceType: string;
  brand: string;
  model: string;
  serialNumber?: string | null;
  imei?: string | null;
  agreedPrice: number;
  conditionDescription: string;
  sellerNotes?: string | null;
  accessories: Array<{ name: string; condition: string }>;
  evidenceFiles?: UploadedEvidenceInput[];
  context?: AuditContext;
}

function generateTransactionCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TC-${year}-${suffix}`;
}

function generateCertificateNumber(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TC-CERT-${year}-${suffix}`;
}

export async function createTransaction(input: CreateTransactionInput) {
  const buyer = await prisma.user.findUnique({
    where: { email: input.buyerEmail.trim().toLowerCase() },
  });

  if (!buyer) {
    throw new DomainError(
      'No registered TrustChain account was found for that buyer email.',
      422,
      'BUYER_NOT_FOUND'
    );
  }

  if (buyer.id === input.sellerId) {
    throw new DomainError(
      'You cannot initiate a device transfer with yourself as the buyer.',
      422,
      'SELF_TRANSFER_FORBIDDEN'
    );
  }

  // Game-changer security check: Block resale of STOLEN / TAMPERED devices
  const blockingFlag = await findBlockingDeviceFlag(input.serialNumber, input.imei);
  if (blockingFlag) {
    throw new DomainError(
      `Transfer blocked: this device identifier is flagged as ${blockingFlag.flagStatus} in TrustChain (Ref: ${blockingFlag.transaction.transactionCode}).`,
      409,
      'DEVICE_FLAGGED_STOLEN'
    );
  }

  // Provenance check: Link to previous confirmed transfer if device has prior ownership history
  const priorTransfer = await findLatestConfirmedTransferForDevice(
    input.serialNumber,
    input.imei
  );

  // Enforce strict ownership continuity: only the verified current owner can resell a registered device
  if (priorTransfer && priorTransfer.buyerId !== input.sellerId) {
    throw new DomainError(
      'Ownership conflict: this Serial/IMEI is currently registered to another verified owner and cannot be resold by this account.',
      403,
      'NOT_CURRENT_OWNER'
    );
  }

  const transactionCode = generateTransactionCode();
  const normalizedSerial = normalizeIdentifier(input.serialNumber);
  const normalizedImei = normalizeIdentifier(input.imei);
  const agreedPriceCents = Math.round(input.agreedPrice * 100);

  // Save evidence files first so their SHA-256 hashes are bound into the chain hash!
  const storedEvidence: Array<
    StoredFileResult & { evidenceType: string; description: string | null }
  > = [];
  for (const item of input.evidenceFiles ?? []) {
    const saved = await saveEvidenceBuffer(transactionCode, item.originalName, item.buffer);
    storedEvidence.push({
      ...saved,
      evidenceType: item.evidenceType || 'condition',
      description: item.description ?? null,
    });
  }

  const previousChainHash = priorTransfer?.chainHash ?? null;
  const chainHash = computeChainHash({
    previousChainHash,
    transactionCode,
    sellerId: input.sellerId,
    buyerId: buyer.id,
    brand: input.brand,
    model: input.model,
    normalizedSerial,
    normalizedImei,
    agreedPriceCents,
    evidenceHashes: storedEvidence.map((e) => e.fileHash),
  });

  const transaction = await prisma.$transaction(async (tx) => {
    const created = await tx.transaction.create({
      data: {
        transactionCode,
        sellerId: input.sellerId,
        buyerId: buyer.id,
        status: 'PENDING',
        sellerNotes: input.sellerNotes ?? null,
        previousTransactionId: priorTransfer?.id ?? null,
        previousChainHash,
        chainHash,
        device: {
          create: {
            deviceType: input.deviceType,
            brand: input.brand,
            model: input.model,
            serialNumber: input.serialNumber?.trim() || null,
            normalizedSerial,
            imei: input.imei?.trim() || null,
            normalizedImei,
            conditionDescription: input.conditionDescription,
            agreedPriceCents,
            accessories: {
              create: input.accessories
                .filter((a) => a.name.trim().length > 0)
                .map((a) => ({
                  name: a.name.trim(),
                  condition: a.condition.trim() || 'Good',
                })),
            },
            evidence: {
              create: storedEvidence.map((ev) => ({
                uploadedByUserId: input.sellerId,
                filePath: ev.filePath,
                fileName: ev.fileName,
                mimeType: ev.mimeType,
                fileSize: ev.fileSize,
                evidenceType: ev.evidenceType,
                description: ev.description,
                fileHash: ev.fileHash,
              })),
            },
          },
        },
      },
      include: {
        device: { include: { accessories: true, evidence: true } },
        seller: { select: { id: true, name: true, email: true } },
        buyer: { select: { id: true, name: true, email: true } },
      },
    });

    return created;
  });

  await recordAudit({
    entityType: 'TRANSACTION',
    entityId: transaction.id,
    action: 'transaction.created',
    metadata: {
      transactionCode: transaction.transactionCode,
      linkedPreviousTransactionId: priorTransfer?.id ?? null,
      evidenceCount: storedEvidence.length,
    },
    context: input.context,
  });

  return transaction;
}

export async function confirmTransaction(params: {
  transactionId: string;
  actorUserId: string;
  buyerNotes?: string | null;
  context?: AuditContext;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findUnique({
      where: { id: params.transactionId },
      include: { device: true, certificate: true },
    });

    if (!existing) {
      throw new DomainError('Transaction not found.', 404, 'NOT_FOUND');
    }
    if (existing.buyerId !== params.actorUserId) {
      throw new DomainError(
        'Only the designated buyer can confirm this transfer.',
        403,
        'FORBIDDEN'
      );
    }
    if (existing.status !== 'PENDING') {
      throw new DomainError(
        `Cannot confirm transaction because its status is ${existing.status}.`,
        409,
        'INVALID_STATE'
      );
    }

    // Re-check stolen flag at confirmation time to prevent race conditions
    if (existing.device) {
      const blocking = await findBlockingDeviceFlag(
        existing.device.serialNumber,
        existing.device.imei
      );
      if (blocking) {
        throw new DomainError(
          'Confirmation blocked: this device has been flagged as STOLEN or TAMPERED.',
          409,
          'DEVICE_FLAGGED_STOLEN'
        );
      }
    }

    const now = new Date();
    // Atomic conditional update prevents double-confirm race conditions
    const updatedCount = await tx.transaction.updateMany({
      where: { id: existing.id, status: 'PENDING' },
      data: {
        status: 'CONFIRMED',
        buyerNotes: params.buyerNotes?.trim() || 'Transfer verified and accepted by buyer.',
        confirmedAt: now,
      },
    });

    if (updatedCount.count !== 1) {
      throw new DomainError('Transaction was already processed.', 409, 'RACE_CONFLICT');
    }

    const certificateNumber = generateCertificateNumber();
    const verificationToken = `verify-${randomHex(24)}`;
    const { payloadHash, signature } = signCertificatePayload({
      certificateNumber,
      verificationToken,
      transactionCode: existing.transactionCode,
      chainHash: existing.chainHash,
      sellerId: existing.sellerId,
      buyerId: existing.buyerId,
      issuedAtIso: now.toISOString(),
    });

    const certificate = await tx.certificate.create({
      data: {
        transactionId: existing.id,
        certificateNumber,
        verificationToken,
        status: 'ACTIVE',
        payloadHash,
        signature,
        issuedAt: now,
      },
    });

    const updatedTx = await tx.transaction.findUniqueOrThrow({
      where: { id: existing.id },
      include: { device: true, certificate: true },
    });

    return { transaction: updatedTx, certificate };
  });

  await recordAudit({
    entityType: 'TRANSACTION',
    entityId: result.transaction.id,
    action: 'transaction.confirmed',
    metadata: {
      certificateNumber: result.certificate.certificateNumber,
      payloadHash: result.certificate.payloadHash,
    },
    context: params.context,
  });

  return result;
}

export async function cancelTransaction(params: {
  transactionId: string;
  actorUserId: string;
  cancelReason: string;
  context?: AuditContext;
}) {
  const existing = await prisma.transaction.findUnique({
    where: { id: params.transactionId },
  });

  if (!existing) {
    throw new DomainError('Transaction not found.', 404, 'NOT_FOUND');
  }
  if (existing.sellerId !== params.actorUserId && existing.buyerId !== params.actorUserId) {
    throw new DomainError('Unauthorized action on this transaction.', 403, 'FORBIDDEN');
  }
  if (existing.status !== 'PENDING') {
    throw new DomainError('Only pending transactions can be cancelled.', 409, 'INVALID_STATE');
  }

  const updated = await prisma.transaction.update({
    where: { id: existing.id },
    data: {
      status: 'CANCELLED',
      cancelReason: params.cancelReason.trim(),
      cancelledAt: new Date(),
    },
  });

  await recordAudit({
    entityType: 'TRANSACTION',
    entityId: existing.id,
    action: 'transaction.cancelled',
    metadata: { reason: params.cancelReason.trim() },
    context: params.context,
  });

  return updated;
}

export async function openDispute(params: {
  transactionId: string;
  actorUserId: string;
  type: 'DISPUTED' | 'TAMPERED';
  reason: string;
  context?: AuditContext;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findUnique({
      where: { id: params.transactionId },
      include: { device: true, certificate: true },
    });

    if (!existing) {
      throw new DomainError('Transaction not found.', 404, 'NOT_FOUND');
    }
    if (existing.sellerId !== params.actorUserId && existing.buyerId !== params.actorUserId) {
      throw new DomainError('Only transaction participants can open a dispute.', 403, 'FORBIDDEN');
    }
    if (existing.status !== 'CONFIRMED') {
      throw new DomainError(
        'Disputes can only be opened on confirmed transactions.',
        409,
        'INVALID_STATE'
      );
    }

    const now = new Date();
    const dispute = await tx.dispute.create({
      data: {
        transactionId: existing.id,
        openedByUserId: params.actorUserId,
        type: params.type,
        status: 'OPEN',
        reason: params.reason.trim(),
      },
    });

    await tx.transaction.update({
      where: { id: existing.id },
      data: { status: 'DISPUTED', disputedAt: now },
    });

    if (existing.device && existing.device.flagStatus !== 'STOLEN') {
      await tx.device.update({
        where: { id: existing.device.id },
        data: {
          flagStatus: params.type,
          flagReason: params.reason.trim(),
          flaggedByUserId: params.actorUserId,
          flaggedAt: now,
        },
      });
    }

    if (existing.certificate && existing.certificate.status === 'ACTIVE') {
      await tx.certificate.update({
        where: { id: existing.certificate.id },
        data: { status: 'DISPUTED' },
      });
    }

    return dispute;
  });

  await recordAudit({
    entityType: 'TRANSACTION',
    entityId: params.transactionId,
    action: 'transaction.disputed',
    metadata: { disputeId: result.id, type: params.type, reason: params.reason.trim() },
    context: params.context,
  });

  return result;
}

export async function resolveDispute(params: {
  disputeId: string;
  actorUserId: string;
  resolutionNotes: string;
  outcome: 'RESOLVED' | 'DISMISSED';
  context?: AuditContext;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const dispute = await tx.dispute.findUnique({
      where: { id: params.disputeId },
      include: {
        transaction: { include: { device: true, certificate: true } },
      },
    });

    if (!dispute) {
      throw new DomainError('Dispute not found.', 404, 'NOT_FOUND');
    }
    const { transaction } = dispute;
    if (dispute.openedByUserId !== params.actorUserId) {
      throw new DomainError(
        'Only the participant who opened this dispute can mark it resolved or dismissed.',
        403,
        'FORBIDDEN'
      );
    }
    if (dispute.status !== 'OPEN') {
      throw new DomainError('This dispute is already closed.', 409, 'INVALID_STATE');
    }

    const updatedDispute = await tx.dispute.update({
      where: { id: dispute.id },
      data: {
        status: params.outcome,
        resolutionNotes: params.resolutionNotes.trim(),
        resolvedByUserId: params.actorUserId,
        resolvedAt: new Date(),
      },
    });

    // If no other open disputes remain, restore transaction & certificate (unless stolen/revoked)
    const remainingOpen = await tx.dispute.count({
      where: { transactionId: transaction.id, status: 'OPEN' },
    });

    if (remainingOpen === 0) {
      await tx.transaction.update({
        where: { id: transaction.id },
        data: { status: 'CONFIRMED' },
      });

      if (transaction.device && transaction.device.flagStatus !== 'STOLEN') {
        await tx.device.update({
          where: { id: transaction.device.id },
          data: { flagStatus: 'NONE', flagReason: null, flaggedAt: null, flaggedByUserId: null },
        });
      }

      if (transaction.certificate && transaction.certificate.status === 'DISPUTED') {
        await tx.certificate.update({
          where: { id: transaction.certificate.id },
          data: { status: 'ACTIVE' },
        });
      }
    }

    return updatedDispute;
  });

  await recordAudit({
    entityType: 'TRANSACTION',
    entityId: result.transactionId,
    action: 'dispute.resolved',
    metadata: { disputeId: result.id, outcome: params.outcome },
    context: params.context,
  });

  return result;
}

export async function flagDeviceStolen(params: {
  transactionId: string;
  actorUserId: string;
  reason: string;
  context?: AuditContext;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findUnique({
      where: { id: params.transactionId },
      include: { device: true, certificate: true },
    });

    if (!existing || !existing.device) {
      throw new DomainError('Transaction or device not found.', 404, 'NOT_FOUND');
    }
    // Only the verified current owner (buyer of a confirmed/disputed transfer) can report stolen
    if (existing.buyerId !== params.actorUserId) {
      throw new DomainError(
        'Only the verified current owner (buyer) can report this device as stolen.',
        403,
        'FORBIDDEN'
      );
    }
    if (!['CONFIRMED', 'DISPUTED'].includes(existing.status)) {
      throw new DomainError(
        'Only confirmed ownership records can be flagged as stolen.',
        409,
        'INVALID_STATE'
      );
    }
    if (!existing.device.normalizedSerial && !existing.device.normalizedImei) {
      throw new DomainError(
        'A Serial Number or IMEI is required to issue a global stolen-device flag.',
        422,
        'MISSING_HARDWARE_ID'
      );
    }

    // Verify this transaction is still the latest confirmed ownership record in the chain
    const latestTransfer = await findLatestConfirmedTransferForDevice(
      existing.device.serialNumber,
      existing.device.imei
    );
    if (latestTransfer && latestTransfer.id !== existing.id) {
      throw new DomainError(
        'Ownership has already been transferred to a newer owner. Only the current verified owner can report this device stolen.',
        403,
        'NOT_CURRENT_OWNER'
      );
    }

    const now = new Date();
    const device = await tx.device.update({
      where: { id: existing.device.id },
      data: {
        flagStatus: 'STOLEN',
        flagReason: params.reason.trim(),
        flaggedByUserId: params.actorUserId,
        flaggedAt: now,
      },
    });

    if (existing.certificate) {
      await tx.certificate.update({
        where: { id: existing.certificate.id },
        data: {
          status: 'REVOKED',
          revokedAt: now,
          revocationReason: `Device reported stolen: ${params.reason.trim()}`,
          revokedByUserId: params.actorUserId,
        },
      });
    }

    return device;
  });

  await recordAudit({
    entityType: 'DEVICE',
    entityId: result.id,
    action: 'device.flagged_stolen',
    metadata: {
      transactionId: params.transactionId,
      serial: result.normalizedSerial,
      imei: result.normalizedImei,
      reason: params.reason.trim(),
    },
    context: params.context,
  });

  return result;
}

export async function clearDeviceStolenFlag(params: {
  transactionId: string;
  actorUserId: string;
  reason: string;
  context?: AuditContext;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.transaction.findUnique({
      where: { id: params.transactionId },
      include: { device: true, certificate: true },
    });

    if (!existing || !existing.device) {
      throw new DomainError('Transaction or device not found.', 404, 'NOT_FOUND');
    }
    if (existing.buyerId !== params.actorUserId) {
      throw new DomainError(
        'Only the verified owner who reported the theft can clear the stolen flag.',
        403,
        'FORBIDDEN'
      );
    }
    if (existing.device.flagStatus !== 'STOLEN') {
      throw new DomainError('Device is not currently flagged as stolen.', 409, 'INVALID_STATE');
    }

    const device = await tx.device.update({
      where: { id: existing.device.id },
      data: {
        flagStatus: 'NONE',
        flagReason: null,
        flaggedAt: null,
        flaggedByUserId: null,
      },
    });

    if (existing.certificate && existing.certificate.status === 'REVOKED') {
      await tx.certificate.update({
        where: { id: existing.certificate.id },
        data: {
          status: existing.status === 'DISPUTED' ? 'DISPUTED' : 'ACTIVE',
          revokedAt: null,
          revocationReason: null,
          revokedByUserId: null,
        },
      });
    }

    return device;
  });

  await recordAudit({
    entityType: 'DEVICE',
    entityId: result.id,
    action: 'device.flag_cleared',
    metadata: { transactionId: params.transactionId, reason: params.reason.trim() },
    context: params.context,
  });

  return result;
}
