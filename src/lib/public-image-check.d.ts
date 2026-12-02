/** Verify a public image URL with a one-byte range request and bounded response time. */
export function verifyPublicImage(url: string, mimeType: string, fetchImpl?: typeof fetch, timeoutMs?: number): Promise<boolean>;
