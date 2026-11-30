const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
]);

/** Verify that an uploaded public image can be retrieved with its declared MIME type. */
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
      method: 'HEAD',
      cache: 'no-store',
      redirect: 'error'
    });
    if (!response.ok) return false;

    const actualMimeType = response.headers?.get('content-type')
      ?.split(';', 1)[0]
      .trim()
      .toLowerCase();
    return actualMimeType === normalizedMimeType;
  } catch {
    return false;
  }
}
