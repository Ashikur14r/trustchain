import crypto from 'node:crypto';
import { getAppSecret } from './env';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

/**
 * Hash a password using Node.js native scrypt with a unique 16-byte random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, nStr, rStr, pStr, salt, expectedHex] = parts;
  if (!nStr || !rStr || !pStr || !salt || !expectedHex) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: Number(nStr),
    r: Number(rStr),
    p: Number(pStr),
  });
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Encrypt sensitive data (e.g. 2FA secrets) at rest with AES-256-GCM.
 */
export function encryptSecret(plaintext: string): string {
  const key = getAppSecret();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
}

/**
 * Decrypt AES-256-GCM encrypted payload.
 */
export function decryptSecret(ciphertext: string): string {
  const parts = ciphertext.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format.');
  }
  const [ivHex, tagHex, encHex] = parts;
  if (!ivHex || !tagHex || !encHex) {
    throw new Error('Malformed encrypted payload.');
  }
  const key = getAppSecret();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/**
 * Compute SHA-256 hex digest of a string or Buffer.
 */
export function sha256(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Compute HMAC-SHA256 hex digest using APP_SECRET (for tamper-proof certificate seals).
 */
export function hmacSign(payload: string): string {
  return crypto.createHmac('sha256', getAppSecret()).update(payload).digest('hex');
}

/**
 * Constant-time HMAC-SHA256 verification.
 */
export function hmacVerify(payload: string, signatureHex: string): boolean {
  if (!/^[0-9a-fA-F]{64}$/.test(signatureHex)) {
    return false;
  }
  const expected = hmacSign(payload);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signatureHex, 'hex');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Generate cryptographically secure random hex token.
 */
export function randomHex(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Normalize serial numbers / IMEIs for deterministic provenance chain lookup.
 */
export function normalizeIdentifier(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Compute a deterministic tamper-evident chain hash linking a transaction to its predecessor.
 */
export function computeChainHash(input: {
  previousChainHash: string | null;
  transactionCode: string;
  sellerId: string;
  buyerId: string;
  brand: string;
  model: string;
  normalizedSerial: string | null;
  normalizedImei: string | null;
  agreedPriceCents: number;
  evidenceHashes: string[];
}): string {
  const canonical = JSON.stringify({
    prev: input.previousChainHash ?? 'GENESIS',
    code: input.transactionCode,
    seller: input.sellerId,
    buyer: input.buyerId,
    brand: input.brand.trim(),
    model: input.model.trim(),
    serial: input.normalizedSerial ?? '',
    imei: input.normalizedImei ?? '',
    price: input.agreedPriceCents,
    evidence: [...input.evidenceHashes].sort(),
  });
  return sha256(canonical);
}

/**
 * Compute canonical payload hash and HMAC-SHA256 signature for an issued certificate.
 */
export function signCertificatePayload(input: {
  certificateNumber: string;
  verificationToken: string;
  transactionCode: string;
  chainHash: string;
  sellerId: string;
  buyerId: string;
  issuedAtIso: string;
}): { payloadHash: string; signature: string } {
  const canonical = JSON.stringify({
    cert: input.certificateNumber,
    token: input.verificationToken,
    tx: input.transactionCode,
    chain: input.chainHash,
    seller: input.sellerId,
    buyer: input.buyerId,
    issuedAt: input.issuedAtIso,
  });
  const payloadHash = sha256(canonical);
  const signature = hmacSign(payloadHash);
  return { payloadHash, signature };
}

/**
 * Mask an email address for privacy on public verification pages.
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}
