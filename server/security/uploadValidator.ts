import crypto from 'crypto';
import path from 'path';

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const BLOCKED_TEXT_SNIPPETS = ['<svg', '<?xml', '<html', '<script', '<!doctype'];

export type DetectedImageType = 'jpeg' | 'png' | 'webp';

export function detectImageMagicBytes(buf: Buffer): DetectedImageType | null {
  if (buf.length < 12) return null;

  // Inspect leading text/markup to block SVG, HTML, XML, or polyglot script payloads
  const headText = buf.subarray(0, 512).toString('utf8').trimStart().toLowerCase();
  if (BLOCKED_TEXT_SNIPPETS.some((sig) => headText.startsWith(sig) || headText.includes('<script'))) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

export function validateImageUpload(
  filename: string,
  buf: Buffer,
  declaredMime?: string
): { ok: true; detectedType: DetectedImageType } | { ok: false; error: string } {
  if (buf.length === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }
  if (buf.length > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: 'Image exceeds the 10 MB maximum upload size.' };
  }

  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: 'Only JPG, PNG, and WebP images are permitted. SVG and scripts are blocked.',
    };
  }

  if (
    declaredMime &&
    !['image/jpeg', 'image/png', 'image/webp'].includes(declaredMime.toLowerCase())
  ) {
    return { ok: false, error: 'Unsupported image MIME type.' };
  }

  const detected = detectImageMagicBytes(buf);
  if (!detected) {
    return {
      ok: false,
      error: 'Invalid or unsafe image signature. File magic bytes did not match JPG, PNG, or WebP.',
    };
  }

  return { ok: true, detectedType: detected };
}

export function generateSafeUploadFilename(prefix = 'design'): string {
  const safePrefix = prefix.replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 24) || 'design';
  return `${safePrefix}-${crypto.randomUUID()}.webp`;
}

export function resolveConfinedUploadPath(baseDir: string, filename: string): string {
  const resolvedBase = path.resolve(baseDir);
  const safeName = path.basename(filename);
  const targetPath = path.resolve(resolvedBase, safeName);
  if (!targetPath.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid upload destination path.');
  }
  return targetPath;
}
