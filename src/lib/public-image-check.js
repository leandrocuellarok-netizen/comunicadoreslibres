const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
]);

/** Verify a public image with a one-byte ranged GET without retaining the response stream. */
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

  let response;
  let reader;
  try {
    response = await fetchImpl(parsedUrl.href, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      cache: 'no-store',
      redirect: 'error'
    });
    // Supabase's public-object route disables automatic HEAD handling. Require
    // 206 and consume only the requested byte; reject servers that ignore Range.
    if (response.status !== 206 || !response.ok) return false;

    const actualMimeType = response.headers?.get('content-type')
      ?.split(';', 1)[0]
      .trim()
      .toLowerCase();
    if (actualMimeType !== normalizedMimeType) return false;

    if (typeof response.body?.getReader !== 'function') return false;
    reader = response.body.getReader();
    const { done, value } = await reader.read();
    return !done && value?.byteLength === 1;
  } catch {
    return false;
  } finally {
    // Always release the stream, including on 200 responses that ignored Range
    // and on MIME mismatches, so the browser does not continue downloading it.
    try {
      if (reader) await reader.cancel();
      else if (typeof response?.body?.cancel === 'function') await response.body.cancel();
    } catch {
      // A completed or already-aborted stream needs no further action.
    }
  }
}
