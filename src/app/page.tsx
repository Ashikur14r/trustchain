import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ShieldCheck,
  Link2,
  AlertTriangle,
  FileCheck2,
  ArrowRight,
  Search,
  CheckCircle2,
  Fingerprint,
  Lock,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { isDemoModeEnabled } from '@/lib/env';
import { DemoLaunchButton } from '@/components/DemoLaunchButton';
import { ThemeToggle } from '@/components/ThemeToggle';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/dashboard');
  }
  const demoEnabled = isDemoModeEnabled();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white transition-colors">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-6 h-18 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center shadow-sm shadow-indigo-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              TrustChain
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle variant="icon" />
            {demoEnabled && (
              <DemoLaunchButton
                label="Live Demo"
                className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-400/30 dark:hover:bg-emerald-500/25 dark:text-emerald-300 text-sm font-semibold"
              />
            )}
            <Link
              href="/verify"
              className="hidden sm:inline-flex px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition"
            >
              Verify
            </Link>
            <Link
              href="/login"
              className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-sm font-semibold text-white transition shadow-xs"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-14 pb-24">
        {/* Hero Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 dark:bg-indigo-500/15 dark:border-indigo-400/30 dark:text-indigo-300 px-3.5 py-1 text-xs font-semibold mb-6">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cryptographic Chain of Custody for Second-Hand Hardware
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white mb-6">
              Prove device ownership, condition, and clean history.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-8">
              TrustChain records second-hand hardware transfers with SHA-256 evidence vaults, HMAC-signed digital certificates, multi-owner provenance timelines, dispute resolution, and global stolen-device alerts.
            </p>

            {demoEnabled && (
              <div className="flex flex-wrap items-center gap-3 mb-8">
                <DemoLaunchButton
                  persona="alice"
                  label="Explore Demo Dashboard"
                  className="px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-sm font-semibold text-white dark:text-slate-950 shadow-md shadow-emerald-600/20"
                />
                <DemoLaunchButton
                  persona="bob"
                  label="Try as Buyer (Bob)"
                  showIcon={false}
                  className="px-5 py-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 dark:bg-white/10 dark:hover:bg-white/15 dark:border-white/15 dark:text-white text-sm font-semibold"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  No sign-up required · Pre-loaded with sample devices
                </span>
              </div>
            )}

            {/* Quick Certificate Verify Bar */}
            <form
              action="/verify"
              method="GET"
              className="flex flex-col sm:flex-row gap-3 max-w-xl"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="query"
                  placeholder="Enter Certificate Number or Verification Token…"
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-white/10 dark:border-white/15 dark:text-white dark:placeholder-slate-400 dark:focus:ring-indigo-400"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
              >
                Verify Record
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Right Column: Live Provenance Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/60 dark:shadow-black/40 p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      HMAC-SHA256 Verified
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Apple iPhone 15 Pro (256GB)
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  CLEAN
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-3.5">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Alice Morgan → Bob Lee
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Genesis Transfer · $950 · 98% Battery
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    Sealed
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-3.5">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Bob Lee → Charlie Rivera
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Verified Resale · $860 · Hash-Linked
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    Active
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    <Fingerprint className="w-3.5 h-3.5 text-indigo-500" />
                    Serial / IMEI
                  </div>
                  <p className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 truncate">
                    C39ZT09MP0
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    <Lock className="w-3.5 h-3.5 text-emerald-500" />
                    Evidence Vault
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    SHA-256 Verified
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center mb-4">
              <Link2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Multi-Owner Provenance Chain
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every resale matching a Serial Number or IMEI automatically links to the prior transfer via a tamper-evident SHA-256 hash chain.
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/15 flex items-center justify-center mb-4">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Stolen-Device &amp; Dispute Flags
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Owners can flag stolen hardware to revoke certificates, broadcast public alerts on /verify, and block fraudulent resales across the network.
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 flex items-center justify-center mb-4">
              <FileCheck2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Zero-Upload Evidence Verification
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Drop any photo or receipt on a public certificate page to verify its SHA-256 fingerprint locally in your browser via Web Crypto.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
