export type NormalizedArticleSource = {
  url: string;
  title: string;
};

/** Normalize legacy URL strings and structured source records for safe rendering. */
export function normalizeArticleSources(sources: unknown): NormalizedArticleSource[];
