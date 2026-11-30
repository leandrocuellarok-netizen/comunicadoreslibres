import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyPublicImage } from '../src/lib/public-image-check.js';

const response = (status, contentType, bytes = [0x89], onCancel = () => {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: name => name.toLowerCase() === 'content-type' ? contentType : null },
  body: {
    getReader: () => ({
      read: async () => ({ done: bytes === null, value: bytes === null ? undefined : Uint8Array.from(bytes) }),
      cancel: onCancel
    }),
    cancel: onCancel
  }
});

test('accepts a publicly retrievable image with the expected MIME type using a one-byte range', async () => {
  let request;
  let cancelled = false;
  const result = await verifyPublicImage(
    'https://project.supabase.co/storage/v1/object/public/cl-article-images/photo.webp',
    'image/webp',
    async (url, options) => {
      request = { url, options };
      return response(206, 'image/webp', [0x52], async () => { cancelled = true; });
    }
  );

  assert.equal(result, true);
  assert.equal(request.options.method, 'GET');
  assert.equal(request.options.headers.Range, 'bytes=0-0');
  assert.equal(request.options.cache, 'no-store');
  assert.equal(request.options.redirect, 'error');
  assert.equal(cancelled, true);
});

test('accepts a matching MIME type with response parameters', async () => {
  assert.equal(
    await verifyPublicImage('https://project.supabase.co/photo.jpg', 'image/jpeg', async () => response(206, 'image/jpeg; charset=binary')),
    true
  );
});

test('rejects missing objects and non-success responses', async () => {
  let cancelled = false;
  assert.equal(
    await verifyPublicImage('https://project.supabase.co/missing.png', 'image/png', async () => response(404, 'application/json', [0], async () => { cancelled = true; })),
    false
  );
  assert.equal(cancelled, true);
});

test('rejects servers that ignore the range and cancels the response body', async () => {
  let cancelled = false;
  assert.equal(
    await verifyPublicImage('https://project.supabase.co/photo.png', 'image/png', async () => response(200, 'image/png', [0], async () => { cancelled = true; })),
    false
  );
  assert.equal(cancelled, true);
});

test('rejects a public response whose MIME type differs from the uploaded file', async () => {
  let cancelled = false;
  assert.equal(
    await verifyPublicImage('https://project.supabase.co/photo.png', 'image/png', async () => response(206, 'text/html', [0], async () => { cancelled = true; })),
    false
  );
  assert.equal(cancelled, true);
});

test('rejects an empty or oversized range response', async () => {
  assert.equal(await verifyPublicImage('https://project.supabase.co/empty.jpg', 'image/jpeg', async () => response(206, 'image/jpeg', null)), false);
  assert.equal(await verifyPublicImage('https://project.supabase.co/full.jpg', 'image/jpeg', async () => response(206, 'image/jpeg', [0, 1])), false);
});

test('rejects invalid or non-HTTPS URLs without making a request', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return response(206, 'image/jpeg'); };
  assert.equal(await verifyPublicImage('not a url', 'image/jpeg', fetchImpl), false);
  assert.equal(await verifyPublicImage('http://project.supabase.co/photo.jpg', 'image/jpeg', fetchImpl), false);
  assert.equal(calls, 0);
});

test('rejects unsupported MIME types without making a request', async () => {
  let calls = 0;
  assert.equal(await verifyPublicImage('https://project.supabase.co/vector.svg', 'image/svg+xml', async () => { calls += 1; return response(206, 'image/svg+xml'); }), false);
  assert.equal(calls, 0);
});

test('treats network and CORS failures as unverified images', async () => {
  assert.equal(await verifyPublicImage('https://project.supabase.co/photo.avif', 'image/avif', async () => { throw new Error('Failed to fetch'); }), false);
});

test('aborts a public image request that does not respond before the timeout', async () => {
  let requestSignal;
  const result = await verifyPublicImage(
    'https://project.supabase.co/slow.png',
    'image/png',
    async (_url, options) => {
      requestSignal = options.signal;
      return new Promise((_resolve, reject) => {
        requestSignal.addEventListener('abort', () => {
          const error = new Error('Request aborted');
          error.name = 'AbortError';
          reject(error);
        }, { once: true });
      });
    },
    5
  );

  assert.equal(result, false);
  assert.equal(requestSignal.aborted, true);
});

test('aborts a stalled image response body and releases its reader', async () => {
  let requestSignal;
  let cancelled = false;
  const result = await verifyPublicImage(
    'https://project.supabase.co/stalled.png',
    'image/png',
    async (_url, options) => {
      requestSignal = options.signal;
      return {
        status: 206,
        ok: true,
        headers: { get: () => 'image/png' },
        body: {
          getReader: () => ({
            read: () => new Promise((_resolve, reject) => {
              requestSignal.addEventListener('abort', () => {
                const error = new Error('Body read aborted');
                error.name = 'AbortError';
                reject(error);
              }, { once: true });
            }),
            cancel: async () => { cancelled = true; }
          })
        }
      };
    },
    5
  );

  assert.equal(result, false);
  assert.equal(requestSignal.aborted, true);
  assert.equal(cancelled, true);
});
