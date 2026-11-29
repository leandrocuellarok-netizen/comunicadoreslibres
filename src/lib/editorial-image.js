export function applyUploadedImage(current, expectedArticleId, imageUrl) {
  if (current.id !== expectedArticleId) return current;
  return { ...current, image: imageUrl, imageAlt: '' };
}
