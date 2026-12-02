export function canonicalArticleCategory(category: string): string;
export function getArticlesForSection<T extends { category: string }>(articles: T[], section: string): T[];
export function getArticleCategoryPath(
  category: string,
  sectionPaths: Record<string, string>,
  slugify: (value: string) => string
): string;
