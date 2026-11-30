/** Verify that a public image URL is reachable and serves the expected supported image MIME type. */
export function verifyPublicImage(url: string, mimeType: string, fetchImpl?: typeof fetch): Promise<boolean>;
