import QRCode from 'qrcode';
import { prisma } from '@/lib/prisma';
import { hmacVerify, maskEmail, signCertificatePayload } from '@/lib/crypto';
import { getAppUrl } from '@/lib/env';
import { getDeviceProvenance, type ProvenanceReport } from './provenance.service';
import {
  evaluateTrustIntelligence,
  type TrustIntelligenceReport,
} from './trust-intelligence.service';

export function maskHardwareId(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed.length <= 4) return trimmed;
  return `${'•'.repeat(Math.min(10, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export interface VerifiedCertificateResult {
  found: boolean;
  signatureValid: boolean;
  certificate: {
    id: string;
    certificateNumber: string;
    verificationToken: string;
    status: string;
    payloadHash: string;
    signature: string;
    issuedAt: Date;
    revokedAt: Date | null;
    revocationReason: string | null;
    qrCodeSvg: string;
    verifyUrl: string;
  } | null;
  transaction: {
    id: string;
    transactionCode: string;
    status: string;
    confirmedAt: Date | null;
    chainHash: string;
    previousChainHash: string | null;
    sellerName: string;
    sellerEmailMasked: string;
    buyerName: string;
    buyerEmailMasked: string;
    device: {
      deviceType: string;
      brand: string;
      model: string;
      serialNumber: string | null;
      serialNumberMasked: string | null;
      imei: string | null;
      imeiMasked: string | null;
      conditionDescription: string;
      agreedPriceCents: number;
      flagStatus: string;
      flagReason: string | null;
      flaggedAt: Date | null;
      accessories: Array<{ id: string; name: string; condition: string }>;
      evidence: Array<{
        id: string;
        fileName: string;
        evidenceType: string;
        fileHash: string;
        fileSize: number;
      }>;
    } | null;
  } | null;
  provenance: ProvenanceReport | null;
  trustIntelligence: TrustIntelligenceReport | null;
}

export async function generateVerificationQrSvg(verificationToken: string): Promise<{
  qrCodeSvg: string;
  verifyUrl: string;
}> {
  const verifyUrl = `${getAppUrl()}/verify/${encodeURIComponent(verificationToken)}`;
  const qrCodeSvg = await QRCode.toString(verifyUrl, {
    type: 'svg',
    width: 140,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  return { qrCodeSvg, verifyUrl };
}

export async function verifyCertificateByQuery(query: string): Promise<VerifiedCertificateResult> {
  const cleaned = query.trim();
  if (!cleaned || cleaned.length > 128) {
    return {
      found: false,
      signatureValid: false,
      certificate: null,
      transaction: null,
      provenance: null,
      trustIntelligence: null,
    };
  }

  const cert = await prisma.certificate.findFirst({
    where: {
      OR: [{ verificationToken: cleaned }, { certificateNumber: cleaned }],
    },
    include: {
      transaction: {
        include: {
          seller: { select: { id: true, name: true, email: true } },
          buyer: { select: { id: true, name: true, email: true } },
          device: {
            include: {
              accessories: true,
              evidence: true,
            },
          },
        },
      },
    },
  });

  if (!cert || !cert.transaction) {
    return {
      found: false,
      signatureValid: false,
      certificate: null,
      transaction: null,
      provenance: null,
      trustIntelligence: null,
    };
  }

  const tx = cert.transaction;
  const recomputed = signCertificatePayload({
    certificateNumber: cert.certificateNumber,
    verificationToken: cert.verificationToken,
    transactionCode: tx.transactionCode,
    chainHash: tx.chainHash,
    sellerId: tx.sellerId,
    buyerId: tx.buyerId,
    issuedAtIso: cert.issuedAt.toISOString(),
  });

  const signatureValid =
    recomputed.payloadHash === cert.payloadHash &&
    hmacVerify(cert.payloadHash, cert.signature);

  const provenance = tx.device
    ? await getDeviceProvenance(tx.device.serialNumber, tx.device.imei)
    : null;

  const { qrCodeSvg, verifyUrl } = await generateVerificationQrSvg(cert.verificationToken);

  const trustIntelligence = evaluateTrustIntelligence({
    transactionStatus: tx.status,
    certificateStatus: cert.status,
    signatureValid,
    serialNumber: tx.device?.serialNumber,
    imei: tx.device?.imei,
    conditionDescription: tx.device?.conditionDescription,
    agreedPriceCents: tx.device?.agreedPriceCents,
    evidenceCount: tx.device?.evidence.length ?? 0,
    deviceFlagStatus: tx.device?.flagStatus,
    provenance,
  });

  return {
    found: true,
    signatureValid,
    certificate: {
      id: cert.id,
      certificateNumber: cert.certificateNumber,
      verificationToken: cert.verificationToken,
      status: cert.status,
      payloadHash: cert.payloadHash,
      signature: cert.signature,
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
      revocationReason: cert.revocationReason,
      qrCodeSvg,
      verifyUrl,
    },
    transaction: {
      id: tx.id,
      transactionCode: tx.transactionCode,
      status: tx.status,
      confirmedAt: tx.confirmedAt,
      chainHash: tx.chainHash,
      previousChainHash: tx.previousChainHash,
      sellerName: tx.seller.name,
      sellerEmailMasked: maskEmail(tx.seller.email),
      buyerName: tx.buyer.name,
      buyerEmailMasked: maskEmail(tx.buyer.email),
      device: tx.device
        ? {
            deviceType: tx.device.deviceType,
            brand: tx.device.brand,
            model: tx.device.model,
            serialNumber: tx.device.serialNumber,
            serialNumberMasked: maskHardwareId(tx.device.serialNumber),
            imei: tx.device.imei,
            imeiMasked: maskHardwareId(tx.device.imei),
            conditionDescription: tx.device.conditionDescription,
            agreedPriceCents: tx.device.agreedPriceCents,
            flagStatus: tx.device.flagStatus,
            flagReason: tx.device.flagReason,
            flaggedAt: tx.device.flaggedAt,
            accessories: tx.device.accessories.map((a) => ({
              id: a.id,
              name: a.name,
              condition: a.condition,
            })),
            evidence: tx.device.evidence.map((e) => ({
              id: e.id,
              fileName: e.fileName,
              evidenceType: e.evidenceType,
              fileHash: e.fileHash,
              fileSize: e.fileSize,
            })),
          }
        : null,
    },
    provenance,
    trustIntelligence,
  };
}
