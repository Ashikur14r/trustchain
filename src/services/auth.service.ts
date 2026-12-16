import { prisma } from '@/lib/prisma';
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  randomHex,
  sha256,
  verifyPassword,
} from '@/lib/crypto';
import {
  buildOtpAuthUri,
  generateRecoveryCodes,
  generateTotpSecret,
  verifyTotpCode,
} from '@/lib/totp';
import { recordAudit, type AuditContext } from '@/lib/audit';
import { DomainError } from './provenance.service';
import QRCode from 'qrcode';

export async function registerUser(params: {
  name: string;
  email: string;
  password: string;
  context?: AuditContext;
}) {
  const email = params.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new DomainError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const user = await prisma.user.create({
    data: {
      name: params.name.trim(),
      email,
      passwordHash: hashPassword(params.password),
    },
  });

  await recordAudit({
    entityType: 'USER',
    entityId: user.id,
    action: 'user.registered',
    context: { ...params.context, userId: user.id },
  });

  return user;
}

export async function authenticatePassword(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new DomainError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }
  return user;
}

export async function findOrCreateGoogleUser(params: {
  googleId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  context?: AuditContext;
}) {
  if (!params.emailVerified) {
    throw new DomainError(
      'Your Google account email must be verified before signing in.',
      403,
      'GOOGLE_EMAIL_UNVERIFIED'
    );
  }

  const email = params.email.trim().toLowerCase();
  const googleId = params.googleId.trim();

  // 1. Existing user already linked to this Google account
  const byGoogleId = await prisma.user.findFirst({ where: { googleId } });
  if (byGoogleId) {
    await recordAudit({
      entityType: 'USER',
      entityId: byGoogleId.id,
      action: 'auth.google_login',
      context: { ...params.context, userId: byGoogleId.id },
    });
    return byGoogleId;
  }

  // 2. Existing user with matching verified email -> link Google ID
  const byEmail = await prisma.user.findUnique({ where: { email } });
  if (byEmail) {
    const linked = await prisma.user.update({
      where: { id: byEmail.id },
      data: { googleId },
    });
    await recordAudit({
      entityType: 'USER',
      entityId: linked.id,
      action: 'auth.google_linked',
      context: { ...params.context, userId: linked.id },
    });
    return linked;
  }

  // 3. New user -> create with an unguessable random password hash
  const created = await prisma.user.create({
    data: {
      name: params.name.trim().slice(0, 80) || email.split('@')[0] || 'TrustChain User',
      email,
      googleId,
      passwordHash: hashPassword(randomHex(32)),
    },
  });

  await recordAudit({
    entityType: 'USER',
    entityId: created.id,
    action: 'user.registered_google',
    context: { ...params.context, userId: created.id },
  });

  return created;
}

export async function beginTwoFactorSetup(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  let secret: string;

  if (user.twoFactorSecretEnc && !user.twoFactorEnabled) {
    secret = decryptSecret(user.twoFactorSecretEnc);
  } else {
    secret = generateTotpSecret();
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorSecretEnc: encryptSecret(secret),
        twoFactorEnabled: false,
      },
    });
  }

  const otpAuthUri = buildOtpAuthUri('TrustChain', user.email, secret);
  const qrCodeSvg = await QRCode.toString(otpAuthUri, {
    type: 'svg',
    width: 180,
    margin: 1,
  });

  return { secret, otpAuthUri, qrCodeSvg };
}

export async function confirmTwoFactorSetup(params: {
  userId: string;
  code: string;
  context?: AuditContext;
}) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: params.userId } });
  if (!user.twoFactorSecretEnc) {
    throw new DomainError('Two-factor setup has not been initialized.', 400, '2FA_NOT_INITIALIZED');
  }

  const secret = decryptSecret(user.twoFactorSecretEnc);
  const matchedSlice = verifyTotpCode(secret, params.code, user.twoFactorLastSlice);
  if (matchedSlice === null) {
    throw new DomainError('Invalid or expired 6-digit authenticator code.', 422, 'INVALID_2FA_CODE');
  }

  const recoveryCodes = generateRecoveryCodes(8);
  const hashedRecovery = recoveryCodes.map((c) => sha256(c.toUpperCase()));

  await prisma.user.update({
    where: { id: user.id },
    data: {
      twoFactorEnabled: true,
      twoFactorLastSlice: matchedSlice,
      twoFactorRecoveryEnc: encryptSecret(JSON.stringify(hashedRecovery)),
    },
  });

  await recordAudit({
    entityType: 'USER',
    entityId: user.id,
    action: 'auth.two_factor_enabled',
    context: { ...params.context, userId: user.id },
  });

  return { recoveryCodes };
}

export async function verifyTwoFactorChallenge(params: {
  userId: string;
  code: string;
  context?: AuditContext;
}): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: params.userId } });
  if (!user || !user.twoFactorEnabled || !user.twoFactorSecretEnc) {
    return false;
  }

  const cleaned = params.code.trim().toUpperCase();

  // 1. Try 6-digit TOTP with replay protection
  if (/^\d{6}$/.test(cleaned)) {
    const secret = decryptSecret(user.twoFactorSecretEnc);
    const matchedSlice = verifyTotpCode(secret, cleaned, user.twoFactorLastSlice);
    if (matchedSlice !== null) {
      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorLastSlice: matchedSlice },
      });
      return true;
    }
    return false;
  }

  // 2. Try single-use recovery code (e.g. XXXXX-XXXXX)
  if (user.twoFactorRecoveryEnc) {
    const storedHashes = JSON.parse(decryptSecret(user.twoFactorRecoveryEnc)) as string[];
    const candidateHash = sha256(cleaned);
    const idx = storedHashes.indexOf(candidateHash);
    if (idx !== -1) {
      storedHashes.splice(idx, 1);
      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorRecoveryEnc: encryptSecret(JSON.stringify(storedHashes)) },
      });
      await recordAudit({
        entityType: 'USER',
        entityId: user.id,
        action: 'auth.two_factor_recovery_used',
        metadata: { remainingCodes: storedHashes.length },
        context: { ...params.context, userId: user.id },
      });
      return true;
    }
  }

  return false;
}

export async function disableTwoFactor(params: {
  userId: string;
  currentPassword: string;
  context?: AuditContext;
}) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: params.userId } });
  if (!verifyPassword(params.currentPassword, user.passwordHash)) {
    throw new DomainError('Current password is incorrect.', 403, 'INVALID_PASSWORD');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      twoFactorEnabled: false,
      twoFactorSecretEnc: null,
      twoFactorRecoveryEnc: null,
      twoFactorLastSlice: null,
    },
  });

  await recordAudit({
    entityType: 'USER',
    entityId: user.id,
    action: 'auth.two_factor_disabled',
    context: { ...params.context, userId: user.id },
  });
}
