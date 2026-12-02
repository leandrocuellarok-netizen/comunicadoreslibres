export function applyUploadedImage(current, expectedArticleId, imageUrl, imageAltAtUploadStart = current.imageAlt ?? '') {
  if (current.id !== expectedArticleId) return current;

  const currentImageAlt = current.imageAlt ?? '';
  const imageAlt = currentImageAlt === imageAltAtUploadStart ? '' : currentImageAlt;
  const shouldUpdateOgImage = !current.og_image || current.og_image === current.image;
  return {
    ...current,
    image: imageUrl,
    imageAlt,
    ...(shouldUpdateOgImage ? { og_image: imageUrl } : {})
  };
}


/** Build a collision-resistant, sanitized object path for an uploaded image. */
export function createImageObjectPath(fileName, uniqueId) {
  const safeId = String(uniqueId ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) throw new TypeError('A unique upload id is required');
  const safeName = String(fileName ?? '').replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 180) || 'image';
  return `${safeId}-${safeName}`;
}
