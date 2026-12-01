import assert from 'node:assert/strict';
import test from 'node:test';
import { hasSupportedImageSignature } from '../src/lib/image-validation.js';

const bytes = values => Uint8Array.from(values);

test('accepts JPEG, PNG, WebP and AVIF signatures matching their MIME type', () => {
  assert.equal(hasSupportedImageSignature('image/jpeg', bytes([0xff, 0xd8, 0xff, 0x00])), true);
  assert.equal(hasSupportedImageSignature('image/png', bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), true);
  assert.equal(hasSupportedImageSignature('image/webp', bytes([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])), true);
  assert.equal(hasSupportedImageSignature('image/avif', bytes([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66, 0, 0, 0, 0])), true);
  assert.equal(hasSupportedImageSignature('image/avif', bytes([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31, 0, 0, 0, 0, 0x61, 0x76, 0x69, 0x66])), true);
});

test('rejects spoofed MIME types and content that is not an image', () => {
  const html = new TextEncoder().encode('<!doctype html><script>alert(1)</script>');
  assert.equal(hasSupportedImageSignature('image/jpeg', html), false);
  assert.equal(hasSupportedImageSignature('image/png', bytes([0xff, 0xd8, 0xff])), false);
  assert.equal(hasSupportedImageSignature('image/webp', bytes([0, 1, 2])), false);
  assert.equal(hasSupportedImageSignature('image/avif', bytes([0, 1, 2, 3, 4, 5])), false);
  assert.equal(hasSupportedImageSignature('image/svg+xml', html), false);
});


test('maps supported image MIME types to matching static asset extensions', async () => {
  const { imageExtensionForMimeType } = await import('../src/lib/image-validation.js');
  assert.equal(imageExtensionForMimeType('image/jpeg'), 'jpg');
  assert.equal(imageExtensionForMimeType('image/png'), 'png');
  assert.equal(imageExtensionForMimeType('image/webp'), 'webp');
  assert.equal(imageExtensionForMimeType('image/avif'), 'avif');
});

test('does not assign a misleading extension to unsupported image MIME types', async () => {
  const { imageExtensionForMimeType } = await import('../src/lib/image-validation.js');
  assert.equal(imageExtensionForMimeType('image/gif'), null);
  assert.equal(imageExtensionForMimeType('image/svg+xml'), null);
});
