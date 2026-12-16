import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/crypto';
import {
  DEMO_DEFAULT_PASSWORD,
  DEMO_PERSONAS,
  getDemoPersona,
  type DemoPersonaKey,
} from '@/lib/demo';
import { confirmTransaction, createTransaction } from './transaction.service';
import type { User } from '@prisma/client';

let seedPromise: Promise<void> | null = null;

async function seedDemoDataInternal(): Promise<void> {
  const passwordHash = hashPassword(DEMO_DEFAULT_PASSWORD);

  const usersByKey = {} as Record<DemoPersonaKey, User>;
  for (const persona of DEMO_PERSONAS) {
    usersByKey[persona.key] = await prisma.user.upsert({
      where: { email: persona.email },
      update: {},
      create: {
        name: persona.name,
        email: persona.email,
        passwordHash,
      },
    });
  }

  const demoIds = Object.values(usersByKey).map((u) => u.id);
  const existingDemoTxCount = await prisma.transaction.count({
    where: {
      OR: [{ sellerId: { in: demoIds } }, { buyerId: { in: demoIds } }],
    },
  });

  if (existingDemoTxCount > 0) {
    return;
  }

  const { alice, bob, charlie } = usersByKey;

  // Transfer 1 (Genesis): Alice -> Bob (Confirmed)
  const t1 = await createTransaction({
    sellerId: alice.id,
    buyerEmail: bob.email,
    deviceType: 'Smartphone',
    brand: 'Apple',
    model: 'iPhone 15 Pro (256GB, Natural Titanium)',
    serialNumber: 'C39ZT09MP0',
    imei: '354892110293847',
    agreedPrice: 950,
    conditionDescription: 'Mint condition, 98% battery health, zero scratches.',
    sellerNotes: 'Factory reset and iCloud signed out.',
    accessories: [
      { name: 'Original Retail Box', condition: 'Like New' },
      { name: 'Apple 20W USB-C Power Adapter', condition: 'Good' },
    ],
  });
  await confirmTransaction({
    transactionId: t1.id,
    actorUserId: bob.id,
    buyerNotes: 'Inspected in person. Serial & IMEI verified.',
  });

  // Transfer 2 (Resale #1 - links to Genesis): Bob -> Charlie (Confirmed)
  const t2 = await createTransaction({
    sellerId: bob.id,
    buyerEmail: charlie.email,
    deviceType: 'Smartphone',
    brand: 'Apple',
    model: 'iPhone 15 Pro (256GB, Natural Titanium)',
    serialNumber: 'C39ZT09MP0',
    imei: '354892110293847',
    agreedPrice: 860,
    conditionDescription: 'Excellent condition, 95% battery health.',
    sellerNotes: 'Reselling with original TrustChain provenance intact.',
    accessories: [{ name: 'Apple 20W USB-C Power Adapter', condition: 'Good' }],
  });
  await confirmTransaction({
    transactionId: t2.id,
    actorUserId: charlie.id,
    buyerNotes: 'Verified full ownership chain from Alice -> Bob -> Charlie.',
  });

  // Transfer 3 (Pending): Alice -> Bob
  await createTransaction({
    sellerId: alice.id,
    buyerEmail: bob.email,
    deviceType: 'Laptop',
    brand: 'Apple',
    model: 'MacBook Pro 14" M3 Pro',
    serialNumber: 'W891234567X',
    agreedPrice: 1650,
    conditionDescription: 'Battery cycle count 34. Pristine display.',
    accessories: [{ name: '70W USB-C Adapter', condition: 'Like New' }],
  });
}

/**
 * Idempotently ensures the 3 demo personas and sample provenance chain exist.
 * Coalesces concurrent requests so simultaneous demo clicks never race.
 */
export async function ensureDemoData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedDemoDataInternal().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
}

export async function getDemoUser(personaKey?: string | null): Promise<{
  user: User;
  persona: ReturnType<typeof getDemoPersona>;
}> {
  await ensureDemoData();
  const persona = getDemoPersona(personaKey);
  const user = await prisma.user.findUniqueOrThrow({
    where: { email: persona.email },
  });
  return { user, persona };
}

export async function getLatestDemoCertificateToken(): Promise<{
  certificateNumber: string;
  verificationToken: string;
} | null> {
  const demoEmails = DEMO_PERSONAS.map((p) => p.email);
  const cert = await prisma.certificate.findFirst({
    where: {
      status: 'ACTIVE',
      transaction: {
        OR: [
          { seller: { email: { in: demoEmails } } },
          { buyer: { email: { in: demoEmails } } },
        ],
      },
    },
    orderBy: { issuedAt: 'desc' },
    select: { certificateNumber: true, verificationToken: true },
  });
  return cert;
}
