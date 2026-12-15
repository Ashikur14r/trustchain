import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/crypto';
import {
  confirmTransaction,
  createTransaction,
} from '../src/services/transaction.service';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = hashPassword('TrustChain2026!');

  const alice = await prisma.user.upsert({
    where: { email: 'alice@trustchain.dev' },
    update: {},
    create: { name: 'Alice Morgan', email: 'alice@trustchain.dev', passwordHash },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@trustchain.dev' },
    update: {},
    create: { name: 'Bob Lee', email: 'bob@trustchain.dev', passwordHash },
  });

  const charlie = await prisma.user.upsert({
    where: { email: 'charlie@trustchain.dev' },
    update: {},
    create: { name: 'Charlie Rivera', email: 'charlie@trustchain.dev', passwordHash },
  });

  const existing = await prisma.transaction.count();
  if (existing === 0) {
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

    // Transfer 2 (Resale #1 - links to Genesis!): Bob -> Charlie (Confirmed)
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

  console.log('Seeded TrustChain development accounts:');
  console.log('  alice@trustchain.dev / TrustChain2026!');
  console.log('  bob@trustchain.dev / TrustChain2026!');
  console.log('  charlie@trustchain.dev / TrustChain2026!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
