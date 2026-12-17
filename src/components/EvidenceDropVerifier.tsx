'use client';

import React, { useState } from 'react';
import { FileCheck2, ShieldAlert, UploadCloud } from 'lucide-react';

interface EvidenceItem {
  id: string;
  fileName: string;
  evidenceType: string;
  fileHash: string;
}

export function EvidenceDropVerifier({ evidence }: { evidence: EvidenceItem[] }) {
  const [result, setResult] = useState<{
    fileName: string;
    hash: string;
    matched: EvidenceItem | null;
  } | null>(null);
  const [computing, setComputing] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setComputing(true);
    try {
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      const hashHex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const matched = evidence.find((e) => e.fileHash.toLowerCase() === hashHex) ?? null;
      setResult({ fileName: file.name, hash: hashHex, matched });
    } finally {
      setComputing(false);
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-500/10 p-5 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Zero-Upload SHA-256 Evidence Verifier
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Select any photo or PDF to compute its SHA-256 locally in your browser (the file never leaves your device) and verify it against this certificate&apos;s evidence manifest.
          </p>
        </div>

        <label className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 cursor-pointer shadow-xs transition">
          {computing ? 'Hashing…' : 'Verify Local File'}
          <input
            type="file"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>
      </div>

      {result && (
        <div
          className={`mt-4 rounded-xl p-3.5 text-xs border ${
            result.matched
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 font-bold mb-1">
            {result.matched ? (
              <>
                <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                EXACT CRYPTOGRAPHIC MATCH — Matches &ldquo;{result.matched.fileName}&rdquo;
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                NO MATCH — File &ldquo;{result.fileName}&rdquo; does not match any certified evidence
              </>
            )}
          </div>
          <div className="font-mono text-[11px] break-all opacity-80">
            Computed SHA-256: {result.hash}
          </div>
        </div>
      )}
    </div>
  );
}
