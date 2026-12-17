import type { ProvenanceReport } from './provenance.service';

export type TrustRiskLevel = 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
export type TrustGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
export type TrustSignalStatus = 'positive' | 'warning' | 'critical';

export interface TrustSignal {
  code: string;
  label: string;
  detail: string;
  status: TrustSignalStatus;
  impact: number;
}

export interface TrustIntelligenceReport {
  score: number;
  grade: TrustGrade;
  riskLevel: TrustRiskLevel;
  verdict: string;
  recommendation: string;
  signals: TrustSignal[];
  metrics: {
    evidenceCount: number;
    chainDepth: number;
    imeiValid: boolean | null;
    priceDeltaPercent: number | null;
  };
}

export interface TrustIntelligenceInput {
  transactionStatus: string;
  certificateStatus?: string | null;
  signatureValid?: boolean | null;
  serialNumber?: string | null;
  imei?: string | null;
  conditionDescription?: string | null;
  agreedPriceCents?: number | null;
  evidenceCount: number;
  deviceFlagStatus?: string | null;
  openDisputesCount?: number;
  provenance?: ProvenanceReport | null;
}

const HIGH_RISK_CONDITION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(icloud\s*lock|activation\s*lock|mdm\s*lock|frp\s*lock|bypass)\b/i, label: 'Activation / MDM lock mention' },
  { pattern: /\b(blacklisted|bad\s*esn|bad\s*imei|blocked\s*imei)\b/i, label: 'Carrier blacklist mention' },
  { pattern: /\b(water\s*damage|liquid\s*damage|corrosion)\b/i, label: 'Liquid damage reported' },
  { pattern: /\b(cracked\s*screen|shattered|broken\s*display|for\s*parts)\b/i, label: 'Significant physical damage reported' },
  { pattern: /\b(no\s*receipt|untested|as[\s-]is)\b/i, label: 'Unverified condition disclaimer' },
];

/**
 * Validates a 15-digit GSM/ITU IMEI using the standard Luhn checksum algorithm.
 */
export function validateImeiLuhn(raw: string): boolean {
  const digits = raw.replace(/[\s-]/g, '');
  if (!/^\d{15}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(digits[i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function scoreToGrade(score: number): TrustGrade {
  if (score >= 92) return 'A+';
  if (score >= 82) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

/**
 * Multi-signal cryptographic, provenance, and behavioral trust intelligence engine.
 */
export function evaluateTrustIntelligence(
  input: TrustIntelligenceInput
): TrustIntelligenceReport {
  let score = 55;
  const signals: TrustSignal[] = [];

  const isStolenOrTampered =
    input.deviceFlagStatus === 'STOLEN' ||
    input.deviceFlagStatus === 'TAMPERED' ||
    input.provenance?.isStolenOrBlocked === true ||
    input.certificateStatus === 'REVOKED';

  // 1. Stolen / Revoked / Tampered check (hard override)
  if (isStolenOrTampered) {
    score -= 70;
    signals.push({
      code: 'STOLEN_OR_REVOKED',
      label: 'Stolen / Revoked Registry Alert',
      detail:
        input.provenance?.activeStolenReason ||
        'Hardware identifier or certificate is flagged STOLEN, TAMPERED, or REVOKED in TrustChain.',
      status: 'critical',
      impact: -70,
    });
  } else {
    score += 10;
    signals.push({
      code: 'REGISTRY_CLEAN',
      label: 'Clean Stolen-Device Registry',
      detail: 'No active theft, tampering, or certificate revocation alerts on this hardware.',
      status: 'positive',
      impact: 10,
    });
  }

  // 2. Cryptographic Signature & Chain Integrity
  if (input.signatureValid === false) {
    score -= 45;
    signals.push({
      code: 'HMAC_INVALID',
      label: 'HMAC-SHA256 Seal Mismatch',
      detail: 'Certificate signature verification failed; record integrity may be compromised.',
      status: 'critical',
      impact: -45,
    });
  } else if (input.signatureValid === true) {
    score += 12;
    signals.push({
      code: 'HMAC_VALID',
      label: 'HMAC-SHA256 Seal Verified',
      detail: 'Cryptographic certificate signature matches the immutable transaction payload.',
      status: 'positive',
      impact: 12,
    });
  }

  const chainDepth = input.provenance?.totalTransfers ?? 0;
  if (input.provenance && !input.provenance.chainIntegrityValid) {
    score -= 40;
    signals.push({
      code: 'CHAIN_BROKEN',
      label: 'Broken SHA-256 Hash Chain',
      detail: 'One or more historical ownership hops failed deterministic SHA-256 verification.',
      status: 'critical',
      impact: -40,
    });
  } else if (chainDepth > 0) {
    const chainBonus = Math.min(12, 8 + (chainDepth > 1 ? 4 : 0));
    score += chainBonus;
    signals.push({
      code: 'CHAIN_VERIFIED',
      label: `Verified ${chainDepth}-Hop Provenance Chain`,
      detail:
        chainDepth > 1
          ? `Continuous multi-owner SHA-256 history verified across ${chainDepth} transfers.`
          : 'Genesis ownership block cryptographically sealed in TrustChain.',
      status: 'positive',
      impact: chainBonus,
    });
  }

  // 3. Hardware Identity & IMEI Luhn Validation
  const hasSerial = Boolean(input.serialNumber?.trim());
  const rawImei = input.imei?.trim() || '';
  const imeiValid = rawImei ? validateImeiLuhn(rawImei) : null;

  if (hasSerial && imeiValid === true) {
    score += 10;
    signals.push({
      code: 'DUAL_HW_ID_VERIFIED',
      label: 'Serial + Luhn-Valid IMEI Format Bound',
      detail:
        'Both Serial Number and a mathematically valid 15-digit IMEI (Luhn checksum) are bound. Always cross-check carrier blacklist & dial *#06# on device.',
      status: 'positive',
      impact: 10,
    });
  } else if (hasSerial) {
    score += 6;
    signals.push({
      code: 'SERIAL_BOUND',
      label: 'Hardware Serial Number Bound',
      detail: 'Device serial number is indexed for provenance linking and stolen-device protection.',
      status: 'positive',
      impact: 6,
    });
  } else if (!rawImei) {
    score -= 12;
    signals.push({
      code: 'NO_HW_ID',
      label: 'Missing Serial Number & IMEI',
      detail: 'Without a hardware identifier, stolen-device blocking and resale linking cannot be enforced.',
      status: 'warning',
      impact: -12,
    });
  }

  if (imeiValid === false) {
    score -= 10;
    signals.push({
      code: 'IMEI_LUHN_FAILED',
      label: 'IMEI Checksum Anomaly',
      detail: 'Provided IMEI did not pass standard 15-digit GSMA Luhn checksum validation — verify physically on device.',
      status: 'warning',
      impact: -10,
    });
  }

  // 4. Evidence Vault Completeness
  if (input.evidenceCount >= 2) {
    score += 10;
    signals.push({
      code: 'STRONG_EVIDENCE',
      label: `Rich SHA-256 Evidence Vault (${input.evidenceCount} files)`,
      detail: 'Multiple hashed photos/receipts are anchored for zero-upload local verification.',
      status: 'positive',
      impact: 10,
    });
  } else if (input.evidenceCount === 1) {
    score += 5;
    signals.push({
      code: 'BASIC_EVIDENCE',
      label: '1 SHA-256 Evidence File Anchored',
      detail: 'Evidence hash recorded. Adding a receipt or serial-screen photo strengthens buyer confidence.',
      status: 'positive',
      impact: 5,
    });
  } else {
    score -= 8;
    signals.push({
      code: 'NO_EVIDENCE',
      label: 'No Evidence Files Attached',
      detail: 'No photos or purchase receipts are anchored in the SHA-256 vault for this transfer.',
      status: 'warning',
      impact: -8,
    });
  }

  // 5. Disputes & Pending Status
  if (
    input.transactionStatus === 'DISPUTED' ||
    input.certificateStatus === 'DISPUTED' ||
    (input.openDisputesCount ?? 0) > 0
  ) {
    score -= 25;
    signals.push({
      code: 'ACTIVE_DISPUTE',
      label: 'Active Participant Dispute',
      detail: 'An open dispute is attached to this transaction. Resolve before proceeding with any resale.',
      status: 'warning',
      impact: -25,
    });
  } else if (input.transactionStatus === 'PENDING') {
    score -= 5;
    signals.push({
      code: 'PENDING_CONFIRMATION',
      label: 'Awaiting Buyer Confirmation',
      detail: 'Transfer is not yet finalized; HMAC certificate will be minted upon buyer acceptance.',
      status: 'warning',
      impact: -5,
    });
  }

  // 6. Provenance Price Anomaly & Rapid Resale Velocity
  let priceDeltaPercent: number | null = null;
  const hops = input.provenance?.hops ?? [];
  if (hops.length >= 2) {
    const prev = hops[hops.length - 2];
    const curr = hops[hops.length - 1];
    if (prev && curr) {
      if (prev.agreedPriceCents > 0) {
        priceDeltaPercent = Math.round(
          ((curr.agreedPriceCents - prev.agreedPriceCents) / prev.agreedPriceCents) * 100
        );
        if (priceDeltaPercent <= -45) {
          score -= 12;
          signals.push({
            code: 'PRICE_DROP_ANOMALY',
            label: `Steep Resale Price Drop (${priceDeltaPercent}%)`,
            detail: 'Significant valuation drop from prior confirmed hop — inspect closely for undisclosed defects.',
            status: 'warning',
            impact: -12,
          });
        }
      }

      if (prev.confirmedAt && curr.confirmedAt) {
        const hoursBetween =
          Math.abs(new Date(curr.confirmedAt).getTime() - new Date(prev.confirmedAt).getTime()) /
          3_600_000;
        if (hoursBetween < 48) {
          score -= 8;
          signals.push({
            code: 'RAPID_FLIP',
            label: 'High-Velocity Resale (<48h)',
            detail: 'Device changed hands twice within 48 hours. Verify original seller authenticity.',
            status: 'warning',
            impact: -8,
          });
        }
      }
    }
  }

  // 7. Condition Description NLP Risk Screening
  const conditionText = input.conditionDescription?.trim() || '';
  if (conditionText) {
    const matchedRisks = HIGH_RISK_CONDITION_PATTERNS.filter((r) => r.pattern.test(conditionText));
    if (matchedRisks.length > 0) {
      const penalty = Math.min(20, matchedRisks.length * 10);
      score -= penalty;
      signals.push({
        code: 'CONDITION_RISK_TERMS',
        label: 'Condition Disclosure Risk Flags',
        detail: `Detected in condition notes: ${matchedRisks.map((m) => m.label).join(', ')}.`,
        status: 'warning',
        impact: -penalty,
      });
    }
  }

  const clampedScore = Math.max(0, Math.min(100, isStolenOrTampered ? Math.min(score, 15) : score));
  const grade = scoreToGrade(clampedScore);

  let riskLevel: TrustRiskLevel;
  let verdict: string;
  let recommendation: string;

  if (isStolenOrTampered || clampedScore < 35) {
    riskLevel = 'CRITICAL';
    verdict = 'Critical Alert — Do Not Purchase';
    recommendation =
      'This device has critical integrity or stolen-registry alerts. Do not complete payment or accept handover.';
  } else if (clampedScore < 65) {
    riskLevel = 'ELEVATED';
    verdict = 'Elevated Risk — Manual Audit Required';
    recommendation =
      'Review the flagged warnings above, verify the physical serial/IMEI in person, and request additional evidence.';
  } else if (clampedScore < 85) {
    riskLevel = 'MODERATE';
    verdict = 'Verified — Standard Inspection Advised';
    recommendation =
      'Core registry checks passed. Confirm physical condition and match the serial number before finalizing.';
  } else {
    riskLevel = 'LOW';
    verdict = 'High-Confidence Verified Asset';
    recommendation =
      'Cryptographic seal, clean stolen registry, and provenance signals all align with high buyer confidence.';
  }

  return {
    score: clampedScore,
    grade,
    riskLevel,
    verdict,
    recommendation,
    signals,
    metrics: {
      evidenceCount: input.evidenceCount,
      chainDepth,
      imeiValid,
      priceDeltaPercent,
    },
  };
}
