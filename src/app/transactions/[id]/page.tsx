import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Award, Download, ShieldCheck, History } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDeviceProvenance } from '@/services/provenance.service';
import { evaluateTrustIntelligence } from '@/services/trust-intelligence.service';
import { AppShell } from '@/components/AppShell';
import { CopyButton } from '@/components/CopyButton';
import { TrustScoreCard } from '@/components/TrustScoreCard';
import {
  DeviceFlagBadge,
  TransactionStatusBadge,
  formatMoney,
} from '@/components/StatusBadge';
import { OwnershipTimeline } from '@/components/OwnershipTimeline';
import { TransactionActions } from '@/components/TransactionActions';

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { id } = await params;
  const tx = await prisma.transaction.findUnique({
    where: { id },
    include: {
      device: { include: { accessories: true, evidence: true } },
      seller: { select: { id: true, name: true, email: true } },
      buyer: { select: { id: true, name: true, email: true } },
      certificate: true,
      disputes: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!tx) notFound();
  if (tx.sellerId !== user.id && tx.buyerId !== user.id) {
    redirect('/transactions');
  }

  const provenance = tx.device
    ? await getDeviceProvenance(tx.device.serialNumber, tx.device.imei)
    : null;

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityType: 'TRANSACTION', entityId: tx.id },
        ...(tx.device ? [{ entityType: 'DEVICE', entityId: tx.device.id }] : []),
      ],
    },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  const openDisputes = tx.disputes
    .filter((d) => d.status === 'OPEN')
    .map((d) => ({
      id: d.id,
      type: d.type,
      reason: d.reason,
      openedByCurrentUser: d.openedByUserId === user.id,
      createdAt: d.createdAt.toISOString(),
    }));

  const trustReport = evaluateTrustIntelligence({
    transactionStatus: tx.status,
    certificateStatus: tx.certificate?.status ?? null,
    signatureValid: tx.certificate ? true : null,
    serialNumber: tx.device?.serialNumber,
    imei: tx.device?.imei,
    conditionDescription: tx.device?.conditionDescription,
    agreedPriceCents: tx.device?.agreedPriceCents,
    evidenceCount: tx.device?.evidence.length ?? 0,
    deviceFlagStatus: tx.device?.flagStatus,
    openDisputesCount: openDisputes.length,
    provenance,
  });

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {tx.transactionCode}
              </h1>
              <TransactionStatusBadge status={tx.status} />
              {tx.device && <DeviceFlagBadge flagStatus={tx.device.flagStatus} />}
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
                Chain Hash: {tx.chainHash}
              </p>
              <CopyButton value={tx.chainHash} />
            </div>
          </div>
          {tx.certificate && (
            <Link
              href={`/certificates/${tx.certificate.id}`}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold inline-flex items-center gap-2 transition shadow-xs"
            >
              <Award className="w-4 h-4" />
              View Certificate
            </Link>
          )}
        </div>

        {/* Interactive Actions */}
        <TransactionActions
          transactionId={tx.id}
          status={tx.status}
          isBuyer={tx.buyerId === user.id}
          isSeller={tx.sellerId === user.id}
          deviceFlagStatus={tx.device?.flagStatus ?? 'NONE'}
          hasHardwareId={Boolean(tx.device?.normalizedSerial || tx.device?.normalizedImei)}
          openDisputes={openDisputes}
        />

        {/* AI Trust & Risk Intelligence */}
        <TrustScoreCard report={trustReport} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Device */}
            {tx.device && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Hardware Details
                  </h2>
                  <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatMoney(tx.device.agreedPriceCents)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      Brand &amp; Model
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {tx.device.brand} {tx.device.model}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      Category
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {tx.device.deviceType}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      Serial Number
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {tx.device.serialNumber || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">IMEI</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {tx.device.imei || '—'}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3.5 text-sm text-slate-700 dark:text-slate-200">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Condition Audit
                  </span>
                  {tx.device.conditionDescription}
                </div>
              </div>
            )}

            {/* Accessories */}
            {tx.device && tx.device.accessories.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 transition-colors">
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                  Included Accessories ({tx.device.accessories.length})
                </h2>
                <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {tx.device.accessories.map((acc) => (
                    <li key={acc.id} className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {acc.name}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {acc.condition}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Evidence Vault */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  SHA-256 Evidence Vault
                </h2>
                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 rounded-full">
                  Integrity Checked on Download
                </span>
              </div>

              {tx.device && tx.device.evidence.length > 0 ? (
                <div className="space-y-3">
                  {tx.device.evidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {ev.fileName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {ev.evidenceType} · {Math.round(ev.fileSize / 1024)} KB
                          </div>
                        </div>
                        <a
                          href={`/api/evidence/${ev.id}/download`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </a>
                      </div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 break-all">
                        <span>SHA-256: {ev.fileHash}</span>
                        <CopyButton value={ev.fileHash} className="shrink-0" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No evidence files attached.
                </p>
              )}
            </div>

            {/* Ownership History Timeline */}
            {provenance && <OwnershipTimeline provenance={provenance} />}
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Participants</h2>
              <div>
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Seller</span>
                <div className="font-bold text-slate-900 dark:text-white">{tx.seller.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{tx.seller.email}</div>
              </div>
              <hr className="border-slate-200 dark:border-slate-800" />
              <div>
                <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                  Buyer
                </span>
                <div className="font-bold text-slate-900 dark:text-white">{tx.buyer.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{tx.buyer.email}</div>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3 transition-colors">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Immutable Audit Log
              </h2>
              <ul className="space-y-3 text-xs">
                {auditLogs.map((log) => (
                  <li
                    key={log.id}
                    className="border-l-2 border-indigo-200 dark:border-indigo-500/40 pl-3"
                  >
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {log.action}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {log.user?.name || 'System'} ·{' '}
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
