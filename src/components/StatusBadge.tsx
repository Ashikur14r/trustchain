import React from 'react';

export function TransactionStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CONFIRMED:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
    PENDING:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
    DISPUTED:
      'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/30',
    CANCELLED:
      'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30',
  };
  const labels: Record<string, string> = {
    CONFIRMED: 'Confirmed',
    PENDING: 'Pending Acceptance',
    DISPUTED: 'Under Dispute',
    CANCELLED: 'Cancelled',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export function DeviceFlagBadge({ flagStatus }: { flagStatus: string }) {
  if (!flagStatus || flagStatus === 'NONE') return null;

  const styles: Record<string, string> = {
    STOLEN: 'bg-red-600 text-white ring-red-700',
    TAMPERED: 'bg-rose-600 text-white ring-rose-700',
    DISPUTED: 'bg-amber-500 text-white ring-amber-600',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase ring-1 ring-inset ${
        styles[flagStatus] || 'bg-slate-700 text-white'
      }`}
    >
      {flagStatus === 'STOLEN' ? 'STOLEN ALERT' : flagStatus}
    </span>
  );
}

export function CertificateStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ACTIVE:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
    DISPUTED:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
    REVOKED:
      'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/30',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {status}
    </span>
  );
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}
