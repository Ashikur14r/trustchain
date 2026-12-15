import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { registerUser } from '@/services/auth.service';
import {
  cancelTransaction,
  clearDeviceStolenFlag,
  confirmTransaction,
  createTransaction,
  flagDeviceStolen,
  openDispute,
  resolveDispute,
} from '@/services/transaction.service';
import { verifyCertificateByQuery } from '@/services/certificate.service';
import { getDeviceProvenance } from '@/services/provenance.service';

const SAMPLE_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

describe('TrustChain Provenance, Disputes, Stolen-Device Flagging & Verification', () => {
  it('links multi-owner resales into a tamper-evident SHA-256 provenance chain and verifies HMAC certificate', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'alice@tc.io', password: 'Password1234' });
    const bob = await registerUser({ name: 'Bob', email: 'bob@tc.io', password: 'Password1234' });
    const charlie = await registerUser({ name: 'Charlie', email: 'charlie@tc.io', password: 'Password1234' });

    // Self-transfer must be rejected
    await expect(
      createTransaction({
        sellerId: alice.id,
        buyerEmail: alice.email,
        deviceType: 'Smartphone',
        brand: 'Apple',
        model: 'iPhone 15 Pro',
        serialNumber: 'SN-CHAIN-001',
        agreedPrice: 900,
        conditionDescription: 'Mint condition',
        accessories: [],
      })
    ).rejects.toMatchObject({ statusCode: 422, code: 'SELF_TRANSFER_FORBIDDEN' });

    // Transfer 1 (Genesis): Alice -> Bob with PNG evidence
    const t1 = await createTransaction({
      sellerId: alice.id,
      buyerEmail: bob.email,
      deviceType: 'Smartphone',
      brand: 'Apple',
      model: 'iPhone 15 Pro',
      serialNumber: 'SN-CHAIN-001',
      imei: '354892110293847',
      agreedPrice: 950,
      conditionDescription: 'Mint condition, 98% battery',
      accessories: [{ name: '20W Charger', condition: 'Like New' }],
      evidenceFiles: [
        { originalName: 'screen.png', buffer: SAMPLE_PNG, evidenceType: 'condition' },
      ],
    });

    // Seller cannot confirm
    await expect(
      confirmTransaction({ transactionId: t1.id, actorUserId: alice.id })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Buyer confirms -> issues HMAC-signed certificate
    const { certificate: cert1 } = await confirmTransaction({
      transactionId: t1.id,
      actorUserId: bob.id,
      buyerNotes: 'Verified IMEI in person',
    });

    // Double-confirm fails
    await expect(
      confirmTransaction({ transactionId: t1.id, actorUserId: bob.id })
    ).rejects.toMatchObject({ statusCode: 409 });

    // Transfer 2 (Resale #1): Bob -> Charlie with same serial (normalized formatting differs)
    const t2 = await createTransaction({
      sellerId: bob.id,
      buyerEmail: charlie.email,
      deviceType: 'Smartphone',
      brand: 'Apple',
      model: 'iPhone 15 Pro',
      serialNumber: 'sn-chain-001',
      imei: '354892110293847',
      agreedPrice: 820,
      conditionDescription: 'Great condition, 94% battery',
      accessories: [],
    });

    expect(t2.previousTransactionId).toBe(t1.id);
    expect(t2.previousChainHash).toBe(t1.chainHash);

    const { certificate: cert2 } = await confirmTransaction({
      transactionId: t2.id,
      actorUserId: charlie.id,
    });

    // Public verification validates HMAC seal, QR SVG, masked emails, and 2-hop provenance chain
    const verified = await verifyCertificateByQuery(cert2.verificationToken);
    expect(verified.found).toBe(true);
    expect(verified.signatureValid).toBe(true);
    expect(verified.certificate?.qrCodeSvg).toContain('<svg');
    expect(verified.transaction?.sellerEmailMasked).not.toBe(bob.email);
    expect(verified.provenance?.totalTransfers).toBe(2);
    expect(verified.provenance?.chainIntegrityValid).toBe(true);
    expect(verified.provenance?.hops[0]?.sellerName).toBe('Alice');
    expect(verified.provenance?.hops[1]?.buyerName).toBe('Charlie');

    // Simulating DB tampering invalidates HMAC certificate verification!
    await prisma.certificate.update({
      where: { id: cert1.id },
      data: { payloadHash: '0'.repeat(64) },
    });
    const tamperedVerify = await verifyCertificateByQuery(cert1.certificateNumber);
    expect(tamperedVerify.found).toBe(true);
    expect(tamperedVerify.signatureValid).toBe(false);
  });

  it('supports opening and resolving disputes with live certificate status updates', async () => {
    const seller = await registerUser({ name: 'Seller', email: 's@tc.io', password: 'Password1234' });
    const buyer = await registerUser({ name: 'Buyer', email: 'b@tc.io', password: 'Password1234' });
    const outsider = await registerUser({ name: 'Outsider', email: 'o@tc.io', password: 'Password1234' });

    const tx = await createTransaction({
      sellerId: seller.id,
      buyerEmail: buyer.email,
      deviceType: 'Laptop',
      brand: 'Apple',
      model: 'MacBook Air M3',
      serialNumber: 'MB-DISP-99',
      agreedPrice: 1100,
      conditionDescription: 'Like new',
      accessories: [],
    });
    const { certificate } = await confirmTransaction({ transactionId: tx.id, actorUserId: buyer.id });

    // Outsider cannot open a dispute
    await expect(
      openDispute({
        transactionId: tx.id,
        actorUserId: outsider.id,
        type: 'DISPUTED',
        reason: 'Unauthorized dispute attempt',
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Buyer opens dispute -> certificate & transaction become DISPUTED
    const dispute = await openDispute({
      transactionId: tx.id,
      actorUserId: buyer.id,
      type: 'DISPUTED',
      reason: 'Undisclosed display dead pixels discovered after handover.',
    });

    const duringDispute = await verifyCertificateByQuery(certificate.verificationToken);
    expect(duringDispute.certificate?.status).toBe('DISPUTED');

    // Accused counterparty (seller) CANNOT unilaterally dismiss/resolve a dispute opened by buyer!
    await expect(
      resolveDispute({
        disputeId: dispute.id,
        actorUserId: seller.id,
        resolutionNotes: 'Unilateral dismissal attempt by accused seller.',
        outcome: 'DISMISSED',
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Dispute opener (buyer) resolves dispute -> restores ACTIVE & CONFIRMED
    await resolveDispute({
      disputeId: dispute.id,
      actorUserId: buyer.id,
      resolutionNotes: 'Partial refund of $120 issued and accepted by buyer.',
      outcome: 'RESOLVED',
    });

    const afterResolve = await verifyCertificateByQuery(certificate.verificationToken);
    expect(afterResolve.certificate?.status).toBe('ACTIVE');
    expect(afterResolve.transaction?.status).toBe('CONFIRMED');
  });

  it('flags stolen devices, revokes certificate, blocks fraudulent resales, and restores on recovery', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'a2@tc.io', password: 'Password1234' });
    const bob = await registerUser({ name: 'Bob', email: 'b2@tc.io', password: 'Password1234' });
    const thief = await registerUser({ name: 'Thief', email: 't2@tc.io', password: 'Password1234' });

    const tx = await createTransaction({
      sellerId: alice.id,
      buyerEmail: bob.email,
      deviceType: 'Smartphone',
      brand: 'Google',
      model: 'Pixel 9 Pro',
      serialNumber: 'PIX-STOLEN-777',
      imei: '359999001122334',
      agreedPrice: 750,
      conditionDescription: 'Excellent condition',
      accessories: [],
    });
    const { certificate } = await confirmTransaction({ transactionId: tx.id, actorUserId: bob.id });

    // Previous seller cannot flag stolen once ownership transferred
    await expect(
      flagDeviceStolen({
        transactionId: tx.id,
        actorUserId: alice.id,
        reason: 'Unauthorized flag attempt by former owner',
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Current owner (Bob) flags device as stolen
    await flagDeviceStolen({
      transactionId: tx.id,
      actorUserId: bob.id,
      reason: 'Stolen from backpack on subway. Police report #NYC-2026-441.',
    });

    // Public verification shows REVOKED + STOLEN alert
    const verified = await verifyCertificateByQuery(certificate.certificateNumber);
    expect(verified.certificate?.status).toBe('REVOKED');
    expect(verified.provenance?.isStolenOrBlocked).toBe(true);

    // Attempt to resell the stolen device (by Serial OR IMEI) is BLOCKED!
    await expect(
      createTransaction({
        sellerId: thief.id,
        buyerEmail: alice.email,
        deviceType: 'Smartphone',
        brand: 'Google',
        model: 'Pixel 9 Pro',
        serialNumber: 'pix-stolen-777',
        agreedPrice: 300,
        conditionDescription: 'Quick sale',
        accessories: [],
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'DEVICE_FLAGGED_STOLEN' });

    // Bob recovers device and clears stolen flag
    await clearDeviceStolenFlag({
      transactionId: tx.id,
      actorUserId: bob.id,
      reason: 'Recovered by transit police and returned to owner.',
    });

    const provenanceAfter = await getDeviceProvenance('PIX-STOLEN-777');
    expect(provenanceAfter.isStolenOrBlocked).toBe(false);

    // Pending cancellation test
    const pendingTx = await createTransaction({
      sellerId: bob.id,
      buyerEmail: alice.email,
      deviceType: 'Smartphone',
      brand: 'Google',
      model: 'Pixel 9 Pro',
      serialNumber: 'PIX-STOLEN-777',
      agreedPrice: 650,
      conditionDescription: 'Recovered and clean',
      accessories: [],
    });
    const cancelled = await cancelTransaction({
      transactionId: pendingTx.id,
      actorUserId: bob.id,
      cancelReason: 'Decided to keep device',
    });
    expect(cancelled.status).toBe('CANCELLED');
  });

  it('prevents former owners from hijacking resale provenance or retroactively flagging stolen', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'sqa-a@tc.io', password: 'Password1234' });
    const bob = await registerUser({ name: 'Bob', email: 'sqa-b@tc.io', password: 'Password1234' });
    const charlie = await registerUser({ name: 'Charlie', email: 'sqa-c@tc.io', password: 'Password1234' });

    const t1 = await createTransaction({
      sellerId: alice.id,
      buyerEmail: bob.email,
      deviceType: 'Smartphone',
      brand: 'Apple',
      model: 'iPhone 16 Pro',
      serialNumber: 'SN-OWNER-GUARD',
      agreedPrice: 1000,
      conditionDescription: 'Brand new sealed',
      accessories: [],
    });
    await confirmTransaction({ transactionId: t1.id, actorUserId: bob.id });

    // Alice (former owner) tries to sell the same device again to Charlie -> BLOCKED!
    await expect(
      createTransaction({
        sellerId: alice.id,
        buyerEmail: charlie.email,
        deviceType: 'Smartphone',
        brand: 'Apple',
        model: 'iPhone 16 Pro',
        serialNumber: 'SN-OWNER-GUARD',
        agreedPrice: 900,
        conditionDescription: 'Duplicate sale attempt',
        accessories: [],
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'NOT_CURRENT_OWNER' });

    // Bob (current owner) legitimately resells to Charlie
    const t2 = await createTransaction({
      sellerId: bob.id,
      buyerEmail: charlie.email,
      deviceType: 'Smartphone',
      brand: 'Apple',
      model: 'iPhone 16 Pro',
      serialNumber: 'SN-OWNER-GUARD',
      agreedPrice: 920,
      conditionDescription: 'Mint resale',
      accessories: [],
    });
    await confirmTransaction({ transactionId: t2.id, actorUserId: charlie.id });

    // Now Bob is a FORMER owner — Bob must NOT be able to flag t1 stolen after selling to Charlie!
    await expect(
      flagDeviceStolen({
        transactionId: t1.id,
        actorUserId: bob.id,
        reason: 'Malicious stolen flag after already reselling to Charlie.',
      })
    ).rejects.toMatchObject({ statusCode: 403, code: 'NOT_CURRENT_OWNER' });
  });
});
