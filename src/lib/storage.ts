import fs from 'node:fs/promises';
import path from 'node:path';
import { getEvidenceStorageDir } from './env';
import { randomHex, sha256 } from './crypto';
import { ALLOWED_EVIDENCE_MIMES, MAX_EVIDENCE_BYTES } from './schemas';

export interface StoredFileResult {
  filePath: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  fileHash: string;
}

/**
 * Inspect magic bytes to verify true file format (prevents Content-Type spoofing).
 */
export function detectVerifiedMimeType(buffer: Buffer): string | null {
  if (buffer.length < 4) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }

  return null;
}

export function sanitizeOriginalFileName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 120) || 'evidence';
}

export async function saveEvidenceBuffer(
  transactionCode: string,
  originalName: string,
  buffer: Buffer
): Promise<StoredFileResult> {
  if (buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > MAX_EVIDENCE_BYTES) {
    throw new Error('File exceeds the 10 MB maximum size limit.');
  }

  const verifiedMime = detectVerifiedMimeType(buffer);
  if (!verifiedMime || !ALLOWED_EVIDENCE_MIMES[verifiedMime]) {
    throw new Error('Unsupported or spoofed file format. Only JPEG, PNG, WebP, and PDF are allowed.');
  }

  const ext = ALLOWED_EVIDENCE_MIMES[verifiedMime]!;
  const safeCode = transactionCode.replace(/[^A-Z0-9-]/gi, '');
  const relativeDir = path.join(safeCode);
  const diskFilename = `${randomHex(16)}${ext}`;
  const relativePath = path.posix.join(relativeDir, diskFilename);

  const rootDir = getEvidenceStorageDir();
  const fullDir = path.resolve(rootDir, relativeDir);
  if (!fullDir.startsWith(path.resolve(rootDir))) {
    throw new Error('Invalid storage path.');
  }

  await fs.mkdir(fullDir, { recursive: true });
  await fs.writeFile(path.join(fullDir, diskFilename), buffer);

  return {
    filePath: relativePath,
    fileName: sanitizeOriginalFileName(originalName),
    mimeType: verifiedMime,
    fileSize: buffer.length,
    fileHash: sha256(buffer),
  };
}

export async function readVerifiedEvidenceBuffer(
  relativePath: string,
  expectedHash: string
): Promise<{ buffer: Buffer; integrityValid: boolean }> {
  const rootDir = path.resolve(getEvidenceStorageDir());
  const fullPath = path.resolve(rootDir, relativePath);
  if (!fullPath.startsWith(rootDir)) {
    throw new Error('Path traversal attempt blocked.');
  }

  const buffer = await fs.readFile(fullPath);
  const actualHash = sha256(buffer);
  return {
    buffer,
    integrityValid: actualHash === expectedHash,
  };
}
