import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyUploadedPublicImage } from '../src/lib/public-image-upload.js';

test('keeps a newly uploaded image when public verification succeeds', async () => {
  let removed = false;
  const result = await verifyUploadedPublicImage(
    'https://project.supabase.co/photo.webp',
    'image/webp',
    '1732930000000-photo.webp',
    { remove: async () => { removed = true; return { error: null }; } },
    async () => true
  );

  assert.deepEqual(result, { verified: true, cleanupSucceeded: null });
  assert.equal(removed, false);
});

test('removes only the newly uploaded object when public verification fails', async () => {
  let removedPaths;
  const path = '1732930000000-photo.webp';
  const result = await verifyUploadedPublicImage(
    'https://project.supabase.co/photo.webp',
    'image/webp',
    path,
    { remove: async paths => { removedPaths = paths; return { error: null }; } },
    async () => false
  );

  assert.deepEqual(result, { verified: false, cleanupSucceeded: true });
  assert.deepEqual(removedPaths, [path]);
});

test('reports when storage refuses to remove the failed upload', async () => {
  const result = await verifyUploadedPublicImage(
    'https://project.supabase.co/photo.webp',
    'image/webp',
    '1732930000000-photo.webp',
    { remove: async () => ({ error: new Error('permission denied') }) },
    async () => false
  );

  assert.deepEqual(result, { verified: false, cleanupSucceeded: false });
});

test('handles cleanup network errors without throwing', async () => {
  const result = await verifyUploadedPublicImage(
    'https://project.supabase.co/photo.webp',
    'image/webp',
    '1732930000000-photo.webp',
    { remove: async () => { throw new Error('network unavailable'); } },
    async () => false
  );

  assert.deepEqual(result, { verified: false, cleanupSucceeded: false });
});

test('cleans up the new object when the verifier rejects unexpectedly', async () => {
  let removedPaths;
  const path = '1732930000000-photo.webp';
  const result = await verifyUploadedPublicImage(
    'https://project.supabase.co/photo.webp',
    'image/webp',
    path,
    { remove: async paths => { removedPaths = paths; return { error: null }; } },
    async () => { throw new Error('unexpected verifier failure'); }
  );

  assert.deepEqual(result, { verified: false, cleanupSucceeded: true });
  assert.deepEqual(removedPaths, [path]);
});

test('does not wait indefinitely when Storage cleanup never settles', async () => {
  let removeStarted = false;
  let guardTimer;
  const result = await Promise.race([
    verifyUploadedPublicImage(
      'https://project.supabase.co/photo.webp',
      'image/webp',
      '1732930000000-photo.webp',
      { remove: async () => { removeStarted = true; return new Promise(() => {}); } },
      async () => false,
      10
    ),
    new Promise(resolve => {
      guardTimer = setTimeout(() => resolve('timeout'), 250);
    })
  ]);
  clearTimeout(guardTimer);

  assert.equal(removeStarted, true);
  assert.deepEqual(result, { verified: false, cleanupSucceeded: false });
});
