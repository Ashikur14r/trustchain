import crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(length = 20): string {
  const bytes = crypto.randomBytes(length);
  let secret = '';
  for (let i = 0; i < length; i++) {
    secret += BASE32_ALPHABET[bytes[i]! % 32];
  }
  return secret;
}

function base32Decode(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      output.push((value >>> bits) & 0xff);
    }
  }
  return Buffer.from(output);
}

export function getTotpSlice(timestampMs = Date.now()): number {
  return Math.floor(timestampMs / 1000 / 30);
}

export function generateTotpCode(secret: string, timeSlice = getTotpSlice()): string {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(timeSlice / 0x100000000), 0);
  buf.writeUInt32BE(timeSlice >>> 0, 4);

  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const binary =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);

  return String(binary % 1_000_000).padStart(6, '0');
}

/**
 * Verify a 6-digit TOTP code with +/- 1 step clock-skew tolerance and replay protection.
 * Returns the matched time slice on success, or null on failure / replay.
 */
export function verifyTotpCode(
  secret: string,
  submittedCode: string,
  lastUsedSlice: number | null = null,
  timestampMs = Date.now(),
  windowSteps = 1
): number | null {
  const code = submittedCode.trim();
  if (!/^\d{6}$/.test(code)) {
    return null;
  }

  const currentSlice = getTotpSlice(timestampMs);
  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const slice = currentSlice + delta;
    if (lastUsedSlice !== null && slice <= lastUsedSlice) {
      continue; // Replay protection: reject already-used or older time slices
    }
    const expected = generateTotpCode(secret, slice);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(code))) {
      return slice;
    }
  }
  return null;
}

export function buildOtpAuthUri(issuer: string, email: string, secret: string): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${encodeURIComponent(secret)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(5).toString('hex').toUpperCase();
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}
