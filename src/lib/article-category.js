const CATEGORY_ALIASES = new Map([
  ['Comunicación, medios y redes', 'Libertad de expresión']
]);

/** Resolve legacy editorial labels to the current public section name. */
export function canonicalArticleCategory(category) {
  return CATEGORY_ALIASES.get(category) ?? category;
}

/** Return articles whose current or legacy category belongs to a section. */
export function getArticlesForSection(articles, section) {
  const canonicalSection = canonicalArticleCategory(section);
  return articles.filter(article => canonicalArticleCategory(article.category) === canonicalSection);
}

/** Build the public category path using the canonical section, never the legacy label. */
export function getArticleCategoryPath(category, sectionPaths, slugify) {
  const canonicalCategory = canonicalArticleCategory(category);
  return sectionPaths[canonicalCategory] ?? slugify(canonicalCategory);
}
