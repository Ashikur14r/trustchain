import { prisma } from '@/lib/prisma';
import { computeChainHash, normalizeIdentifier } from '@/lib/crypto';

export interface OwnershipHop {
  transactionId: string;
  transactionCode: string;
  status: string;
  sellerName: string;
  buyerName: string;
  agreedPriceCents: number;
  confirmedAt: Date | null;
  createdAt: Date;
  chainHash: string;
  previousChainHash: string | null;
  certificateNumber: string | null;
  certificateStatus: string | null;
  flagStatus: string;
  hashValid: boolean;
}

export interface ProvenanceReport {
  serialNumber: string | null;
  imei: string | null;
  isStolenOrBlocked: boolean;
  activeStolenReason: string | null;
  activeFlagStatus: string;
  chainIntegrityValid: boolean;
  totalTransfers: number;
  hops: OwnershipHop[];
}

export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
    public readonly code: string = 'DOMAIN_ERROR'
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

/**
 * Check whether any device matching this serial or IMEI is currently flagged STOLEN or TAMPERED.
 */
export async function findBlockingDeviceFlag(
  serialNumber?: string | null,
  imei?: string | null
) {
  const normSerial = normalizeIdentifier(serialNumber);
  const normImei = normalizeIdentifier(imei);
  if (!normSerial && !normImei) return null;

  const orConditions = [];
  if (normSerial) orConditions.push({ normalizedSerial: normSerial });
  if (normImei) orConditions.push({ normalizedImei: normImei });

  return prisma.device.findFirst({
    where: {
      flagStatus: { in: ['STOLEN', 'TAMPERED'] },
      OR: orConditions,
    },
    include: {
      transaction: { select: { transactionCode: true } },
    },
    orderBy: { flaggedAt: 'desc' },
  });
}

/**
 * Find the most recent CONFIRMED transaction for a device by Serial or IMEI
 * so a resale can automatically extend the cryptographic provenance chain.
 */
export async function findLatestConfirmedTransferForDevice(
  serialNumber?: string | null,
  imei?: string | null
) {
  const normSerial = normalizeIdentifier(serialNumber);
  const normImei = normalizeIdentifier(imei);
  if (!normSerial && !normImei) return null;

  const orConditions = [];
  if (normSerial) orConditions.push({ normalizedSerial: normSerial });
  if (normImei) orConditions.push({ normalizedImei: normImei });

  return prisma.transaction.findFirst({
    where: {
      status: { in: ['CONFIRMED', 'DISPUTED'] },
      device: { OR: orConditions },
    },
    include: { device: true },
    orderBy: { confirmedAt: 'desc' },
  });
}

/**
 * Build and cryptographically verify the complete Ownership History Timeline for a device.
 */
export async function getDeviceProvenance(
  serialNumber?: string | null,
  imei?: string | null
): Promise<ProvenanceReport> {
  const normSerial = normalizeIdentifier(serialNumber);
  const normImei = normalizeIdentifier(imei);

  if (!normSerial && !normImei) {
    return {
      serialNumber: serialNumber ?? null,
      imei: imei ?? null,
      isStolenOrBlocked: false,
      activeStolenReason: null,
      activeFlagStatus: 'NONE',
      chainIntegrityValid: true,
      totalTransfers: 0,
      hops: [],
    };
  }

  const orConditions = [];
  if (normSerial) orConditions.push({ normalizedSerial: normSerial });
  if (normImei) orConditions.push({ normalizedImei: normImei });

  const transactions = await prisma.transaction.findMany({
    where: {
      status: { in: ['CONFIRMED', 'DISPUTED'] },
      device: { OR: orConditions },
    },
    include: {
      seller: { select: { id: true, name: true } },
      buyer: { select: { id: true, name: true } },
      device: { include: { evidence: { select: { fileHash: true } } } },
      certificate: { select: { certificateNumber: true, status: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  let chainIntegrityValid = true;
  let isStolenOrBlocked = false;
  let activeStolenReason: string | null = null;
  let activeFlagStatus = 'NONE';
  let expectedPrevHash: string | null = null;

  const hops: OwnershipHop[] = transactions.map((tx) => {
    const dev = tx.device!;
    const recomputed = computeChainHash({
      previousChainHash: tx.previousChainHash,
      transactionCode: tx.transactionCode,
      sellerId: tx.sellerId,
      buyerId: tx.buyerId,
      brand: dev.brand,
      model: dev.model,
      normalizedSerial: dev.normalizedSerial,
      normalizedImei: dev.normalizedImei,
      agreedPriceCents: dev.agreedPriceCents,
      evidenceHashes: dev.evidence.map((e) => e.fileHash),
    });

    const prevLinkMatches = tx.previousChainHash === expectedPrevHash;
    const hashValid = recomputed === tx.chainHash && prevLinkMatches;
    if (!hashValid) {
      chainIntegrityValid = false;
    }

    expectedPrevHash = tx.chainHash;

    if (dev.flagStatus === 'STOLEN' || dev.flagStatus === 'TAMPERED') {
      isStolenOrBlocked = true;
      activeStolenReason = dev.flagReason ?? 'Device flagged in TrustChain registry.';
      activeFlagStatus = dev.flagStatus;
    } else if (dev.flagStatus === 'DISPUTED' && activeFlagStatus === 'NONE') {
      activeFlagStatus = 'DISPUTED';
    }

    return {
      transactionId: tx.id,
      transactionCode: tx.transactionCode,
      status: tx.status,
      sellerName: tx.seller.name,
      buyerName: tx.buyer.name,
      agreedPriceCents: dev.agreedPriceCents,
      confirmedAt: tx.confirmedAt,
      createdAt: tx.createdAt,
      chainHash: tx.chainHash,
      previousChainHash: tx.previousChainHash,
      certificateNumber: tx.certificate?.certificateNumber ?? null,
      certificateStatus: tx.certificate?.status ?? null,
      flagStatus: dev.flagStatus,
      hashValid,
    };
  });

  return {
    serialNumber: serialNumber ?? null,
    imei: imei ?? null,
    isStolenOrBlocked,
    activeStolenReason,
    activeFlagStatus,
    chainIntegrityValid,
    totalTransfers: hops.length,
    hops,
  };
}
