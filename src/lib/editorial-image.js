export function applyUploadedImage(current, expectedArticleId, imageUrl) {
  if (current.id !== expectedArticleId) return current;

  const shouldUpdateOgImage = !current.og_image || current.og_image === current.image;
  return {
    ...current,
    image: imageUrl,
    imageAlt: '',
    ...(shouldUpdateOgImage ? { og_image: imageUrl } : {})
  };
}
