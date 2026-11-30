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
  { name: 'seo_title', sqlType: 'text' },
  { name: 'seo_description', sqlType: 'text' },
  { name: 'slug', sqlType: 'text' },
  { name: 'keywords', sqlType: 'text[]' },
  { name: 'og_image', sqlType: 'text' },
  { name: 'geo_region', sqlType: 'text' },
  { name: 'geo_place', sqlType: 'text' }
];

test('the editor persistence payload and Supabase bootstrap schema share all metadata columns', () => {
  for (const { name, sqlType } of metadataColumns) {
    assert.ok(payload.includes(name + ':'), 'The editor payload must persist ' + name);
    assert.ok(
      schema.includes('add column if not exists ' + name + ' ' + sqlType),
      'The bootstrap schema must add ' + name + ' idempotently'
    );
  }
});

test('the metadata schema update is additive and preserves the existing access policies', () => {
  assert.ok(schema.includes('alter table public.articles'));
  for (const policy of [
    'Public can read published articles',
    'Authenticated editors can insert articles',
    'Authenticated editors can update articles',
    'Authenticated editors can delete articles',
    'Public can view article images',
    'Authenticated editors can upload article images',
    'Authenticated editors can update article images',
    'Authenticated editors can delete article images'
  ]) {
    assert.ok(schema.includes('create policy "' + policy + '"'), 'Missing existing policy: ' + policy);
  }
});
