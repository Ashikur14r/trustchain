import React from 'react';
import { ShieldCheck, ShieldAlert, Link2, ArrowRight } from 'lucide-react';
import type { ProvenanceReport } from '@/services/provenance.service';
import { DeviceFlagBadge, formatMoney } from './StatusBadge';

export function OwnershipTimeline({ provenance }: { provenance: ProvenanceReport }) {
  if (!provenance || provenance.hops.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors">
        <div className="flex items-center gap-2 mb-2">
          <Link2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Ownership History Timeline
          </h3>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No prior confirmed ownership transfers recorded for this serial number or IMEI. Once confirmed, this transfer will establish the Genesis block of this device&apos;s provenance chain.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Ownership History Timeline ({provenance.totalTransfers}{' '}
            {provenance.totalTransfers === 1 ? 'Transfer' : 'Transfers'})
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {provenance.isStolenOrBlocked && (
            <DeviceFlagBadge flagStatus={provenance.activeFlagStatus} />
          )}
          {provenance.chainIntegrityValid ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600/20 dark:ring-emerald-400/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              SHA-256 Chain Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 ring-1 ring-rose-600/20 dark:ring-rose-400/30">
              <ShieldAlert className="w-3.5 h-3.5" />
              Chain Integrity Warning
            </span>
          )}
        </div>
      </div>

      <ol className="relative border-l-2 border-indigo-200 dark:border-indigo-500/30 ml-3 space-y-6">
        {provenance.hops.map((hop, idx) => (
          <li key={hop.transactionId} className="pl-6 relative">
            <span
              className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 ${
                hop.flagStatus === 'STOLEN'
                  ? 'bg-red-600'
                  : hop.hashValid
                    ? 'bg-indigo-600 dark:bg-indigo-400'
                    : 'bg-rose-500'
              }`}
            />
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {idx === 0 ? 'Genesis Transfer' : `Resale #${idx}`}
                  </span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                    {hop.transactionCode}
                  </span>
                  {hop.flagStatus !== 'NONE' && (
                    <DeviceFlagBadge flagStatus={hop.flagStatus} />
                  )}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {hop.confirmedAt
                    ? new Date(hop.confirmedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                    : 'Pending'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-2">
                <span>{hop.sellerName}</span>
                <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span className="text-indigo-700 dark:text-indigo-300">{hop.buyerName}</span>
                <span className="ml-auto text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
                  {formatMoney(hop.agreedPriceCents)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
                <span className="truncate max-w-md" title={hop.chainHash}>
                  Hash: {hop.chainHash.slice(0, 24)}…
                </span>
                {hop.certificateNumber && (
                  <span>Cert: {hop.certificateNumber} ({hop.certificateStatus})</span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
