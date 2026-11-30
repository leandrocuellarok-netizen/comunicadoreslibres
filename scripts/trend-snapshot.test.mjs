import assert from 'node:assert/strict';
import test from 'node:test';
import { getLatestTrendSnapshot } from '../src/lib/trend-snapshot.js';

const thenable = value => ({
  then(resolve, reject) {
    return Promise.resolve(value).then(resolve, reject);
  }
});

test('awaits the Supabase query thenable without requiring a catch method', async () => {
  const snapshot = {
    captured_at: '2026-11-30T18:00:00Z',
    source: 'Google Trends Argentina',
    trends: [{ term: 'Argentina', volume: 1000 }]
  };
  let calls = 0;
  const query = () => {
    calls += 1;
    const result = thenable({ data: snapshot, error: null });
    assert.equal(typeof result.catch, 'undefined');
    return result;
  };

  assert.deepEqual(await getLatestTrendSnapshot(query), snapshot);
  assert.equal(calls, 1);
});

test('propagates Supabase query errors as rejected promises', async () => {
  const error = { message: 'permission denied' };
  await assert.rejects(getLatestTrendSnapshot(() => thenable({ data: null, error })), value => value === error);
});

test('returns null when Supabase has not stored a snapshot yet', async () => {
  assert.equal(await getLatestTrendSnapshot(() => thenable({ data: null, error: null })), null);
});
