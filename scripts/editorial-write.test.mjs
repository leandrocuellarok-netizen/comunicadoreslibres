import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveEditorialMutation } from '../src/lib/editorial-write.js';

test('returns success when Supabase confirms a mutation without an error', async () => {
  let calls = 0;
  const result = await resolveEditorialMutation(async () => {
    calls += 1;
    return { data: null, error: null };
  });
  assert.deepEqual(result, { error: null });
  assert.equal(calls, 1);
});

test('normalizes an error returned by Supabase without retrying the write', async () => {
  const providerError = { message: 'permission denied', code: '42501' };
  let calls = 0;
  const result = await resolveEditorialMutation(async () => {
    calls += 1;
    return { data: null, error: providerError };
  });
  assert.deepEqual(result, { error: { message: 'permission denied' } });
  assert.equal(calls, 1);
});

test('converts a rejected network request into a handled error', async () => {
  const result = await resolveEditorialMutation(() => Promise.reject(new TypeError('Failed to fetch')));
  assert.deepEqual(result, { error: { message: 'Failed to fetch' } });
});

test('catches synchronous errors while constructing a mutation', async () => {
  const result = await resolveEditorialMutation(() => { throw new Error('Client unavailable'); });
  assert.deepEqual(result, { error: { message: 'Client unavailable' } });
});

test('rejects an invalid mutation response instead of treating it as success', async () => {
  const result = await resolveEditorialMutation(async () => null);
  assert.match(result.error.message, /respuesta válida/);
});

test('both editorial save and delete paths handle rejected Supabase writes', () => {
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(appSource.includes("resolveEditorialMutation(()=>supabase.from('articles').upsert(payload))"));
  assert.ok(appSource.includes("resolveEditorialMutation(()=>supabase.from('articles').delete().eq('id',id))"));
});
