'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, KeyRound, Lock } from 'lucide-react';

interface SecuritySettingsProps {
  user: { id: string; name: string; email: string; twoFactorEnabled: boolean };
}

export function SecuritySettings({ user }: SecuritySettingsProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [setupData, setSetupData] = useState<{
    secret: string;
    qrCodeSvg: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setMessage('Profile updated.');
    router.refresh();
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setCurrentPassword('');
    setNewPassword('');
    setMessage('Password updated and all other sessions revoked.');
  }

  async function start2faSetup() {
    setError(null);
    const res = await fetch('/api/auth/2fa/setup');
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setSetupData({ secret: data.secret, qrCodeSvg: data.qrCodeSvg });
  }

  async function confirm2fa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/auth/2fa/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: totpCode }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setRecoveryCodes(data.recoveryCodes);
    setSetupData(null);
    setTotpCode('');
    setMessage('Two-Factor Authentication enabled! Save your recovery codes now.');
    router.refresh();
  }

  async function disable2fa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/auth/2fa/setup', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: disablePassword }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setDisablePassword('');
    setMessage('Two-Factor Authentication disabled.');
    router.refresh();
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {message && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Profile */}
      <form
        onSubmit={saveProfile}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Profile Information</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Full Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Email
          </label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-semibold transition cursor-pointer"
        >
          Save Profile
        </button>
      </form>

      {/* Two-Factor Authentication */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Two-Factor Authentication (TOTP)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              AES-256-GCM encrypted secret with replay protection and single-use recovery codes.
            </p>
          </div>
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold ${
              user.twoFactorEnabled
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>

        {recoveryCodes && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 p-4 space-y-2">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
              Save these single-use recovery codes in a safe place (shown once):
            </p>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs text-amber-950 dark:text-amber-100">
              {recoveryCodes.map((c) => (
                <div
                  key={c}
                  className="bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded border border-amber-200 dark:border-amber-800/60"
                >
                  {c}
                </div>
              ))}
            </div>
          </div>
        )}

        {!user.twoFactorEnabled && !setupData && (
          <button
            onClick={start2faSetup}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" /> Enable Two-Factor Authentication
          </button>
        )}

        {setupData && (
          <form
            onSubmit={confirm2fa}
            className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div
                className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white"
                dangerouslySetInnerHTML={{ __html: setupData.qrCodeSvg }}
              />
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <p>Scan this QR code with Google Authenticator, 1Password, or Authy.</p>
                <p className="font-mono bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded text-slate-900 dark:text-slate-100 break-all">
                  Secret: {setupData.secret}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="Enter 6-digit code"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white text-xs font-semibold transition cursor-pointer"
              >
                Confirm &amp; Activate
              </button>
            </div>
          </form>
        )}

        {user.twoFactorEnabled && (
          <form
            onSubmit={disable2fa}
            className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <input
              type="password"
              required
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder="Current password to disable 2FA"
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white text-xs font-semibold transition cursor-pointer"
            >
              Disable 2FA
            </button>
          </form>
        )}
      </div>

      {/* Password Rotation */}
      <form
        onSubmit={changePassword}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          Rotate Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-white text-xs font-semibold transition cursor-pointer"
        >
          Update Password &amp; Revoke Other Sessions
        </button>
      </form>

      {/* Privacy & GDPR Architecture */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-2 transition-colors">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Privacy &amp; GDPR Chain Compatibility
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          TrustChain decouples personal data from cryptographic provenance: SHA-256 chain hashes bind opaque internal account IDs rather than your name or email. Public verification pages mask emails and hardware IDs (last 4 digits only), and personal profile fields can be anonymized to honor GDPR / CCPA deletion requests without breaking historical hardware hash chains.
        </p>
      </div>
    </div>
  );
}
