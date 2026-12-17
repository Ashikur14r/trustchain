import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ShieldCheck, ArrowLeft, ExternalLink } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateVerificationQrSvg } from '@/services/certificate.service';
import { getDeviceProvenance } from '@/services/provenance.service';
import { AppShell } from '@/components/AppShell';
import { PrintButton } from '@/components/PrintButton';
import { CopyButton } from '@/components/CopyButton';
import { ProofExportActions, type CryptographicProofBundle } from '@/components/ProofExportActions';
import { CertificateStatusBadge, formatMoney } from '@/components/StatusBadge';
import { OwnershipTimeline } from '@/components/OwnershipTimeline';
import { evaluateTrustIntelligence } from '@/services/trust-intelligence.service';

export default async function CertificateShowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { id } = await params;
  const cert = await prisma.certificate.findUnique({
    where: { id },
    include: {
      transaction: {
        include: {
          seller: { select: { id: true, name: true, email: true } },
          buyer: { select: { id: true, name: true, email: true } },
          device: { include: { accessories: true, evidence: true } },
        },
      },
    },
  });

  if (!cert) notFound();
  if (cert.transaction.sellerId !== user.id && cert.transaction.buyerId !== user.id) {
    redirect('/certificates');
  }

  const { qrCodeSvg, verifyUrl } = await generateVerificationQrSvg(cert.verificationToken);
  const provenance = cert.transaction.device
    ? await getDeviceProvenance(
        cert.transaction.device.serialNumber,
        cert.transaction.device.imei
      )
    : null;

  const trustReport = evaluateTrustIntelligence({
    transactionStatus: cert.transaction.status,
    certificateStatus: cert.status,
    signatureValid: true,
    serialNumber: cert.transaction.device?.serialNumber,
    imei: cert.transaction.device?.imei,
    conditionDescription: cert.transaction.device?.conditionDescription,
    agreedPriceCents: cert.transaction.device?.agreedPriceCents,
    evidenceCount: cert.transaction.device?.evidence.length ?? 0,
    deviceFlagStatus: cert.transaction.device?.flagStatus,
    provenance,
  });

  const proofBundle: CryptographicProofBundle = {
    schema: 'trustchain.proof.v1',
    exportedAt: new Date().toISOString(),
    architectureNote:
      'Append-only SHA-256 hash chain + HMAC-SHA256 certificate attestation. Independently verify evidence files offline using sha256sum or browser Web Crypto.',
    certificate: {
      certificateNumber: cert.certificateNumber,
      status: cert.status,
      issuedAt: cert.issuedAt.toISOString(),
      payloadHash: cert.payloadHash,
      hmacSignature: cert.signature,
      verifyUrl,
    },
    transaction: {
      transactionCode: cert.transaction.transactionCode,
      status: cert.transaction.status,
      chainHash: cert.transaction.chainHash,
      previousChainHash: cert.transaction.previousChainHash,
    },
    hardware: cert.transaction.device
      ? {
          brand: cert.transaction.device.brand,
          model: cert.transaction.device.model,
          deviceType: cert.transaction.device.deviceType,
          serialNumber: cert.transaction.device.serialNumber,
          imei: cert.transaction.device.imei,
          flagStatus: cert.transaction.device.flagStatus,
        }
      : null,
    evidenceHashes:
      cert.transaction.device?.evidence.map((e) => ({
        fileName: e.fileName,
        evidenceType: e.evidenceType,
        sha256: e.fileHash,
      })) ?? [],
    trustScore: {
      score: trustReport.score,
      grade: trustReport.grade,
      riskLevel: trustReport.riskLevel,
    },
  };

  return (
    <AppShell user={user}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/certificates"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Certificates
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <ProofExportActions bundle={proofBundle} />
            <Link
              href={`/verify/${encodeURIComponent(cert.verificationToken)}`}
              target="_blank"
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition"
            >
              Public Verification <ExternalLink className="w-4 h-4" />
            </Link>
            <PrintButton />
          </div>
        </div>

        {/* Printable Official Certificate */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-10 transition-colors print:bg-white print:border-slate-300">
          <div className="rounded-2xl border-4 border-double border-slate-300 dark:border-slate-700 p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-2 border-indigo-200 dark:border-indigo-500/30 inline-flex items-center justify-center">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                TrustChain Cryptographic Verification Network
              </p>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white">
                Certificate of Ownership &amp; Chain of Custody
              </h1>
              <div className="pt-1">
                <CertificateStatusBadge status={cert.status} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4 text-center text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Certificate Number</span>
                <div className="inline-flex items-center gap-1.5 mt-0.5">
                  <strong className="font-mono text-indigo-700 dark:text-indigo-300 text-sm">
                    {cert.certificateNumber}
                  </strong>
                  <CopyButton value={cert.certificateNumber} className="no-print" />
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Issued Timestamp</span>
                <strong className="text-slate-900 dark:text-white">
                  {new Date(cert.issuedAt).toUTCString()}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Transaction Code</span>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {cert.transaction.transactionCode}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 p-4">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Transferor / Seller
                </span>
                <div className="font-bold text-slate-900 dark:text-white text-base">
                  {cert.transaction.seller.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {cert.transaction.seller.email}
                </div>
              </div>
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-500/10 p-4">
                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  Verified Acquirer / Owner
                </span>
                <div className="font-bold text-slate-900 dark:text-white text-base">
                  {cert.transaction.buyer.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {cert.transaction.buyer.email}
                </div>
              </div>
            </div>

            {cert.transaction.device && (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  Hardware Specification
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">Device</span>
                    <strong className="text-slate-900 dark:text-white">
                      {cert.transaction.device.brand} {cert.transaction.device.model}
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      Agreed Value
                    </span>
                    <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatMoney(cert.transaction.device.agreedPriceCents)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      Serial Number
                    </span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {cert.transaction.device.serialNumber || 'N/A'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">IMEI</span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {cert.transaction.device.imei || 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* Real Scannable QR Code + HMAC Seal */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 text-xs max-w-md">
                <div className="font-bold text-slate-900 dark:text-white">
                  HMAC-SHA256 Digital Seal
                </div>
                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 break-all">
                  {cert.signature}
                </div>
                <div className="text-slate-500 dark:text-slate-400 pt-1">
                  Scan QR code or visit{' '}
                  <span className="font-mono text-indigo-700 dark:text-indigo-400 break-all">
                    {verifyUrl}
                  </span>{' '}
                  to independently verify authenticity and stolen status.
                </div>
              </div>
              <div className="shrink-0 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-center">
                <div
                  className="w-[120px] h-[120px] [&>svg]:w-full [&>svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: qrCodeSvg }}
                />
                <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Scan to Verify
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Provenance Timeline */}
        {provenance && (
          <div className="no-print">
            <OwnershipTimeline provenance={provenance} />
          </div>
        )}
      </div>
    </AppShell>
  );
}
