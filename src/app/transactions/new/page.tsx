import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { AppShell } from '@/components/AppShell';
import { NewTransactionForm } from '@/components/NewTransactionForm';

export default async function NewTransactionPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <AppShell user={user}>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Initiate Device Transfer</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Document device specs, accessories, and SHA-256 evidence. Resales automatically link to existing ownership history.
          </p>
        </div>
        <NewTransactionForm />
      </div>
    </AppShell>
  );
}
