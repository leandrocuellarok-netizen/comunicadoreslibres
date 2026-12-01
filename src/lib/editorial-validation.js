export function validateEditorialArticle(article) {
  const title = typeof article?.title === 'string' ? article.title.trim() : '';
  const body = typeof article?.body === 'string' ? article.body.trim() : '';
  if (!title) return 'Escribí un título antes de guardar la publicación.';
  if (!body) return 'Agregá el cuerpo de la publicación antes de guardar.';
  return null;
}
