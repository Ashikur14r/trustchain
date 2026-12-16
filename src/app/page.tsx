import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldCheck, Link2, AlertTriangle, FileCheck2, ArrowRight, Search } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { isDemoModeEnabled } from '@/lib/env';
import { DemoLaunchButton } from '@/components/DemoLaunchButton';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/dashboard');
  }
  const demoEnabled = isDemoModeEnabled();

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">TrustChain</span>
        </div>
        <div className="flex items-center gap-3">
          {demoEnabled && (
            <DemoLaunchButton
              label="Live Demo"
              className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 hover:bg-emerald-500/25 text-sm font-semibold text-emerald-300"
            />
          )}
          <Link
            href="/verify"
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition"
          >
            Verify Certificate
          </Link>
          <Link
            href="/login"
            className="px-4 py-2 text-sm font-medium text-slate-200 hover:text-white transition"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold text-white transition"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-16 pb-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-3.5 py-1 text-xs font-semibold text-indigo-300 mb-6">
            <ShieldCheck className="w-3.5 h-3.5" />
            Cryptographic Chain of Custody for Second-Hand Hardware
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6">
            Prove device ownership, condition, and clean history.
          </h1>
          <p className="text-lg text-slate-300 leading-relaxed mb-8">
            TrustChain records second-hand hardware transfers with SHA-256 evidence vaults, HMAC-signed digital certificates, multi-owner provenance timelines, dispute resolution, and global stolen-device alerts.
          </p>

          {demoEnabled && (
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <DemoLaunchButton
                persona="alice"
                label="Explore Demo Dashboard"
                className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20"
              />
              <DemoLaunchButton
                persona="bob"
                label="Try as Buyer (Bob)"
                showIcon={false}
                className="px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold text-white"
              />
              <span className="text-xs text-slate-400">
                No sign-up required · Pre-loaded with sample devices &amp; certificates
              </span>
            </div>
          )}

          <form action="/verify" method="GET" className="flex flex-col sm:flex-row gap-3 max-w-xl mb-12">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="query"
                placeholder="Enter Certificate Number or Verification Token…"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Verify Record
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
            <Link2 className="w-6 h-6 text-indigo-400 mb-4" />
            <h3 className="text-base font-bold mb-2">Multi-Owner Provenance Chain</h3>
            <p className="text-sm text-slate-400">
              Every resale matching a Serial Number or IMEI automatically links to the prior transfer via a tamper-evident SHA-256 hash chain.
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
            <AlertTriangle className="w-6 h-6 text-rose-400 mb-4" />
            <h3 className="text-base font-bold mb-2">Stolen-Device & Dispute Flags</h3>
            <p className="text-sm text-slate-400">
              Owners can flag stolen hardware to revoke certificates, broadcast public alerts on /verify, and block fraudulent resales across the network.
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
            <FileCheck2 className="w-6 h-6 text-emerald-400 mb-4" />
            <h3 className="text-base font-bold mb-2">Zero-Upload Evidence Verification</h3>
            <p className="text-sm text-slate-400">
              Drop any photo or receipt on a public certificate page to verify its SHA-256 fingerprint locally in your browser via Web Crypto.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
