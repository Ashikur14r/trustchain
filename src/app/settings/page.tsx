import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { AppShell } from '@/components/AppShell';
import { SecuritySettings } from '@/components/SecuritySettings';

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Security &amp; Profile</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your account identity, TOTP two-factor authentication, and session security.
          </p>
        </div>
        <SecuritySettings user={user} />
      </div>
    </AppShell>
  );
}
