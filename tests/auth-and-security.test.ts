import { describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '@/lib/prisma';
import {
  authenticatePassword,
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  registerUser,
  verifyTwoFactorChallenge,
} from '@/services/auth.service';
import { generateTotpCode, getTotpSlice } from '@/lib/totp';
import { checkRateLimit } from '@/lib/rate-limit';
import { readVerifiedEvidenceBuffer, saveEvidenceBuffer } from '@/lib/storage';

describe('Authentication, 2FA, Rate Limiting, and Storage Security', () => {
  it('registers users, hashes passwords, and rejects duplicate emails', async () => {
    const user = await registerUser({
      name: 'Alice Security',
      email: 'alice@example.com',
      password: 'Password1234',
    });

    const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(dbUser.passwordHash).toMatch(/^scrypt\$/);
    expect(dbUser.passwordHash).not.toContain('Password1234');

    await expect(
      registerUser({
        name: 'Duplicate',
        email: 'ALICE@example.com',
        password: 'Password1234',
      })
    ).rejects.toMatchObject({ statusCode: 409 });

    const authed = await authenticatePassword('alice@example.com', 'Password1234');
    expect(authed.id).toBe(user.id);

    await expect(
      authenticatePassword('alice@example.com', 'WrongPassword1')
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('encrypts 2FA secret at rest, blocks TOTP replay, supports single-use recovery codes, and disables with password', async () => {
    const user = await registerUser({
      name: 'Bob 2FA',
      email: 'bob2fa@example.com',
      password: 'Password1234',
    });

    const setup = await beginTwoFactorSetup(user.id);
    const dbBefore = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(dbBefore.twoFactorSecretEnc).toBeTruthy();
    expect(dbBefore.twoFactorSecretEnc).not.toContain(setup.secret);

    const code = generateTotpCode(setup.secret, getTotpSlice());
    const { recoveryCodes } = await confirmTwoFactorSetup({ userId: user.id, code });
    expect(recoveryCodes).toHaveLength(8);

    // Replaying the same TOTP code immediately fails
    const replayOk = await verifyTwoFactorChallenge({ userId: user.id, code });
    expect(replayOk).toBe(false);

    // Using a recovery code succeeds once, then fails on reuse
    const recovery = recoveryCodes[0]!;
    expect(await verifyTwoFactorChallenge({ userId: user.id, code: recovery })).toBe(true);
    expect(await verifyTwoFactorChallenge({ userId: user.id, code: recovery })).toBe(false);

    // Wrong password cannot disable 2FA
    await expect(
      disableTwoFactor({ userId: user.id, currentPassword: 'WrongPassword1' })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Correct password disables 2FA
    await disableTwoFactor({ userId: user.id, currentPassword: 'Password1234' });
    const dbAfter = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(dbAfter.twoFactorEnabled).toBe(false);
    expect(dbAfter.twoFactorSecretEnc).toBeNull();
  });

  it('enforces per-key rate limits', () => {
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit('test:ip', 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit('test:ip', 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('detects tampered evidence files on read and blocks path traversal', async () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02, 0x03,
    ]);
    const saved = await saveEvidenceBuffer('TC-2026-ABCD', 'photo.png', validPng);

    const intact = await readVerifiedEvidenceBuffer(saved.filePath, saved.fileHash);
    expect(intact.integrityValid).toBe(true);

    // Tamper with the file on disk
    const fullPath = path.resolve(process.env.EVIDENCE_STORAGE_DIR!, saved.filePath);
    await fs.writeFile(fullPath, Buffer.concat([validPng, Buffer.from('TAMPERED')]));

    const tampered = await readVerifiedEvidenceBuffer(saved.filePath, saved.fileHash);
    expect(tampered.integrityValid).toBe(false);

    // Path traversal attempt is rejected
    await expect(
      readVerifiedEvidenceBuffer('../../package.json', saved.fileHash)
    ).rejects.toThrow(/traversal/i);
  });
});
