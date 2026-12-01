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
