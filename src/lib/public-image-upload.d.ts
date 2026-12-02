/** Verify a newly uploaded public image and remove only its object if verification fails. */
export function verifyUploadedPublicImage(
  url: string,
  mimeType: string,
  path: string,
  storage: { remove(paths: string[]): Promise<{ error: unknown | null }> },
  verify?: (url: string, mimeType: string) => Promise<boolean>,
  cleanupTimeoutMs?: number
): Promise<{ verified: boolean; cleanupSucceeded: boolean | null }>;
