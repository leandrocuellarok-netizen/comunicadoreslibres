import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTrendsFeed, rankTrends } from './update-media-radar.mjs';

test('parseTrendsFeed extrae términos y tráfico aproximado, sin duplicados', () => {
  const xml = '<rss><channel>' +
    '<item><title>Inflación</title><ht:approx_traffic>200K+</ht:approx_traffic></item>' +
    '<item><title>Selección Argentina</title><ht:approx_traffic>100000+</ht:approx_traffic></item>' +
    '<item><title>Inflación</title><ht:approx_traffic>200K+</ht:approx_traffic></item>' +
    '<item><title>IA</title><ht:approx_traffic>1.2M+</ht:approx_traffic></item>' +
    '</channel></rss>';
  assert.deepEqual(parseTrendsFeed(xml), [
    { term: 'Inflación', volume: 200000 },
    { term: 'Selección Argentina', volume: 100000 },
    { term: 'IA', volume: 1200000 }
  ]);
});

test('rankTrends combina volumen y crecimiento contra la medición anterior', () => {
  const now = new Date('2026-11-30T18:00:00.000Z');
  const previous = {
    'tema estable': { volume: 100000, observedAt: '2026-11-30T12:00:00.000Z' },
    'tema viral': { volume: 50000, observedAt: '2026-11-30T12:00:00.000Z' }
  };
  const ranked = rankTrends([
    { term: 'Tema estable', volume: 100000 },
    { term: 'Tema viral', volume: 90000 }
  ], previous, now);
  assert.equal(ranked[0].term, 'Tema viral');
  assert.equal(ranked[0].growthPct, 80);
  assert.equal(ranked[1].growthPct, 0);
});

test('rankTrends deja el crecimiento sin dato hasta contar con dos mediciones', () => {
  const ranked = rankTrends([{ term: 'Tema nuevo', volume: 12000 }], {}, new Date());
  assert.equal(ranked[0].growthPct, null);
});
