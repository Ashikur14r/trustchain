import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { getDemoPersona, isDemoEmail } from '@/lib/demo';
import {
  ensureDemoData,
  getDemoUser,
  getLatestDemoCertificateToken,
} from '@/services/demo.service';

describe('Demo Mode Service & Helpers', () => {
  it('identifies demo emails and resolves personas with alice fallback', () => {
    expect(isDemoEmail('alice@trustchain.dev')).toBe(true);
    expect(isDemoEmail('BOB@trustchain.dev')).toBe(true);
    expect(isDemoEmail('charlie@trustchain.dev')).toBe(true);
    expect(isDemoEmail('someone@example.com')).toBe(false);
    expect(isDemoEmail(null)).toBe(false);

    expect(getDemoPersona('bob').email).toBe('bob@trustchain.dev');
    expect(getDemoPersona('unknown').key).toBe('alice');
    expect(getDemoPersona().key).toBe('alice');
  });

  it('idempotently seeds demo personas, sample provenance chain, and valid certificates', async () => {
    await ensureDemoData();
    await ensureDemoData(); // second call must not duplicate transactions

    const { user: alice } = await getDemoUser('alice');
    const { user: bob } = await getDemoUser('bob');
    const { user: charlie } = await getDemoUser('charlie');

    expect(alice.email).toBe('alice@trustchain.dev');
    expect(bob.email).toBe('bob@trustchain.dev');
    expect(charlie.email).toBe('charlie@trustchain.dev');

    const demoIds = [alice.id, bob.id, charlie.id];
    const txCount = await prisma.transaction.count({
      where: { OR: [{ sellerId: { in: demoIds } }, { buyerId: { in: demoIds } }] },
    });
    expect(txCount).toBe(3);

    const sampleCert = await getLatestDemoCertificateToken();
    expect(sampleCert).not.toBeNull();
    expect(sampleCert?.certificateNumber).toMatch(/^TC-CERT-/);
    expect(sampleCert?.verificationToken).toBeTruthy();
  });
});
