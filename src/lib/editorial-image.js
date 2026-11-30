export function applyUploadedImage(current, expectedArticleId, imageUrl) {
  if (current.id !== expectedArticleId) return current;
  return { ...current, image: imageUrl, imageAlt: '' };
}


/** Build a collision-resistant, sanitized object path for an uploaded image. */
export function createImageObjectPath(fileName, uniqueId) {
  const safeName = String(fileName ?? '').replace(/[^a-zA-Z0-9._-]/g, '-') || 'image';
  return `${uniqueId}-${safeName}`;
}
