'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { DEMO_PERSONAS, type DemoPersonaKey } from '@/lib/demo';

function DemoEntryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPersona = (searchParams.get('persona') || 'alice') as DemoPersonaKey;
  const [error, setError] = useState<string | null>(null);
  const [launching, setLaunching] = useState(true);

  async function launch(persona: DemoPersonaKey) {
    setError(null);
    setLaunching(true);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Demo mode is currently unavailable.');
        setLaunching(false);
        return;
      }
      router.replace('/dashboard');
      router.refresh();
    } catch {
      setError('Could not connect to start demo mode.');
      setLaunching(false);
    }
  }

  useEffect(() => {
    const validKey: DemoPersonaKey =
      requestedPersona === 'bob' || requestedPersona === 'charlie'
        ? requestedPersona
        : 'alice';
    void launch(validKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedPersona]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl bg-white/5 border border-white/10 p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">TrustChain Live Demo</h1>
            <p className="text-xs text-slate-400">
              Instant sandbox access with pre-seeded ownership chains
            </p>
          </div>
        </div>

        {launching && !error ? (
          <div className="py-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-200">
              Preparing demo workspace &amp; opening dashboard…
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-4 py-3 text-sm text-rose-200">
                {error}
              </div>
            )}
            <p className="text-sm text-slate-300">
              Choose a demo persona to enter the dashboard:
            </p>
            <div className="space-y-2.5">
              {DEMO_PERSONAS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => launch(p.key)}
                  className="w-full text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-sm font-semibold text-white">{p.name}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                        {p.roleLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{p.summary}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <Link href="/" className="hover:text-white">
                ← Back to Home
              </Link>
              <Link href="/login" className="text-indigo-300 hover:underline">
                Sign in with your own account
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DemoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
        </div>
      }
    >
      <DemoEntryInner />
    </Suspense>
  );
}
