const normalizeCategoryKey = value => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .replace(/\s+/g, ' ')
  .toLocaleLowerCase('es');

const CANONICAL_CATEGORIES = new Map([
  ['inicio', 'Inicio'],
  ['agenda politica', 'Agenda política'],
  ['estilo de vida / caba', 'Estilo de vida / CABA'],
  ['estilo de vida caba', 'Estilo de vida / CABA'],
  ['turismo, estilo de vida y gastronomia', 'Estilo de vida / CABA'],
  ['ciencia, tecnologia e ia', 'Ciencia, tecnología e IA'],
  ['empresas y negocios', 'Empresas y negocios'],
  ['economia y finanzas', 'Economía y finanzas'],
  ['libertad de expresion', 'Libertad de expresión']
]);

const CATEGORY_ALIASES = new Map([
  ['comunicacion, medios y redes', 'Libertad de expresión']
]);

/** Resolve category spelling, accents, whitespace and legacy labels consistently. */
export function canonicalArticleCategory(category) {
  const key = normalizeCategoryKey(category);
  return CATEGORY_ALIASES.get(key) ?? CANONICAL_CATEGORIES.get(key) ?? String(category ?? '').trim();
}

/** Return articles whose current or legacy category belongs to a section. */
export function getArticlesForSection(articles, section) {
  const canonicalSection = normalizeCategoryKey(canonicalArticleCategory(section));
  return articles.filter(article => normalizeCategoryKey(canonicalArticleCategory(article.category)) === canonicalSection);
}

/** Build the public category path using the canonical section, never the legacy label. */
export function getArticleCategoryPath(category, sectionPaths, slugify) {
  const canonicalCategory = canonicalArticleCategory(category);
  return sectionPaths[canonicalCategory] ?? slugify(canonicalCategory);
}
