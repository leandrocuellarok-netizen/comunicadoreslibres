import { verifyPublicImage } from './public-image-check.js';

/**
 * Verify a newly uploaded public image and remove only that new object if verification fails.
 * This prevents failed verification attempts from leaving orphaned files in the article bucket.
 */
export async function verifyUploadedPublicImage(url, mimeType, path, storage, verify = verifyPublicImage) {
  let verified = false;
  try {
    verified = await verify(url, mimeType);
  } catch {
    verified = false;
  }

  if (verified) return { verified: true, cleanupSucceeded: null };

  try {
    const { error } = await storage.remove([path]);
    return { verified: false, cleanupSucceeded: !error };
  } catch {
    return { verified: false, cleanupSucceeded: false };
  }
}
