import path from 'node:path';

export function getAppSecret(): Buffer {
  const secret = process.env.APP_SECRET || process.env.APP_KEY;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('APP_SECRET must be set to at least 32 characters in production.');
    }
    return Buffer.from('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef', 'hex');
  }
  if (/^[0-9a-fA-F]{64}$/.test(secret)) {
    return Buffer.from(secret, 'hex');
  }
  // Derive a 32-byte key deterministically if a non-hex passphrase was supplied
  const { createHash } = require('node:crypto') as typeof import('node:crypto');
  return createHash('sha256').update(secret).digest();
}

export function getAppUrl(): string {
  return (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

export function getEvidenceStorageDir(): string {
  const configured = process.env.EVIDENCE_STORAGE_DIR || './storage/evidence';
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}
