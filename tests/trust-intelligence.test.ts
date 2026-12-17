import { describe, it, expect } from 'vitest';
import {
  evaluateTrustIntelligence,
  validateImeiLuhn,
} from '@/services/trust-intelligence.service';
import type { ProvenanceReport } from '@/services/provenance.service';

describe('TrustChain AI Risk & Provenance Intelligence Engine', () => {
  it('validates 15-digit IMEIs with GSMA Luhn checksum', () => {
    expect(validateImeiLuhn('490154203237518')).toBe(true);
    expect(validateImeiLuhn('490154203237519')).toBe(false);
    expect(validateImeiLuhn('12345')).toBe(false);
  });

  it('scores a clean, HMAC-verified, multi-hop device with evidence as A+ LOW risk', () => {
    const provenance: ProvenanceReport = {
      serialNumber: 'C39ZT09MP0',
      imei: '490154203237518',
      isStolenOrBlocked: false,
      activeStolenReason: null,
      activeFlagStatus: 'NONE',
      chainIntegrityValid: true,
      totalTransfers: 2,
      hops: [
        {
          transactionId: 'tx-1',
          transactionCode: 'TC-001',
          status: 'CONFIRMED',
          sellerName: 'Alice',
          buyerName: 'Bob',
          agreedPriceCents: 95000,
          confirmedAt: new Date('2026-01-01T00:00:00Z'),
          createdAt: new Date('2026-01-01T00:00:00Z'),
          chainHash: 'a'.repeat(64),
          previousChainHash: null,
          certificateNumber: 'TC-CERT-1',
          certificateStatus: 'ACTIVE',
          flagStatus: 'NONE',
          hashValid: true,
        },
        {
          transactionId: 'tx-2',
          transactionCode: 'TC-002',
          status: 'CONFIRMED',
          sellerName: 'Bob',
          buyerName: 'Charlie',
          agreedPriceCents: 86000,
          confirmedAt: new Date('2026-02-15T00:00:00Z'),
          createdAt: new Date('2026-02-15T00:00:00Z'),
          chainHash: 'b'.repeat(64),
          previousChainHash: 'a'.repeat(64),
          certificateNumber: 'TC-CERT-2',
          certificateStatus: 'ACTIVE',
          flagStatus: 'NONE',
          hashValid: true,
        },
      ],
    };

    const report = evaluateTrustIntelligence({
      transactionStatus: 'CONFIRMED',
      certificateStatus: 'ACTIVE',
      signatureValid: true,
      serialNumber: 'C39ZT09MP0',
      imei: '490154203237518',
      conditionDescription: 'Mint condition, 98% battery health, original box included.',
      agreedPriceCents: 86000,
      evidenceCount: 2,
      deviceFlagStatus: 'NONE',
      provenance,
    });

    expect(report.score).toBeGreaterThanOrEqual(92);
    expect(report.grade).toBe('A+');
    expect(report.riskLevel).toBe('LOW');
    expect(report.metrics.imeiValid).toBe(true);
  });

  it('caps stolen/revoked devices as CRITICAL risk (F)', () => {
    const report = evaluateTrustIntelligence({
      transactionStatus: 'CONFIRMED',
      certificateStatus: 'REVOKED',
      signatureValid: true,
      serialNumber: 'C39ZT09MP0',
      evidenceCount: 2,
      deviceFlagStatus: 'STOLEN',
    });

    expect(report.riskLevel).toBe('CRITICAL');
    expect(report.grade).toBe('F');
    expect(report.score).toBeLessThanOrEqual(15);
    expect(report.signals.some((s) => s.code === 'STOLEN_OR_REVOKED')).toBe(true);
  });

  it('flags steep resale price drops, rapid flips, and risky condition keywords', () => {
    const provenance: ProvenanceReport = {
      serialNumber: 'SN-TEST',
      imei: null,
      isStolenOrBlocked: false,
      activeStolenReason: null,
      activeFlagStatus: 'NONE',
      chainIntegrityValid: true,
      totalTransfers: 2,
      hops: [
        {
          transactionId: 'tx-1',
          transactionCode: 'TC-001',
          status: 'CONFIRMED',
          sellerName: 'Alice',
          buyerName: 'Bob',
          agreedPriceCents: 100000,
          confirmedAt: new Date('2026-03-01T10:00:00Z'),
          createdAt: new Date('2026-03-01T10:00:00Z'),
          chainHash: 'a'.repeat(64),
          previousChainHash: null,
          certificateNumber: 'TC-CERT-1',
          certificateStatus: 'ACTIVE',
          flagStatus: 'NONE',
          hashValid: true,
        },
        {
          transactionId: 'tx-2',
          transactionCode: 'TC-002',
          status: 'CONFIRMED',
          sellerName: 'Bob',
          buyerName: 'Charlie',
          agreedPriceCents: 40000,
          confirmedAt: new Date('2026-03-01T18:00:00Z'),
          createdAt: new Date('2026-03-01T18:00:00Z'),
          chainHash: 'b'.repeat(64),
          previousChainHash: 'a'.repeat(64),
          certificateNumber: 'TC-CERT-2',
          certificateStatus: 'ACTIVE',
          flagStatus: 'NONE',
          hashValid: true,
        },
      ],
    };

    const report = evaluateTrustIntelligence({
      transactionStatus: 'CONFIRMED',
      certificateStatus: 'ACTIVE',
      signatureValid: true,
      serialNumber: 'SN-TEST',
      conditionDescription: 'Sold as-is, cracked screen and icloud lock bypass.',
      agreedPriceCents: 40000,
      evidenceCount: 0,
      deviceFlagStatus: 'NONE',
      provenance,
    });

    const codes = report.signals.map((s) => s.code);
    expect(codes).toContain('PRICE_DROP_ANOMALY');
    expect(codes).toContain('RAPID_FLIP');
    expect(codes).toContain('CONDITION_RISK_TERMS');
    expect(codes).toContain('NO_EVIDENCE');
    expect(report.riskLevel).toBe('ELEVATED');
  });
});
