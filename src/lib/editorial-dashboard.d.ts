export type EditorialDashboardStats = {
  total: number;
  published: number;
  drafts: number;
  localOnly: number;
};

export function getEditorialDashboardStats(
  articles: Array<{ id: string; published: boolean }>,
  cmsArticleIds: string[]
): EditorialDashboardStats;
