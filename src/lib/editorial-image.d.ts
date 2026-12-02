export function applyUploadedImage<T extends {
  id: string;
  image?: string;
  imageAlt?: string;
}>(
  current: T,
  expectedArticleId: string,
  imageUrl: string,
  imageAltAtUploadStart?: string
): T;


export function createImageObjectPath(fileName: string, uniqueId: string): string;
