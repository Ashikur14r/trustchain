import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Award, ExternalLink } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AppShell } from '@/components/AppShell';
import { CertificateStatusBadge } from '@/components/StatusBadge';

export default async function CertificatesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const certificates = await prisma.certificate.findMany({
    where: {
      transaction: {
        OR: [{ sellerId: user.id }, { buyerId: user.id }],
      },
    },
    include: {
      transaction: {
        include: {
          device: true,
          seller: { select: { name: true } },
          buyer: { select: { name: true } },
        },
      },
    },
    orderBy: { issuedAt: 'desc' },
  });

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Digital Certificates</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cryptographically signed ownership certificates issued from your confirmed transfers.
          </p>
        </div>

        {certificates.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center">
            <Award className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No certificates issued yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Certificates are generated automatically when a buyer confirms a transfer.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-400">
                      {cert.certificateNumber}
                    </span>
                    <CertificateStatusBadge status={cert.status} />
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {cert.transaction.device?.brand} {cert.transaction.device?.model}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {cert.transaction.seller.name} → {cert.transaction.buyer.name} · Issued{' '}
                    {new Date(cert.issuedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <Link
                    href={`/verify/${encodeURIComponent(cert.verificationToken)}`}
                    target="_blank"
                    className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 inline-flex items-center gap-1"
                  >
                    Public Link <ExternalLink className="w-3 h-3" />
                  </Link>
                  <Link
                    href={`/certificates/${cert.id}`}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 text-xs font-semibold"
                  >
                    Open Certificate
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
