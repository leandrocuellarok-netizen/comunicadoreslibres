const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
]);

/** Verify a public image with a one-byte ranged GET and a bounded response time. */
export async function verifyPublicImage(url, mimeType, fetchImpl = globalThis.fetch, timeoutMs = 10_000) {
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return false;
  }

  const normalizedMimeType = typeof mimeType === 'string' ? mimeType.toLowerCase() : '';
  if (parsedUrl.protocol !== 'https:' || !SUPPORTED_IMAGE_MIME_TYPES.has(normalizedMimeType)) return false;
  if (typeof fetchImpl !== 'function') return false;

  const timeoutDuration = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 10_000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutDuration);
  let response;
  let reader;
  try {
    response = await fetchImpl(parsedUrl.href, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal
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
    clearTimeout(timeoutId);
    // Always release the stream, including on 200 responses that ignored Range,
    // MIME mismatches, and timeout aborts, so the browser cannot hang on a request.
    try {
      if (reader) await reader.cancel();
      else if (typeof response?.body?.cancel === 'function') await response.body.cancel();
    } catch {
      // A completed or already-aborted stream needs no further action.
    }
  }
}
