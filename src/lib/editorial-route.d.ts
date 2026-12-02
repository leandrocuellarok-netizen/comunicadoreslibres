export interface EditorialRoute {
  admin: boolean;
  section: string;
  articleSlug: string;
}

export function resolveEditorialRoute(
  pathname: string,
  hash: string,
  sectionPaths: Record<string, string>
): EditorialRoute;
