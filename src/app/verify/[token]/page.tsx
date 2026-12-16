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
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { verifyCertificateByQuery } from '@/services/certificate.service';
import { AppShell } from '@/components/AppShell';
import { OwnershipTimeline } from '@/components/OwnershipTimeline';
import { EvidenceDropVerifier } from '@/components/EvidenceDropVerifier';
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

  const content = (
    <div className="max-w-4xl mx-auto space-y-6">
      {user && (
        <div className="flex items-center justify-between">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" />
            New Verification Search
          </Link>
          <Link
            href="/dashboard"
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Back to Dashboard →
          </Link>
        </div>
      )}
      {!result.found || !result.certificate || !result.transaction ? (
          <div className="rounded-2xl bg-white border-t-4 border-rose-500 border border-slate-200 shadow-sm p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 inline-flex items-center justify-center mb-4">
              <ShieldX className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-rose-700 mb-2">RECORD NOT FOUND</h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              No verified certificate matching{' '}
              <span className="font-mono font-semibold text-slate-900">&ldquo;{decoded}&rdquo;</span>{' '}
              exists in the TrustChain registry.
            </p>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              Try Another Query
            </Link>
          </div>
        ) : (
          <>
            {/* Critical Stolen / Revoked Alert Banner */}
            {(result.provenance?.isStolenOrBlocked ||
              result.certificate.status === 'REVOKED') && (
              <div className="rounded-2xl bg-red-600 text-white p-6 shadow-md">
                <div className="flex items-start gap-4">
                  <AlertTriangle className="w-8 h-8 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-lg font-extrabold tracking-wide uppercase">
                      STOLEN / COMPROMISED DEVICE ALERT — DO NOT PURCHASE
                    </h2>
                    <p className="text-sm text-red-100 mt-1">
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
              <div className="rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 p-5 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wide">
                    Active Dispute Notice
                  </h2>
                  <p className="text-xs text-amber-800 mt-1">
                    This transaction is currently under dispute between participants. Exercise caution before accepting transfer of this device.
                  </p>
                </div>
              </div>
            )}

            {/* Primary Verification Card */}
            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div
                className={`p-6 border-b flex flex-wrap items-center justify-between gap-4 ${
                  result.certificate.status === 'ACTIVE' && result.signatureValid
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-rose-50/70 border-rose-200'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${
                      result.certificate.status === 'ACTIVE' && result.signatureValid
                        ? 'bg-emerald-600'
                        : 'bg-rose-600'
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
                          ? 'text-emerald-800'
                          : 'text-rose-800'
                      }`}
                    >
                      {result.certificate.status === 'ACTIVE' && result.signatureValid
                        ? 'VERIFIED AUTHENTIC RECORD'
                        : `CERTIFICATE ${result.certificate.status}`}
                    </h1>
                    <p className="text-xs text-slate-600">
                      Cryptographic HMAC-SHA256 Seal:{' '}
                      <strong className={result.signatureValid ? 'text-emerald-700' : 'text-rose-700'}>
                        {result.signatureValid ? 'VALID' : 'TAMPER DETECTED'}
                      </strong>
                    </p>
                  </div>
                </div>
                <CertificateStatusBadge status={result.certificate.status} />
              </div>

              <div className="p-6 space-y-6">
                {/* Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <span className="text-xs text-slate-500 block">Certificate Number</span>
                    <span className="font-mono font-bold text-indigo-700">
                      {result.certificate.certificateNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Issued On</span>
                    <span className="font-semibold text-slate-900">
                      {new Date(result.certificate.issuedAt).toUTCString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Transaction Code</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {result.transaction.transactionCode}
                    </span>
                  </div>
                </div>

                {/* Hardware Identity */}
                {result.transaction.device && (
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                      <Laptop className="w-4 h-4 text-indigo-600" />
                      Hardware Identity
                      <DeviceFlagBadge flagStatus={result.transaction.device.flagStatus} />
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <span className="text-xs text-slate-500 block">Device</span>
                        <div className="text-base font-bold text-slate-900">
                          {result.transaction.device.brand} {result.transaction.device.model}
                        </div>
                        <span className="text-xs text-slate-500">
                          {result.transaction.device.deviceType}
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 font-mono text-xs space-y-1">
                        <div>
                          <span className="text-slate-500">S/N: </span>
                          <span className="font-semibold text-slate-900">
                            {result.transaction.device.serialNumber || 'Not specified'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">IMEI: </span>
                          <span className="font-semibold text-slate-900">
                            {result.transaction.device.imei || 'Not applicable'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Verified Parties (Emails masked for privacy) */}
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-indigo-600" />
                    Verified Transfer Parties
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <span className="text-xs font-semibold text-slate-500">Seller / Transferor</span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {result.transaction.sellerName}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        {result.transaction.sellerEmailMasked}
                      </div>
                    </div>
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
                      <span className="text-xs font-semibold text-indigo-700">
                        Verified Acquirer / Owner
                      </span>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {result.transaction.buyerName}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        {result.transaction.buyerEmailMasked}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Evidence Manifest + Zero-Upload Local Verifier */}
                {result.transaction.device && result.transaction.device.evidence.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-600" />
                      Cryptographic Evidence Manifest (SHA-256)
                    </h2>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">File</th>
                            <th className="px-4 py-2.5 font-semibold">Type</th>
                            <th className="px-4 py-2.5 font-semibold">SHA-256 Fingerprint</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {result.transaction.device.evidence.map((ev) => (
                            <tr key={ev.id}>
                              <td className="px-4 py-2.5 font-medium text-slate-900">
                                {ev.fileName}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">{ev.evidenceType}</td>
                              <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 break-all">
                                {ev.fileHash}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <EvidenceDropVerifier evidence={result.transaction.device.evidence} />
                  </div>
                )}
              </div>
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
    <div className="min-h-screen bg-slate-50 pb-16">
      <header className="bg-white border-b border-slate-200 mb-8">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            TrustChain Public Registry
          </Link>
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" />
            New Search
          </Link>
        </div>
      </header>

      <main className="px-4">{content}</main>
    </div>
  );
}
