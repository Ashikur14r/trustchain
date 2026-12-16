import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldCheck, Search, ArrowRight, Sparkles } from 'lucide-react';
import { isDemoModeEnabled } from '@/lib/env';
import { getLatestDemoCertificateToken } from '@/services/demo.service';
import { DemoLaunchButton } from '@/components/DemoLaunchButton';

export default async function VerifySearchPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string }>;
}) {
  const sp = await searchParams;
  if (sp.query && sp.query.trim()) {
    redirect(`/verify/${encodeURIComponent(sp.query.trim())}`);
  }
  const demoEnabled = isDemoModeEnabled();
  const sampleCert = demoEnabled ? await getLatestDemoCertificateToken() : null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            TrustChain Public Registry
          </Link>
          <div className="flex items-center gap-3">
            {demoEnabled && (
              <DemoLaunchButton
                label="Demo Dashboard"
                className="px-3.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
              />
            )}
            <Link href="/login" className="text-sm font-semibold text-indigo-600 hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Verify Ownership Certificate
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Check any TrustChain certificate number (e.g. <span className="font-mono">TC-CERT-2026-…</span>) or verification token to validate its cryptographic HMAC seal, ownership history timeline, and stolen-device status.
          </p>

          <form action="/verify" method="GET" className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="query"
                required
                placeholder="TC-CERT-2026-XXXXXXXX or verify-…"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Verify Authenticity
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {demoEnabled && (
            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              {sampleCert ? (
                <Link
                  href={`/verify/${encodeURIComponent(sampleCert.verificationToken)}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Try sample certificate ({sampleCert.certificateNumber})
                </Link>
              ) : (
                <span className="text-slate-500">Want to test the full workflow?</span>
              )}
              <Link
                href="/demo"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Explore Demo Dashboard →
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
