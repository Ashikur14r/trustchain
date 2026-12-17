import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  ArrowLeft,
  AlertTriangle,
  Laptop,
  Users,
  FileText,
  Lock,
  Smartphone,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getAppUrl } from '@/lib/env';
import { verifyCertificateByQuery } from '@/services/certificate.service';
import { AppShell } from '@/components/AppShell';
import { CopyButton } from '@/components/CopyButton';
import { ProofExportActions } from '@/components/ProofExportActions';
import { OwnershipTimeline } from '@/components/OwnershipTimeline';
import { EvidenceDropVerifier } from '@/components/EvidenceDropVerifier';
import { TrustScoreCard } from '@/components/TrustScoreCard';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CertificateStatusBadge, DeviceFlagBadge } from '@/components/StatusBadge';

export default async function VerifyResultPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const decoded = decodeURIComponent(token);
  const [user, result] = await Promise.all([
    getCurrentUser(),
    verifyCertificateByQuery(decoded),
  ]);
  const officialHost = (() => {
    try {
      return new URL(getAppUrl()).host;
    } catch {
      return getAppUrl();
    }
  })();

  const content = (
    <div className="max-w-4xl mx-auto space-y-6">
      {user && (
        <div className="flex items-center justify-between">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            New Verification Search
          </Link>
          <Link
            href="/dashboard"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Back to Dashboard →
          </Link>
        </div>
      )}
      {!result.found || !result.certificate || !result.transaction ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-t-4 border-t-rose-500 border border-slate-200 dark:border-slate-800 shadow-sm p-10 text-center transition-colors">
          <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center mb-4">
            <ShieldX className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-rose-700 dark:text-rose-400 mb-2">
            RECORD NOT FOUND
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
            No verified certificate matching{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              &ldquo;{decoded}&rdquo;
            </span>{' '}
            exists in the TrustChain registry.
          </p>
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold transition"
          >
            Try Another Query
          </Link>
        </div>
      ) : (
        <>
          {/* Official Domain Anti-Phishing Strip */}
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Official TrustChain Registry:{' '}
                <strong className="font-mono">{officialHost}</strong>
              </span>
            </div>
            <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
              Confirm your browser URL matches before trusting this QR code.
            </span>
          </div>

          {/* Critical Stolen / Revoked Alert Banner */}
          {(result.provenance?.isStolenOrBlocked ||
            result.certificate.status === 'REVOKED') && (
            <div className="rounded-2xl bg-rose-600 text-white p-6 shadow-md">
              <div className="flex items-start gap-4">
                <AlertTriangle className="w-8 h-8 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-lg font-extrabold tracking-wide uppercase">
                    STOLEN / COMPROMISED DEVICE ALERT — DO NOT PURCHASE
                  </h2>
                  <p className="text-sm text-rose-100 mt-1">
                    {result.provenance?.activeStolenReason ||
                      result.certificate.revocationReason ||
                      'This certificate has been revoked and the hardware identifier is flagged in TrustChain.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Disputed Banner */}
          {result.certificate.status === 'DISPUTED' && !result.provenance?.isStolenOrBlocked && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 p-5 flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide">
                  Active Dispute Notice
                </h2>
                <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-1">
                  This transaction is currently under dispute between participants. Exercise caution before accepting transfer of this device.
                </p>
              </div>
            </div>
          )}

          {/* AI Trust & Provenance Intelligence */}
          {result.trustIntelligence && <TrustScoreCard report={result.trustIntelligence} />}

          {/* Primary Verification Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
            <div
              className={`p-6 border-b flex flex-wrap items-center justify-between gap-4 ${
                result.certificate.status === 'ACTIVE' && result.signatureValid
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${
                    result.certificate.status === 'ACTIVE' && result.signatureValid
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-rose-600 dark:bg-rose-500'
                  }`}
                >
                  {result.certificate.status === 'ACTIVE' && result.signatureValid ? (
                    <ShieldCheck className="w-6 h-6" />
                  ) : (
                    <ShieldAlert className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h1
                    className={`text-xl font-extrabold ${
                      result.certificate.status === 'ACTIVE' && result.signatureValid
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    {result.certificate.status === 'ACTIVE' && result.signatureValid
                      ? 'VERIFIED AUTHENTIC RECORD'
                      : `CERTIFICATE ${result.certificate.status}`}
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Cryptographic HMAC-SHA256 Seal:{' '}
                    <strong
                      className={
                        result.signatureValid
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }
                    >
                      {result.signatureValid ? 'VALID' : 'TAMPER DETECTED'}
                    </strong>
                  </p>
                </div>
              </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ProofExportActions
                      bundle={{
                        schema: 'trustchain.proof.v1',
                        exportedAt: new Date().toISOString(),
                        architectureNote:
                          'Append-only SHA-256 hash chain + HMAC-SHA256 certificate attestation. Independently verify evidence files offline using sha256sum or browser Web Crypto.',
                        certificate: {
                          certificateNumber: result.certificate.certificateNumber,
                          status: result.certificate.status,
                          issuedAt: new Date(result.certificate.issuedAt).toISOString(),
                          payloadHash: result.certificate.payloadHash,
                          hmacSignature: result.certificate.signature,
                          verifyUrl: result.certificate.verifyUrl,
                        },
                        transaction: {
                          transactionCode: result.transaction.transactionCode,
                          status: result.transaction.status,
                          chainHash: result.transaction.chainHash,
                          previousChainHash: result.transaction.previousChainHash,
                        },
                        hardware: result.transaction.device
                          ? {
                              brand: result.transaction.device.brand,
                              model: result.transaction.device.model,
                              deviceType: result.transaction.device.deviceType,
                              serialNumber: result.transaction.device.serialNumber,
                              imei: result.transaction.device.imei,
                              flagStatus: result.transaction.device.flagStatus,
                            }
                          : null,
                        evidenceHashes:
                          result.transaction.device?.evidence.map((e) => ({
                            fileName: e.fileName,
                            evidenceType: e.evidenceType,
                            sha256: e.fileHash,
                          })) ?? [],
                        trustScore: result.trustIntelligence
                          ? {
                              score: result.trustIntelligence.score,
                              grade: result.trustIntelligence.grade,
                              riskLevel: result.trustIntelligence.riskLevel,
                            }
                          : undefined,
                      }}
                    />
                    <CertificateStatusBadge status={result.certificate.status} />
                  </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Certificate Number
                  </span>
                  <div className="inline-flex items-center gap-1.5 mt-0.5">
                    <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      {result.certificate.certificateNumber}
                    </span>
                    <CopyButton value={result.certificate.certificateNumber} />
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Issued On
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-sm">
                    {new Date(result.certificate.issuedAt).toUTCString()}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Transaction Code
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {result.transaction.transactionCode}
                  </span>
                </div>
              </div>

              {/* Hardware Identity */}
              {result.transaction.device && (
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                    <Laptop className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Hardware Identity
                    <DeviceFlagBadge flagStatus={result.transaction.device.flagStatus} />
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4">
                      <span className="text-xs text-slate-500 dark:text-slate-400 block">
                        Device
                      </span>
                      <div className="text-base font-bold text-slate-900 dark:text-white">
                        {result.transaction.device.brand} {result.transaction.device.model}
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {result.transaction.device.deviceType}
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-4 font-mono text-xs space-y-1">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">S/N: </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {(user
                            ? result.transaction.device.serialNumber
                            : result.transaction.device.serialNumberMasked) || 'Not specified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">IMEI: </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {(user
                            ? result.transaction.device.imei
                            : result.transaction.device.imeiMasked) || 'Not applicable'}
                        </span>
                      </div>
                      {!user &&
                        (result.transaction.device.serialNumber ||
                          result.transaction.device.imei) && (
                          <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                            Masked to last 4 digits publicly to prevent scraping. Sign in or view seller&apos;s certificate for full ID.
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              )}

              {/* Verified Parties (Emails masked for privacy) */}
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Verified Transfer Parties
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 p-4">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Seller / Transferor
                    </span>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {result.transaction.sellerName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {result.transaction.sellerEmailMasked}
                    </div>
                  </div>
                  <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-500/10 p-4">
                    <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      Verified Acquirer / Owner
                    </span>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {result.transaction.buyerName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {result.transaction.buyerEmailMasked}
                    </div>
                  </div>
                </div>
              </div>

              {/* Evidence Manifest + Zero-Upload Local Verifier */}
              {result.transaction.device && (
                <div className="space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Cryptographic Evidence Manifest (SHA-256)
                  </h2>
                  {result.transaction.device.evidence.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">File</th>
                            <th className="px-4 py-2.5 font-semibold">Type</th>
                            <th className="px-4 py-2.5 font-semibold">SHA-256 Fingerprint</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {result.transaction.device.evidence.map((ev) => (
                            <tr key={ev.id}>
                              <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">
                                {ev.fileName}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                                {ev.evidenceType}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
                                {ev.fileHash}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No seller evidence files were attached to this transfer — you can still use the local verifier below to compute SHA-256 &amp; inspect EXIF metadata on any receipt or photo.
                    </p>
                  )}

                  <EvidenceDropVerifier evidence={result.transaction.device.evidence} />
                </div>
              )}
            </div>
          </div>

          {/* Buyer In-Person Handover Cross-Check Guide */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 transition-colors">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Buying This Device In Person? 3-Step Anti-Swap Check
            </h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
              <li className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
                <strong className="text-slate-900 dark:text-white block mb-0.5">
                  1. Dial <span className="font-mono text-emerald-600 dark:text-emerald-400">*#06#</span>
                </strong>
                Match the on-screen IMEI against the last 4 digits here, the seller&apos;s certificate, and the physical SIM tray.
              </li>
              <li className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
                <strong className="text-slate-900 dark:text-white block mb-0.5">
                  2. Verify Activation Lock
                </strong>
                Confirm Find My / iCloud / Google FRP is signed out and factory reset completes cleanly.
              </li>
              <li className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3">
                <strong className="text-slate-900 dark:text-white block mb-0.5">
                  3. Confirm Inside TrustChain
                </strong>
                Only complete the handover once the seller initiates the transfer to your account — you can still open a dispute if hidden defects appear.
              </li>
            </ol>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Architecture: Cryptographically verifiable (append-only SHA-256 hash chain + HMAC-SHA256 seal), centrally hosted with offline Proof JSON export.
            </p>
          </div>

          {/* Ownership History Timeline */}
          {result.provenance && <OwnershipTimeline provenance={result.provenance} />}
        </>
      )}
    </div>
  );

  if (user) {
    return <AppShell user={user}>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-16 transition-colors">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 mb-8 transition-colors">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-slate-900 dark:text-white"
          >
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            TrustChain Public Registry
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle variant="icon" />
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              New Search
            </Link>
          </div>
        </div>
      </header>

      <main className="px-4">{content}</main>
    </div>
  );
}
