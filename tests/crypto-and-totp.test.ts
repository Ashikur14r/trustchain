import { describe, expect, it } from 'vitest';
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  hmacSign,
  hmacVerify,
  maskEmail,
  normalizeIdentifier,
  verifyPassword,
} from '@/lib/crypto';
import { generateTotpCode, generateTotpSecret, getTotpSlice, verifyTotpCode } from '@/lib/totp';
import { detectVerifiedMimeType } from '@/lib/storage';

describe('Cryptography, TOTP, and File Magic-Byte Security', () => {
  it('hashes and verifies passwords with unique scrypt salts', () => {
    const h1 = hashPassword('StrongPass2026!');
    const h2 = hashPassword('StrongPass2026!');

    expect(h1).not.toBe(h2);
    expect(verifyPassword('StrongPass2026!', h1)).toBe(true);
    expect(verifyPassword('WrongPass2026!', h1)).toBe(false);
  });

  it('encrypts secrets with AES-256-GCM and rejects tampered ciphertext', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const enc = encryptSecret(secret);
    expect(enc).not.toContain(secret);
    expect(decryptSecret(enc)).toBe(secret);

    // Flip last hex character to simulate tampering
    const tampered = enc.slice(0, -1) + (enc.endsWith('a') ? 'b' : 'a');
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it('signs and verifies HMAC-SHA256 payloads and rejects forged signatures', () => {
    const sig = hmacSign('canonical-payload-hash');
    expect(hmacVerify('canonical-payload-hash', sig)).toBe(true);
    expect(hmacVerify('tampered-payload-hash', sig)).toBe(false);
  });

  it('enforces TOTP replay protection by rejecting already-used time slices', () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const slice = getTotpSlice(now);
    const code = generateTotpCode(secret, slice);

    // First use succeeds
    const matched = verifyTotpCode(secret, code, null, now);
    expect(matched).toBe(slice);

    // Replay of the exact same code within the same 30s window is rejected
    const replayed = verifyTotpCode(secret, code, matched, now);
    expect(replayed).toBeNull();
  });

  it('detects true file types via magic bytes and blocks spoofed executable payloads', () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const pdfHeader = Buffer.from('%PDF-1.7\n%test');
    const spoofedHtml = Buffer.from('<html><script>alert(1)</script></html>');

    expect(detectVerifiedMimeType(pngHeader)).toBe('image/png');
    expect(detectVerifiedMimeType(pdfHeader)).toBe('application/pdf');
    expect(detectVerifiedMimeType(spoofedHtml)).toBeNull();
  });

  it('normalizes serial/IMEI identifiers and masks public emails', () => {
    expect(normalizeIdentifier(' c39z-t09 mp0 ')).toBe('C39ZT09MP0');
    expect(maskEmail('alice.morgan@example.com')).toBe('al**********@example.com');
  });
});
