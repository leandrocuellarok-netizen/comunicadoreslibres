import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCmsQuery } from '../src/lib/editorial-cms.js';

test('returns CMS rows when the query succeeds', async () => {
  const rows = [{ id: 'article-1', published: true }];
  assert.deepEqual(await resolveCmsQuery(async () => ({ data: rows, error: null })), { data: rows, error: null });
});

test('normalizes Supabase response errors for the dashboard', async () => {
  const result = await resolveCmsQuery(async () => ({ data: null, error: { message: 'permission denied' } }));
  assert.deepEqual(result, { data: null, error: { message: 'permission denied' } });
});

test('converts rejected network requests into a handled error result', async () => {
  const result = await resolveCmsQuery(() => Promise.reject(new TypeError('Failed to fetch')));
  assert.deepEqual(result, { data: null, error: { message: 'Failed to fetch' } });
});

test('catches synchronous errors while constructing the query', async () => {
  const result = await resolveCmsQuery(() => { throw new Error('Client unavailable'); });
  assert.deepEqual(result, { data: null, error: { message: 'Client unavailable' } });
});

test('treats an empty response without data as a failed synchronization', async () => {
  const result = await resolveCmsQuery(async () => ({ data: null, error: null }));
  assert.equal(result.data, null);
  assert.match(result.error.message, /no devolvió datos/);
});
