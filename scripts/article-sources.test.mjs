import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeArticleSources } from '../src/lib/article-sources.js';

test('keeps legacy URL strings and uses the URL as their label', () => {
  assert.deepEqual(
    normalizeArticleSources(['https://example.test/report']),
    [{ url: 'https://example.test/report', title: 'https://example.test/report' }]
  );
});

test('preserves structured source titles and URLs', () => {
  assert.deepEqual(
    normalizeArticleSources([{ url: 'https://example.test/report', title: 'Informe oficial' }]),
    [{ url: 'https://example.test/report', title: 'Informe oficial' }]
  );
});

test('ignores malformed records and non-web protocols', () => {
  assert.deepEqual(
    normalizeArticleSources([
      null,
      12,
      {},
      { title: 'Missing URL' },
      { url: 'javascript:alert(1)', title: 'Unsafe' },
      { url: 'not a URL', title: 'Malformed' },
      'data:text/html,unsafe'
    ]),
    []
  );
});

test('trims titles and rejects empty source collections safely', () => {
  assert.deepEqual(
    normalizeArticleSources([{ url: 'https://example.test', title: '  Fuente  ' }, { url: 'https://example.org', title: ' ' }]),
    [
      { url: 'https://example.test/', title: 'Fuente' },
      { url: 'https://example.org/', title: 'https://example.org/' }
    ]
  );
  assert.deepEqual(normalizeArticleSources(null), []);
});
