import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Award,
  AlertTriangle,
  PlusCircle,
  SearchCheck,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AppShell } from '@/components/AppShell';
import {
  DeviceFlagBadge,
  TransactionStatusBadge,
  formatMoney,
} from '@/components/StatusBadge';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ demo?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    const sp = searchParams ? await searchParams : undefined;
    if (sp?.demo === '1' || sp?.demo === 'true') {
      redirect('/demo');
    }
    redirect('/login');
  }

  const participantFilter = { OR: [{ sellerId: user.id }, { buyerId: user.id }] };

  const [
    totalTransactions,
    confirmedTransactions,
    pendingTransactions,
    disputedTransactions,
    certificatesCount,
    evidenceCount,
    recentTransactions,
  ] = await Promise.all([
    prisma.transaction.count({ where: participantFilter }),
    prisma.transaction.count({ where: { ...participantFilter, status: 'CONFIRMED' } }),
    prisma.transaction.count({ where: { ...participantFilter, status: 'PENDING' } }),
    prisma.transaction.count({ where: { ...participantFilter, status: 'DISPUTED' } }),
    prisma.certificate.count({ where: { transaction: participantFilter } }),
    prisma.evidence.count({ where: { device: { transaction: participantFilter } } }),
    prisma.transaction.findMany({
      where: participantFilter,
      include: {
        device: true,
        certificate: { select: { id: true, certificateNumber: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
  ]);

  const stats = [
    {
      label: 'Total Transfers',
      value: totalTransactions,
      icon: ArrowLeftRight,
      color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-500/15',
    },
    {
      label: 'Confirmed',
      value: confirmedTransactions,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15',
    },
    {
      label: 'Pending',
      value: pendingTransactions,
      icon: Clock,
      color: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/15',
    },
    {
      label: 'Certificates',
      value: certificatesCount,
      icon: Award,
      color: 'text-slate-700 bg-slate-100 dark:text-slate-200 dark:bg-slate-800',
    },
  ];

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Welcome back, {user.name}. You have {evidenceCount} SHA-256 verified evidence files stored.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/verify"
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition"
            >
              <SearchCheck className="w-4 h-4" />
              Verify
            </Link>
            <Link
              href="/transactions/new"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition"
            >
              <PlusCircle className="w-4 h-4" />
              Create Transfer
            </Link>
          </div>
        </div>

        {disputedTransactions > 0 && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30 px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-sm font-medium">
                You have <strong>{disputedTransactions}</strong> active{' '}
                {disputedTransactions === 1 ? 'dispute' : 'disputes'} requiring attention.
              </p>
            </div>
            <Link
              href="/transactions?status=DISPUTED"
              className="text-xs font-bold text-amber-800 dark:text-amber-300 hover:underline"
            >
              Review Disputes →
            </Link>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between shadow-xs transition-colors"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {s.label}
                  </p>
                  <p className="text-3xl font-bold text-slate-900 dark:text-white">{s.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Transactions */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Transactions
            </h2>
            <Link
              href="/transactions"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View All
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
                No transactions yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Start your first device transfer to establish a cryptographic chain of custody.
              </p>
              <Link
                href="/transactions/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white text-xs font-semibold"
              >
                <PlusCircle className="w-4 h-4" />
                Create First Transfer
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Code</th>
                    <th className="px-6 py-3 font-semibold">Device</th>
                    <th className="px-6 py-3 font-semibold">Role</th>
                    <th className="px-6 py-3 font-semibold">Price</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {recentTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {tx.transactionCode}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                          {tx.device?.brand} {tx.device?.model}
                          {tx.device && <DeviceFlagBadge flagStatus={tx.device.flagStatus} />}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {tx.device?.deviceType}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-xs font-semibold">
                        {tx.sellerId === user.id ? (
                          <span className="text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/15 px-2 py-0.5 rounded-md">
                            Seller
                          </span>
                        ) : (
                          <span className="text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15 px-2 py-0.5 rounded-md">
                            Buyer
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                        {tx.device ? formatMoney(tx.device.agreedPriceCents) : '—'}
                      </td>
                      <td className="px-6 py-3.5">
                        <TransactionStatusBadge status={tx.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          href={`/transactions/${tx.id}`}
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
