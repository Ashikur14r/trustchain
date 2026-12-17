'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Fingerprint,
  Lock,
  Cpu,
  CheckCircle2,
  FileCheck2,
  ArrowRight,
} from 'lucide-react';

type SampleKey = 'clean' | 'stolen' | 'disputed';

interface SampleDevice {
  key: SampleKey;
  tabLabel: string;
  device: string;
  certNumber: string;
  serial: string;
  imei: string;
  score: number;
  grade: string;
  statusLabel: string;
  tone: 'emerald' | 'rose' | 'amber';
  banner: string;
  hops: Array<{ from: string; to: string; meta: string; badge: string }>;
  signals: Array<{ ok: boolean; text: string }>;
  hash: string;
}

const SAMPLES: SampleDevice[] = [
  {
    key: 'clean',
    tabLabel: 'Verified Clean',
    device: 'Apple iPhone 15 Pro · 256GB',
    certNumber: 'TC-CERT-2026-9A4F12',
    serial: 'C39ZT09MP0',
    imei: '490154203237518',
    score: 98,
    grade: 'A+',
    statusLabel: 'HMAC-SHA256 SEALED',
    tone: 'emerald',
    banner: 'High-Confidence Verified Asset — Safe to acquire.',
    hops: [
      { from: 'Alice Morgan', to: 'Bob Lee', meta: 'Genesis · $950 · 98% Battery', badge: 'Sealed' },
      { from: 'Bob Lee', to: 'Charlie Rivera', meta: 'Resale #1 · $860 · Hash-Linked', badge: 'Active' },
    ],
    signals: [
      { ok: true, text: 'GSMA 15-digit IMEI Luhn checksum valid' },
      { ok: true, text: '2 SHA-256 evidence files anchored in vault' },
    ],
    hash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
  },
  {
    key: 'stolen',
    tabLabel: 'Stolen Alert',
    device: 'MacBook Pro 14" M3 Pro',
    certNumber: 'TC-CERT-2026-4E19C0',
    serial: 'FVFZN482MD6R',
    imei: 'N/A (Laptop)',
    score: 12,
    grade: 'F',
    statusLabel: 'REVOKED · STOLEN',
    tone: 'rose',
    banner: 'STOLEN REGISTRY ALERT — Resale transfers blocked globally.',
    hops: [
      { from: 'Studio North', to: 'Maya Chen', meta: 'Genesis · $1,890 · Receipt Anchored', badge: 'Sealed' },
      { from: 'Maya Chen', to: 'Flagged Stolen', meta: 'Police Case #PD-88412 · Cert Revoked', badge: 'Blocked' },
    ],
    signals: [
      { ok: false, text: 'Serial FVFZN482MD6R flagged STOLEN by verified owner' },
      { ok: false, text: 'Certificate revoked — public warning live on /verify' },
    ],
    hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    key: 'disputed',
    tabLabel: 'Risk Flagged',
    device: 'Sony PlayStation 5 Pro · 2TB',
    certNumber: 'TC-CERT-2026-7B22D8',
    serial: 'S01-4829103-K',
    imei: 'N/A (Console)',
    score: 54,
    grade: 'C',
    statusLabel: 'DISPUTED · ANOMALY',
    tone: 'amber',
    banner: 'Elevated Risk — Active buyer dispute & -52% resale drop detected.',
    hops: [
      { from: 'Liam Patel', to: 'Devon Brooks', meta: 'Genesis · $680 · Like New', badge: 'Sealed' },
      { from: 'Devon Brooks', to: 'Pending Resale', meta: 'Resale #1 · $325 (-52% in 19h)', badge: 'Disputed' },
    ],
    signals: [
      { ok: false, text: 'Steep resale price drop (-52%) & rapid flip (<48h)' },
      { ok: false, text: '1 open participant condition dispute requires resolution' },
    ],
    hash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
  },
];

export function HeroInteractiveInspector() {
  const [selected, setSelected] = useState<SampleKey>('clean');
  const [verifiedPulse, setVerifiedPulse] = useState(false);

  const sample = SAMPLES.find((s) => s.key === selected) ?? SAMPLES[0]!;

  const toneStyles = {
    emerald: {
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/35',
      statusText: 'text-emerald-600 dark:text-emerald-400',
      warnIcon: 'text-emerald-500',
      bar: 'bg-emerald-500',
      banner: 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300',
      dot: 'bg-emerald-500',
      icon: ShieldCheck,
    },
    rose: {
      pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/35',
      statusText: 'text-rose-600 dark:text-rose-400',
      warnIcon: 'text-rose-500',
      bar: 'bg-rose-500',
      banner: 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-500/15 dark:border-rose-500/35 dark:text-rose-300',
      dot: 'bg-rose-500',
      icon: AlertTriangle,
    },
    amber: {
      pill: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/35',
      statusText: 'text-amber-600 dark:text-amber-400',
      warnIcon: 'text-amber-500',
      bar: 'bg-amber-500',
      banner: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-500/15 dark:border-amber-500/35 dark:text-amber-300',
      dot: 'bg-amber-500',
      icon: ShieldAlert,
    },
  }[sample.tone];

  const StatusIcon = toneStyles.icon;

  function triggerHashCheck() {
    setVerifiedPulse(true);
    setTimeout(() => setVerifiedPulse(false), 1800);
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl shadow-black/5 dark:shadow-black/60 overflow-hidden transition-colors">
      {/* Hardware Passport Top Rail */}
      <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span className={`w-2 h-2 rounded-full ${toneStyles.dot}`} />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {sample.certNumber}
          </span>
        </div>

        {/* Interactive State Switcher */}
        <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0.5 gap-0.5">
          {SAMPLES.map((s) => {
            const active = s.key === selected;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setSelected(s.key);
                  setVerifiedPulse(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Passport Body */}
      <div className="p-5 sm:p-6 space-y-4">
        {/* Device Title + Live Trust Score */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider ${toneStyles.statusText}`}
            >
              <StatusIcon className="w-3.5 h-3.5" />
              {sample.statusLabel}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
              {sample.device}
            </h3>
          </div>
          <div
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-right font-mono ${toneStyles.pill}`}
          >
            <div className="text-[10px] uppercase tracking-wider opacity-80">AI Trust</div>
            <div className="text-sm font-extrabold tabular-nums">
              {sample.score}/100 · {sample.grade}
            </div>
          </div>
        </div>

        {/* Verdict Bar */}
        <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${toneStyles.banner}`}>
          {sample.banner}
        </div>

        {/* Custody Hops */}
        <div className="space-y-2">
          {sample.hops.map((hop, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5"
            >
              <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-800 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                0{idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                  <span>{hop.from}</span>
                  <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{hop.to}</span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {hop.meta}
                </p>
              </div>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                  hop.badge === 'Blocked'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'
                    : hop.badge === 'Disputed'
                      ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30'
                }`}
              >
                {hop.badge}
              </span>
            </div>
          ))}
        </div>

        {/* AI Signals */}
        <div className="space-y-1.5 pt-1">
          {sample.signals.map((sig, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-snug">
              {sig.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${toneStyles.warnIcon}`} />
              )}
              <span>{sig.text}</span>
            </div>
          ))}
        </div>

        {/* Hardware Metadata + Interactive Hash Check */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Fingerprint className="w-3.5 h-3.5 text-emerald-500" />
              {sample.serial}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-slate-400" />
              {sample.hash.slice(0, 12)}…
            </span>
          </div>

          <button
            type="button"
            onClick={triggerHashCheck}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/60 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
          >
            {verifiedPulse ? (
              <>
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">SHA-256 Verified</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Verify Hash</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
