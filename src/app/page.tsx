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
  ScanLine,
  XCircle,
  CheckCircle2,
  Cpu,
  Lock,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { isDemoModeEnabled } from '@/lib/env';
import { DemoLaunchButton } from '@/components/DemoLaunchButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import { HeroInteractiveInspector } from '@/components/HeroInteractiveInspector';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/dashboard');
  }
  const demoEnabled = isDemoModeEnabled();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white transition-colors relative overflow-x-clip">
      {/* Precision Architectural Hero Grid Texture (fades cleanly into pure canvas) */}
      <div
        aria-hidden="true"
        className="hero-grid-texture pointer-events-none absolute inset-x-0 top-0 h-[680px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_60%_45%_at_50%_-10%,rgba(5,150,105,0.10),transparent)] dark:bg-[radial-gradient(ellipse_60%_45%_at_50%_-10%,rgba(16,185,129,0.18),transparent)]"
      />

      {/* Sticky Translucent Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              TrustChain
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap">
            <a href="#why-trustchain" className="hover:text-slate-900 dark:hover:text-white transition">
              Why TrustChain
            </a>
            <a href="#lifecycle" className="hover:text-slate-900 dark:hover:text-white transition">
              Use Cases
            </a>
            <a href="#protocol" className="hover:text-slate-900 dark:hover:text-white transition">
              How It Works
            </a>
            <Link href="/verify" className="hover:text-slate-900 dark:hover:text-white transition">
              Public Registry
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggle variant="icon" />
            {demoEnabled && (
              <div className="hidden sm:block">
                <DemoLaunchButton
                  label="Live Demo"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold whitespace-nowrap"
                />
              </div>
            )}
            <Link
              href="/login"
              className="px-2.5 sm:px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white transition whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-3 sm:px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-xs font-semibold text-white transition whitespace-nowrap"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="relative max-w-6xl mx-auto px-6 pt-14 pb-20 space-y-24">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Cryptographic Hardware Provenance
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-[-0.04em] leading-[1.08] text-slate-900 dark:text-white">
              Stop trusting paper receipts.
              <span className="block text-emerald-600 dark:text-emerald-400 mt-1">
                Prove cryptographic ownership.
              </span>
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              TrustChain seals every second-hand hardware transfer with SHA-256 evidence vaults, HMAC-signed digital certificates, AI fraud-risk scoring, and real-time stolen-device blocking.
            </p>

            {/* Primary Actions */}
            {demoEnabled && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <DemoLaunchButton
                  persona="alice"
                  label="Launch Live Demo"
                  className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-sm font-semibold text-white transition"
                />
                <DemoLaunchButton
                  persona="bob"
                  label="Try as Buyer (Bob)"
                  showIcon={false}
                  className="px-5 py-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-semibold transition"
                />
              </div>
            )}

            {/* Quick Public Verification Search */}
            <form action="/verify" method="GET" className="pt-2 max-w-lg">
              <label className="block text-[11px] font-mono uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
                Instant Public Verification
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="query"
                    placeholder="TC-CERT-2026-… or verification token"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-black text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
                >
                  Verify
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Interactive 3-State Hardware Passport */}
          <div className="lg:col-span-6">
            <HeroInteractiveInspector />
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-2.5 text-center">
              Interactive preview · Switch tabs above to inspect Clean, Stolen, and Risk-Flagged hardware
            </p>
          </div>
        </section>

        {/* Proof Strip: Why Paper Receipts Fail vs TrustChain Sealed */}
        <section id="why-trustchain" className="space-y-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400 mb-2">
              THE RESALE TRUST GAP
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white">
              Screenshots are easy to forge. Cryptographic custody chains are not.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Unverified Resale */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Unverified Marketplace Handover
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
                  High Fraud Risk
                </span>
              </div>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                {[
                  'Editable PDF receipts and cropped chat screenshots prove nothing.',
                  'No visibility into whether a serial/IMEI was reported stolen yesterday.',
                  'Silent hardware swaps or undisclosed cracks trigger endless disputes.',
                  'Zero chain of custody when you resell the device a year later.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* TrustChain Sealed */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-500/40 p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  TrustChain Cryptographic Record
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                  HMAC-SHA256
                </span>
              </div>
              <ul className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
                {[
                  'Every photo & receipt is SHA-256 hashed and verifiable locally in-browser.',
                  'Stolen flags revoke certificates instantly and block future resale transfers.',
                  'AI Trust Intelligence scores IMEI Luhn validity, price drops, and flip speed.',
                  'Multi-owner resales automatically link into one tamper-evident hash chain.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 01-04 Hardware Lifecycle Grid */}
        <section id="lifecycle" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400 mb-2">
                BUILT FOR REAL HARDWARE
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white">
                One verifiable standard across every device category.
              </h2>
            </div>
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <ScanLine className="w-4 h-4" />
              Open Public Verifier →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                num: '01',
                icon: Link2,
                title: 'Multi-Owner Provenance Chain',
                desc: 'Every confirmed resale matching a Serial Number or IMEI automatically links to the prior block via a deterministic SHA-256 hash chain.',
              },
              {
                num: '02',
                icon: Cpu,
                title: 'AI Risk & Anomaly Intelligence',
                desc: 'Real-time 0–100 Trust Score checks GSMA IMEI Luhn validity, evidence depth, 48-hour rapid flips, steep valuation drops, and condition risk terms.',
              },
              {
                num: '03',
                icon: AlertTriangle,
                title: 'Global Stolen-Device Shield',
                desc: 'Verified owners can flag stolen hardware to revoke certificates immediately, broadcast public alerts on /verify, and block unauthorized resales.',
              },
              {
                num: '04',
                icon: FileCheck2,
                title: 'Zero-Upload Browser Verification',
                desc: 'Drop any original photo or PDF receipt onto a public certificate page to verify its SHA-256 fingerprint locally via Web Crypto — files never leave your device.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.num}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4 hover:border-emerald-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {card.num}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3-Step Protocol */}
        <section
          id="protocol"
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400 mb-2">
                HOW IT WORKS
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white">
                Three steps from handover to permanent proof.
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              AES-256-GCM 2FA · Privacy-Masked Public Records
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: 'SELLER · STEP 01',
                title: 'Seal Hardware & Evidence',
                desc: 'Seller logs Serial/IMEI, condition notes, accessories, and original photos (checked for magic bytes + EXIF tags). SHA-256 hashes bind into the chain.',
              },
              {
                step: 'BUYER · STEP 02',
                title: 'Dial *#06# & Dual-Party Handshake',
                desc: 'Buyer inspects the transparent AI Trust Score, dials *#06# to cross-check IMEI against the device & SIM tray, and signs the physical handover checklist.',
              },
              {
                step: 'ANYONE · STEP 03',
                title: 'Verify QR or Export Offline Proof',
                desc: 'Future buyers scan the QR code, verify receipts locally via mobile camera or Web Crypto, or download the Proof JSON for independent verification.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5"
              >
                <span className="inline-block font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Full-Bleed High-Contrast Emerald CTA Band */}
        <section className="rounded-3xl bg-emerald-600 dark:bg-emerald-500 text-white dark:text-black p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] opacity-80">
              READY IN 60 SECONDS
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em]">
              Seal your first device transfer. Protect its history forever.
            </h2>
            <p className="text-sm opacity-90">
              Test the complete multi-owner chain, AI risk scoring, and stolen-device protection instantly — no account required.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {demoEnabled && (
              <DemoLaunchButton
                persona="alice"
                label="Explore Live Demo"
                className="px-5 py-3 rounded-xl bg-black text-white hover:bg-slate-900 text-sm font-semibold transition"
              />
            )}
            <Link
              href="/register"
              className="px-5 py-3 rounded-xl bg-white/15 dark:bg-black/10 hover:bg-white/25 dark:hover:bg-black/20 border border-white/40 dark:border-black/30 text-white dark:text-black text-sm font-semibold transition"
            >
              Create Free Account
            </Link>
          </div>
        </section>
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              TrustChain
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cryptographic chain-of-custody &amp; ownership verification for second-hand hardware.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Link href="/verify" className="hover:text-slate-900 dark:hover:text-white transition">
              Public Verify
            </Link>
            <Link href="/demo" className="hover:text-slate-900 dark:hover:text-white transition">
              Live Demo
            </Link>
            <Link href="/login" className="hover:text-slate-900 dark:hover:text-white transition">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-slate-900 dark:hover:text-white transition">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
