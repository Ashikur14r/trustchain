'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldX,
  Cpu,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import type { TrustIntelligenceReport } from '@/services/trust-intelligence.service';

export function TrustScoreCard({ report }: { report: TrustIntelligenceReport }) {
  const [showFormula, setShowFormula] = useState(false);

  const palette = {
    LOW: {
      badge:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/25 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/40',
      bar: 'bg-emerald-600 dark:bg-emerald-500',
      scoreText: 'text-emerald-600 dark:text-emerald-400',
      border: 'border-slate-200 dark:border-slate-800',
    },
    MODERATE: {
      badge:
        'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30',
      bar: 'bg-indigo-500',
      scoreText: 'text-indigo-600 dark:text-indigo-400',
      border: 'border-slate-200 dark:border-slate-800',
    },
    ELEVATED: {
      badge:
        'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
      bar: 'bg-amber-500',
      scoreText: 'text-amber-600 dark:text-amber-400',
      border: 'border-amber-200 dark:border-amber-800/60',
    },
    CRITICAL: {
      badge:
        'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30',
      bar: 'bg-rose-600',
      scoreText: 'text-rose-600 dark:text-rose-400',
      border: 'border-rose-300 dark:border-rose-800/70',
    },
  }[report.riskLevel];

  const signalSum = report.signals.reduce((acc, s) => acc + s.impact, 0);

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-slate-900 border ${palette.border} p-6 shadow-xs space-y-5 transition-colors`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Cpu className="w-3.5 h-3.5" />
            TrustChain Transparent Risk &amp; Provenance Score
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            {report.verdict}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${palette.badge}`}
            >
              <Sparkles className="w-3 h-3" />
              Grade {report.grade} · {report.riskLevel} RISK
            </span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            {report.recommendation}
          </p>
        </div>

        {/* Numeric Score Pill */}
        <div className="shrink-0 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-4 py-2.5 text-right">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Trust Score
          </div>
          <div className={`text-2xl font-extrabold tabular-nums leading-tight ${palette.scoreText}`}>
            {report.score}
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">/100</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${palette.bar}`}
          style={{ width: `${report.score}%` }}
        />
      </div>

      {/* Explainable Signal Breakdown with Explicit Weights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {report.signals.map((sig) => {
          const Icon =
            sig.status === 'positive'
              ? CheckCircle2
              : sig.status === 'critical'
                ? ShieldX
                : AlertTriangle;
          const iconColor =
            sig.status === 'positive'
              ? 'text-emerald-600 dark:text-emerald-400'
              : sig.status === 'critical'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-amber-600 dark:text-amber-400';
          const boxTone =
            sig.status === 'positive'
              ? 'bg-slate-50/80 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800'
              : sig.status === 'critical'
                ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60'
                : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50';
          const impactBadge =
            sig.impact >= 0
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
              : sig.status === 'critical'
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';

          return (
            <div
              key={sig.code}
              className={`rounded-xl border p-3 flex items-start gap-2.5 ${boxTone}`}
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {sig.label}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${impactBadge}`}
                  >
                    {sig.impact >= 0 ? `+${sig.impact}` : sig.impact} pts
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                  {sig.detail}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transparent Formula Drawer + Honesty Notice */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            Deterministic open-weight score — always physically match Serial/IMEI on the device at handover.
          </span>
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1 font-mono font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
          >
            {showFormula ? 'Hide Formula' : 'How is this calculated?'}
            {showFormula ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showFormula && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1.5">
            <div className="font-bold text-slate-900 dark:text-white">
              Formula: clamp(Base 55 + Signal Sum ({signalSum >= 0 ? `+${signalSum}` : signalSum}), 0, 100) = {report.score}/100
            </div>
            <p className="font-sans text-slate-500 dark:text-slate-400 leading-relaxed">
              Every record starts at a neutral baseline of <strong>55</strong>. Verified cryptography (+12 HMAC, +8 to +12 chain), clean stolen registry (+10), dual Serial+Luhn IMEI (+10), and SHA-256 evidence (+5 to +10) add points. Active disputes (-25), price-drop/48h-flip anomalies (-8 to -12), risky condition keywords (-10 to -20), or invalid IMEI checksums (-10) deduct points. Stolen, tampered, or revoked hardware is hard-capped at <strong>≤ 15 (Grade F)</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
