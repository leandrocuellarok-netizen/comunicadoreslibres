const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
]);

/** Verify a public image with a one-byte ranged GET. Supabase public objects do not expose HEAD routes. */
export async function verifyPublicImage(url, mimeType, fetchImpl = globalThis.fetch) {
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return false;
  }

  const normalizedMimeType = typeof mimeType === 'string' ? mimeType.toLowerCase() : '';
  if (parsedUrl.protocol !== 'https:' || !SUPPORTED_IMAGE_MIME_TYPES.has(normalizedMimeType)) return false;
  if (typeof fetchImpl !== 'function') return false;

  try {
    const response = await fetchImpl(parsedUrl.href, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      cache: 'no-store',
      redirect: 'error'
    });
    // Supabase's public-object route disables automatic HEAD handling. Require
    // 206 so a server that ignores Range cannot download the full image.
    if (response.status !== 206 || !response.ok) return false;

    const actualMimeType = response.headers?.get('content-type')
      ?.split(';', 1)[0]
      .trim()
      .toLowerCase();
    return actualMimeType === normalizedMimeType;
  } catch {
    return false;
  }
}
