const decodeSegment = value => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const pathSegments = value => String(value ?? '')
  .split('/')
  .filter(Boolean)
  .map(decodeSegment);

/** Resolve both hash-based editorial navigation and clean public article URLs. */
export function resolveEditorialRoute(pathname, hash, sectionPaths) {
  const hasHashRoute = typeof hash === 'string' && hash.startsWith('#/');
  const parts = hasHashRoute ? pathSegments(hash.slice(1)) : pathSegments(pathname);
  const admin = hasHashRoute && parts[0] === 'admin';
  const categoryPath = admin ? '' : parts[0] || '';
  const section = Object.entries(sectionPaths)
    .find(([, path]) => path === categoryPath)?.[0]
    || (categoryPath === 'turismo-estilo-gourmet' ? 'Lifestyle Bs. As.' : 'Inicio');

  return {
    admin,
    section,
    articleSlug: admin ? '' : parts[1] || ''
  };
}
