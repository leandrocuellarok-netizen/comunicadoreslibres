const CATEGORY_ALIASES = new Map([
  ['Comunicación, medios y redes', 'Libertad de expresión']
]);

/** Resolve legacy CMS labels to the current public navigation category. */
export function canonicalArticleCategory(category) {
  return CATEGORY_ALIASES.get(category) ?? category;
}
