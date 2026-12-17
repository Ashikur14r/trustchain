'use client';

import React, { useState } from 'react';
import { WifiOff, FileJson, ShieldCheck, ShieldAlert, FileCheck2, UploadCloud } from 'lucide-react';
import type { CryptographicProofBundle } from '@/components/ProofExportActions';

export function OfflineProofVerifier() {
  const [bundle, setBundle] = useState<CryptographicProofBundle | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [fileCheck, setFileCheck] = useState<{
    fileName: string;
    hash: string;
    matchedName: string | null;
  } | null>(null);

  async function handleProofUpload(file: File | undefined) {
    if (!file) return;
    setParseError(null);
    setFileCheck(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as CryptographicProofBundle;
      if (parsed?.schema !== 'trustchain.proof.v1' || !parsed.certificate?.certificateNumber) {
        setParseError('Not a valid TrustChain Proof JSON (expected schema: trustchain.proof.v1).');
        setBundle(null);
        return;
      }
      setBundle(parsed);
    } catch {
      setParseError('Could not parse JSON file. Select an unmodified trustchain-proof-*.json file.');
      setBundle(null);
    }
  }

  async function handleEvidenceCheck(file: File | undefined) {
    if (!file || !bundle) return;
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const hashHex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const matched = bundle.evidenceHashes.find((e) => e.sha256.toLowerCase() === hashHex);
    setFileCheck({
      fileName: file.name,
      hash: hashHex,
      matchedName: matched?.fileName ?? null,
    });
  }

  return (
    <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-4 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <WifiOff className="w-3.5 h-3.5" />
            Works Offline · Zero Server Calls
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            Offline Proof Bundle Verifier
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            In a basement or parking garage with poor reception? Load any exported <span className="font-mono">trustchain-proof-*.json</span> file to inspect the record and verify evidence SHA-256 hashes 100% locally.
          </p>
        </div>
        <label className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/60 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition">
          <FileJson className="w-3.5 h-3.5 text-emerald-500" />
          Load Proof JSON
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => void handleProofUpload(e.target.files?.[0])}
          />
        </label>
      </div>

      {parseError && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
          {parseError}
        </div>
      )}

      {bundle && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {bundle.certificate.certificateNumber} ({bundle.certificate.status})
            </span>
            {bundle.trustScore && (
              <span className="font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                Trust {bundle.trustScore.score}/100 · {bundle.trustScore.grade}
              </span>
            )}
          </div>

          {bundle.hardware && (
            <div className="text-slate-700 dark:text-slate-200">
              <strong>
                {bundle.hardware.brand} {bundle.hardware.model}
              </strong>{' '}
              · S/N: <span className="font-mono">{bundle.hardware.serialNumber || 'N/A'}</span> ·
              IMEI: <span className="font-mono">{bundle.hardware.imei || 'N/A'}</span>
            </div>
          )}

          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
            Chain Hash: {bundle.transaction.chainHash}
          </div>

          {bundle.evidenceHashes.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-600 dark:text-slate-400">
                {bundle.evidenceHashes.length} SHA-256 evidence{' '}
                {bundle.evidenceHashes.length === 1 ? 'hash' : 'hashes'} inside bundle
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white text-[11px] font-semibold cursor-pointer transition">
                <UploadCloud className="w-3.5 h-3.5" />
                Verify Photo/PDF Offline
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => void handleEvidenceCheck(e.target.files?.[0])}
                />
              </label>
            </div>
          )}

          {fileCheck && (
            <div
              className={`rounded-lg p-2.5 border text-[11px] ${
                fileCheck.matchedName
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {fileCheck.matchedName ? (
                  <>
                    <FileCheck2 className="w-3.5 h-3.5" />
                    OFFLINE MATCH — Matches &ldquo;{fileCheck.matchedName}&rdquo;
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    NO MATCH — &ldquo;{fileCheck.fileName}&rdquo; does not match this proof bundle
                  </>
                )}
              </div>
              <div className="font-mono break-all opacity-80 mt-0.5">SHA-256: {fileCheck.hash}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
