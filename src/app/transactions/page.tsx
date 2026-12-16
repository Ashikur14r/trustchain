import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PlusCircle, Search } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AppShell } from '@/components/AppShell';
import {
  DeviceFlagBadge,
  TransactionStatusBadge,
  formatMoney,
} from '@/components/StatusBadge';

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; status?: string; search?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const sp = await searchParams;
  const role = sp.role || '';
  const status = sp.status || '';
  const search = sp.search?.trim() || '';

  const where: Record<string, unknown> = {};
  if (role === 'seller') where.sellerId = user.id;
  else if (role === 'buyer') where.buyerId = user.id;
  else where.OR = [{ sellerId: user.id }, { buyerId: user.id }];

  if (status && ['PENDING', 'CONFIRMED', 'CANCELLED', 'DISPUTED'].includes(status)) {
    where.status = status;
  }

  if (search) {
    where.AND = [
      {
        OR: [
          { transactionCode: { contains: search } },
          { device: { brand: { contains: search } } },
          { device: { model: { contains: search } } },
          { device: { serialNumber: { contains: search } } },
          { device: { imei: { contains: search } } },
        ],
      },
    ];
  }

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      device: true,
      seller: { select: { name: true } },
      buyer: { select: { name: true } },
      certificate: { select: { id: true, certificateNumber: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Transactions</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Manage your device sales, purchases, disputes, and ownership records.
            </p>
          </div>
          <Link
            href="/transactions/new"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            New Transfer
          </Link>
        </div>

        {/* Filters */}
        <form
          method="GET"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap gap-3 items-center"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search code, brand, model, serial, IMEI…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            name="role"
            defaultValue={role}
            className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="">All Roles</option>
            <option value="seller">As Seller</option>
            <option value="buyer">As Buyer</option>
          </select>
          <select
            name="status"
            defaultValue={status}
            className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="DISPUTED">Disputed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-500 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-indigo-400 cursor-pointer"
          >
            Filter
          </button>
        </form>

        {/* Table */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {transactions.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching transactions found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Code</th>
                    <th className="px-6 py-3 font-semibold">Device</th>
                    <th className="px-6 py-3 font-semibold">Counterparty</th>
                    <th className="px-6 py-3 font-semibold">Price</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {transactions.map((tx) => {
                    const isSeller = tx.sellerId === user.id;
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {tx.transactionCode}
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            {tx.device?.brand} {tx.device?.model}
                            {tx.device && <DeviceFlagBadge flagStatus={tx.device.flagStatus} />}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {tx.device?.serialNumber || tx.device?.imei || tx.device?.deviceType}
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                          <span className="font-semibold">{isSeller ? 'Buyer:' : 'Seller:'}</span>{' '}
                          {isSeller ? tx.buyer.name : tx.seller.name}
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
                            View →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
