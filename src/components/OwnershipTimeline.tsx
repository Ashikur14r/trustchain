import React from 'react';
import { ShieldCheck, ShieldAlert, Link2, ArrowRight } from 'lucide-react';
import type { ProvenanceReport } from '@/services/provenance.service';
import { DeviceFlagBadge, formatMoney } from './StatusBadge';

export function OwnershipTimeline({ provenance }: { provenance: ProvenanceReport }) {
  if (!provenance || provenance.hops.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-2">
          <Link2 className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">Ownership History Timeline</h3>
        </div>
        <p className="text-sm text-slate-500">
          No prior confirmed ownership transfers recorded for this serial number or IMEI. Once confirmed, this transfer will establish the Genesis block of this device&apos;s provenance chain.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            Ownership History Timeline ({provenance.totalTransfers}{' '}
            {provenance.totalTransfers === 1 ? 'Transfer' : 'Transfers'})
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {provenance.isStolenOrBlocked && (
            <DeviceFlagBadge flagStatus={provenance.activeFlagStatus} />
          )}
          {provenance.chainIntegrityValid ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              SHA-256 Chain Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-600/20">
              <ShieldAlert className="w-3.5 h-3.5" />
              Chain Integrity Warning
            </span>
          )}
        </div>
      </div>

      <ol className="relative border-l-2 border-indigo-200 ml-3 space-y-6">
        {provenance.hops.map((hop, idx) => (
          <li key={hop.transactionId} className="pl-6 relative">
            <span
              className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white ${
                hop.flagStatus === 'STOLEN'
                  ? 'bg-red-600'
                  : hop.hashValid
                    ? 'bg-indigo-600'
                    : 'bg-rose-500'
              }`}
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    {idx === 0 ? 'Genesis Transfer' : `Resale #${idx}`}
                  </span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {hop.transactionCode}
                  </span>
                  {hop.flagStatus !== 'NONE' && (
                    <DeviceFlagBadge flagStatus={hop.flagStatus} />
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  {hop.confirmedAt
                    ? new Date(hop.confirmedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                    : 'Pending'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 mb-2">
                <span>{hop.sellerName}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-indigo-700">{hop.buyerName}</span>
                <span className="ml-auto text-emerald-700 font-bold">
                  {formatMoney(hop.agreedPriceCents)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-200/80">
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
