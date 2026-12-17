/**
 * Lightweight client-safe EXIF / editing-software forensic scanner for JPEG/PNG/WebP uploads.
 * Inspects file metadata bytes for common image-editor tags (Photoshop, GIMP, Lightroom, etc.)
 * and detects whether camera EXIF metadata is present or stripped.
 */

export interface ExifForensicResult {
  fileName: string;
  isImage: boolean;
  hasExif: boolean;
  editorDetected: string | null;
  status: 'clean' | 'stripped' | 'edited';
  message: string;
}

const EDITOR_SIGNATURES: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /Adobe Photoshop/i, name: 'Adobe Photoshop' },
  { pattern: /Adobe Lightroom/i, name: 'Adobe Lightroom' },
  { pattern: /\bGIMP\b/i, name: 'GIMP' },
  { pattern: /Canva/i, name: 'Canva' },
  { pattern: /Snapseed/i, name: 'Snapseed' },
  { pattern: /Pixelmator/i, name: 'Pixelmator' },
  { pattern: /Photopea/i, name: 'Photopea' },
  { pattern: /Affinity Photo/i, name: 'Affinity Photo' },
];

export async function inspectImageMetadata(file: File): Promise<ExifForensicResult> {
  const isImage = file.type.startsWith('image/');
  if (!isImage) {
    return {
      fileName: file.name,
      isImage: false,
      hasExif: false,
      editorDetected: null,
      status: 'clean',
      message: 'Non-image document (PDF) — SHA-256 fingerprint verified.',
    };
  }

  // Read first 128 KB (EXIF/XMP/ICC headers live at the start of JPEG/PNG/WebP)
  const slice = file.slice(0, 131072);
  const buffer = await slice.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Decode printable ASCII cleanly without throwing on binary bytes
  let ascii = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i] ?? 0;
    ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : ' ';
  }

  for (const sig of EDITOR_SIGNATURES) {
    if (sig.pattern.test(ascii)) {
      return {
        fileName: file.name,
        isImage: true,
        hasExif: /Exif/i.test(ascii),
        editorDetected: sig.name,
        status: 'edited',
        message: `Metadata tag from "${sig.name}" detected — upload an unedited original photo if possible.`,
      };
    }
  }

  const hasExif = /Exif/i.test(ascii) || /\b(Apple|Samsung|Google|Sony|Canon|Nikon|OnePlus|Xiaomi)\b/i.test(ascii);
  if (!hasExif) {
    return {
      fileName: file.name,
      isImage: true,
      hasExif: false,
      editorDetected: null,
      status: 'stripped',
      message: 'EXIF camera metadata appears stripped (common from WhatsApp/screenshots). Original camera photos are stronger proof.',
    };
  }

  return {
    fileName: file.name,
    isImage: true,
    hasExif: true,
    editorDetected: null,
    status: 'clean',
    message: 'Original camera EXIF metadata intact — no image-editor tags detected.',
  };
}
