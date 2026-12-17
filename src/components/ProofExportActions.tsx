'use client';

import React, { useState } from 'react';
import { Download, Share2, Check } from 'lucide-react';

export interface CryptographicProofBundle {
  schema: 'trustchain.proof.v1';
  exportedAt: string;
  architectureNote: string;
  certificate: {
    certificateNumber: string;
    status: string;
    issuedAt: string;
    payloadHash: string;
    hmacSignature: string;
    verifyUrl: string;
  };
  transaction: {
    transactionCode: string;
    status: string;
    chainHash: string;
    previousChainHash: string | null;
  };
  hardware: {
    brand: string;
    model: string;
    deviceType: string;
    serialNumber: string | null;
    imei: string | null;
    flagStatus: string;
  } | null;
  evidenceHashes: Array<{
    fileName: string;
    evidenceType: string;
    sha256: string;
  }>;
  trustScore?: {
    score: number;
    grade: string;
    riskLevel: string;
  };
}

interface ProofExportActionsProps {
  bundle: CryptographicProofBundle;
  showListingSnippet?: boolean;
}

export function ProofExportActions({
  bundle,
  showListingSnippet = true,
}: ProofExportActionsProps) {
  const [copiedListing, setCopiedListing] = useState(false);

  function handleDownloadProof() {
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trustchain-proof-${bundle.certificate.certificateNumber}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleCopyListingSnippet() {
    const deviceName = bundle.hardware
      ? `${bundle.hardware.brand} ${bundle.hardware.model}`
      : 'Verified Device';
    const scoreLine = bundle.trustScore
      ? `Trust Score: ${bundle.trustScore.score}/100 (Grade ${bundle.trustScore.grade}) · `
      : '';
    const statusLine =
      bundle.certificate.status === 'ACTIVE' && bundle.hardware?.flagStatus === 'NONE'
        ? 'Clean Serial/IMEI · HMAC-SHA256 Verified'
        : `Status: ${bundle.certificate.status}`;

    const snippet = [
      `✅ TrustChain Verified Ownership — ${deviceName}`,
      `${scoreLine}${statusLine}`,
      `Certificate: ${bundle.certificate.certificateNumber}`,
      `Verify authenticity & SHA-256 evidence (no account needed): ${bundle.certificate.verifyUrl}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedListing(true);
      setTimeout(() => setCopiedListing(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleDownloadProof}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
        title="Download self-contained SHA-256 & HMAC proof bundle for offline verification"
      >
        <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        Proof JSON
      </button>

      {showListingSnippet && (
        <button
          type="button"
          onClick={handleCopyListingSnippet}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
          title="Copy ready-to-paste trust block for Facebook Marketplace, eBay, or Swappa"
        >
          {copiedListing ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Listing Proof Copied!
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              Copy Marketplace Snippet
            </>
          )}
        </button>
      )}
    </div>
  );
}
