export function getEditorialDashboardStats(articles, cmsArticleIds) {
  const cmsIds = new Set(cmsArticleIds);
  const cmsArticles = articles.filter(article => cmsIds.has(article.id));

  return {
    total: cmsArticles.length,
    published: cmsArticles.filter(article => article.published === true).length,
    drafts: cmsArticles.filter(article => article.published !== true).length,
    localOnly: articles.filter(article => !cmsIds.has(article.id)).length
  };
}
