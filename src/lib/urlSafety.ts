const FALLBACK_IMAGE = '/assets/images/hero-arch.webp';

export function safeImageUrl(
  url: string | undefined | null,
  fallback = FALLBACK_IMAGE
): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return /[\r\n<>'"`]/.test(trimmed) ? fallback : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // Reject malformed URLs
  }
  return fallback;
}
