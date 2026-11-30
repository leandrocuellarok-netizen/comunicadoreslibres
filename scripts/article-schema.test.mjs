import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const payloadStart = appSource.indexOf('const payload={');
const payloadEnd = appSource.indexOf('};const {error}=await supabase.from', payloadStart);
assert.notEqual(payloadStart, -1, 'The editorial persistence payload must exist');
assert.notEqual(payloadEnd, -1, 'The editorial persistence payload must have a closing boundary');
const payload = appSource.slice(payloadStart, payloadEnd);

const metadataColumns = [
  { name: 'seo_title', type: 'text' },
  { name: 'seo_description', type: 'text' },
  { name: 'slug', type: 'text' },
  { name: 'keywords', type: 'text\\[\\]' },
  { name: 'og_image', type: 'text' },
  { name: 'geo_region', type: 'text' },
  { name: 'geo_place', type: 'text' }
];

test('the editor persistence payload and Supabase bootstrap schema share all metadata columns', () => {
  for (const { name, type } of metadataColumns) {
    assert.match(payload, new RegExp('\\\\b' + name + '\\\\s*:'), 'The editor payload must persist ' + name);
    assert.match(
      schema,
      new RegExp('add column if not exists\\\\s+' + name + '\\\\s+' + type + '(?=\\\\s|,)', 'i'),
      'The bootstrap schema must add ' + name + ' idempotently'
    );
  }
});

test('the metadata schema update is additive and does not alter article or storage policies', () => {
  assert.match(schema, /alter table public\\.articles[\\s\\S]*?add column if not exists seo_title/i);
  assert.match(schema, /alter table public\\.articles[\\s\\S]*?add column if not exists geo_place/i);
  assert.match(schema, /create policy "Public can read published articles"/);
  assert.match(schema, /create policy "Authenticated editors can insert articles"/);
  assert.match(schema, /create policy "Authenticated editors can update articles"/);
  assert.match(schema, /create policy "Authenticated editors can delete articles"/);
  assert.match(schema, /create policy "Authenticated editors can upload article images"/);
});
