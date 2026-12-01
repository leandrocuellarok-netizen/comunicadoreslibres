const ascii = (bytes, start, length) => String.fromCharCode(...bytes.subarray(start, start + length));

export function hasSupportedImageSignature(mimeType, input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input ?? []);
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && ascii(bytes, 0, 8) === '\x89PNG\r\n\x1a\n';
  }
  if (mimeType === 'image/webp') {
    return bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP';
  }
  if (mimeType === 'image/avif') {
    if (bytes.length < 16 || ascii(bytes, 4, 4) !== 'ftyp') return false;
    for (let offset = 8; offset + 4 <= bytes.length; offset += 4) {
      const brand = ascii(bytes, offset, 4);
      if (brand === 'avif' || brand === 'avis') return true;
    }
  }
  return false;
}


const IMAGE_EXTENSIONS = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif'
});

export function imageExtensionForMimeType(mimeType) {
  return IMAGE_EXTENSIONS[mimeType] ?? null;
}
