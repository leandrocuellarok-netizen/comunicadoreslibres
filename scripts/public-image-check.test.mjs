import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyPublicImage } from '../src/lib/public-image-check.js';

const response = (status, contentType) => ({
  ok: status >= 200 && status < 300,
  headers: { get: name => name.toLowerCase() === 'content-type' ? contentType : null }
});

test('accepts a publicly retrievable image with the expected MIME type', async () => {
  let request;
  const result = await verifyPublicImage(
    'https://project.supabase.co/storage/v1/object/public/cl-article-images/photo.webp',
    'image/webp',
    async (url, options) => {
      request = { url, options };
      return response(200, 'image/webp');
    }
  );

  assert.equal(result, true);
  assert.equal(request.options.method, 'HEAD');
  assert.equal(request.options.cache, 'no-store');
  assert.equal(request.options.redirect, 'error');
});

test('accepts a matching MIME type with response parameters', async () => {
  assert.equal(
    await verifyPublicImage('https://project.supabase.co/photo.jpg', 'image/jpeg', async () => response(200, 'image/jpeg; charset=binary')),
    true
  );
});

test('rejects missing objects and non-success responses', async () => {
  assert.equal(await verifyPublicImage('https://project.supabase.co/missing.png', 'image/png', async () => response(404, 'application/json')), false);
});

test('rejects a public response whose MIME type differs from the uploaded file', async () => {
  assert.equal(await verifyPublicImage('https://project.supabase.co/photo.png', 'image/png', async () => response(200, 'text/html')), false);
});

test('rejects invalid or non-HTTPS URLs without making a request', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return response(200, 'image/jpeg'); };
  assert.equal(await verifyPublicImage('not a url', 'image/jpeg', fetchImpl), false);
  assert.equal(await verifyPublicImage('http://project.supabase.co/photo.jpg', 'image/jpeg', fetchImpl), false);
  assert.equal(calls, 0);
});

test('rejects unsupported MIME types without making a request', async () => {
  let calls = 0;
  assert.equal(await verifyPublicImage('https://project.supabase.co/vector.svg', 'image/svg+xml', async () => { calls += 1; return response(200, 'image/svg+xml'); }), false);
  assert.equal(calls, 0);
});

test('treats network and CORS failures as unverified images', async () => {
  assert.equal(await verifyPublicImage('https://project.supabase.co/photo.avif', 'image/avif', async () => { throw new Error('Failed to fetch'); }), false);
});
