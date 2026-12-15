import { beforeEach } from 'vitest';
import path from 'node:path';
import fs from 'node:fs/promises';
import { prisma } from '@/lib/prisma';
import { resetRateLimits } from '@/lib/rate-limit';

process.env.APP_SECRET =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.APP_URL = 'https://trustchain.test';
process.env.EVIDENCE_STORAGE_DIR = path.resolve(process.cwd(), 'storage/test-evidence');

beforeEach(async () => {
  resetRateLimits();
  await prisma.auditLog.deleteMany();
  await prisma.dispute.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.evidence.deleteMany();
  await prisma.accessory.deleteMany();
  await prisma.device.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await fs.rm(process.env.EVIDENCE_STORAGE_DIR!, { recursive: true, force: true });
});
