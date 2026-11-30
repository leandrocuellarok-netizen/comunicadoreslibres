import { verifyPublicImage } from './public-image-check.js';

const CLEANUP_TIMEOUT_MS = 10_000;

/**
 * Verify a newly uploaded public image and remove only that new object if verification fails.
 * Bound cleanup so a stalled Storage request cannot leave the editorial UI busy indefinitely.
 */
export async function verifyUploadedPublicImage(
  url,
  mimeType,
  path,
  storage,
  verify = verifyPublicImage,
  cleanupTimeoutMs = CLEANUP_TIMEOUT_MS
) {
  let verified = false;
  try {
    verified = await verify(url, mimeType);
  } catch {
    verified = false;
  }

  if (verified) return { verified: true, cleanupSucceeded: null };

  const timeoutDuration = Number.isFinite(cleanupTimeoutMs) && cleanupTimeoutMs > 0
    ? cleanupTimeoutMs
    : CLEANUP_TIMEOUT_MS;
  const timedOut = Symbol('cleanup-timeout');
  let timeoutId;

  try {
    const removal = Promise.resolve().then(() => storage.remove([path]));
    const timeout = new Promise(resolve => {
      timeoutId = setTimeout(() => resolve(timedOut), timeoutDuration);
    });
    const result = await Promise.race([removal, timeout]);

    if (result === timedOut) return { verified: false, cleanupSucceeded: false };
    return { verified: false, cleanupSucceeded: Boolean(result && !result.error) };
  } catch {
    return { verified: false, cleanupSucceeded: false };
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}
