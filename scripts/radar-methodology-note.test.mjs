import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

test('Radar CL no longer displays the requested methodology disclaimer', () => {
  assert.doesNotMatch(
    appSource,
    /METODOLOGÍA: recopilación automática de titulares y descripciones RSS, deduplicación y clasificación temática por reglas/
  );
});

test('Radar CL keeps its live feed and three editorial lanes', () => {
  assert.match(appSource, /fetch\('\/data\/radar-live\.json',\{cache:'no-store'\}\)/);
  assert.match(appSource, /<RadarLane number="01" title="POLÍTICA Y ECONOMÍA"/);
  assert.match(appSource, /<RadarLane number="02" title="SOCIEDAD, TECNOLOGÍA Y CULTURA"/);
  assert.match(appSource, /<RadarLane number="03" title="AGENDA SUBREPRESENTADA"/);
  assert.match(appSource, /<MediaRadar\/>/);
});
