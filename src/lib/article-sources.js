/**
 * Normalize legacy URL strings and structured { url, title } source records.
 * Invalid URLs and non-web protocols are discarded before rendering.
 * @param {unknown} sources
 * @returns {{url: string, title: string}[]}
 */
export function normalizeArticleSources(sources) {
  if (!Array.isArray(sources)) return [];

  return sources.flatMap(source => {
    const candidate = typeof source === 'string' ? { url: source } : source;
    if (!candidate || typeof candidate !== 'object' || typeof candidate.url !== 'string') return [];

    let parsedUrl;
    try {
      parsedUrl = new URL(candidate.url.trim());
    } catch {
      return [];
    }

    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') return [];

    const url = parsedUrl.toString();
    const title = typeof candidate.title === 'string' && candidate.title.trim()
      ? candidate.title.trim()
      : url;

    return [{ url, title }];
  });
}
