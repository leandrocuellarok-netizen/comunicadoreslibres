import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyPublicImage } from '../src/lib/public-image-check.js';

test('does not wait for a stalled response-body cancellation', async () => {
  let cancelled = false;
  let signal;
  let timeoutId;
  const result = await Promise.race([
    verifyPublicImage('https://project.supabase.co/photo.png', 'image/png', async (_url, options) => {
      signal = options.signal;
      return {
        status: 206,
        ok: true,
        headers: { get: () => 'image/png' },
        body: {
          getReader: () => ({
            read: async () => ({ done: false, value: new Uint8Array([1]) }),
            cancel: () => {
              cancelled = true;
              return new Promise(() => {});
            }
          })
        }
      };
    }, 1000),
    new Promise(resolve => {
      timeoutId = setTimeout(() => resolve('timeout'), 250);
    })
  ]);
  clearTimeout(timeoutId);

  assert.equal(result, true);
  assert.equal(cancelled, true);
  assert.equal(signal.aborted, true);
});
