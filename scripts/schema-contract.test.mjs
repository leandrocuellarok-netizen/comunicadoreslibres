import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const payload = app.match(/const payload=\\{([\\s\\S]*?)\\};const \\{error\\}=await resolveEditorialMutation\\(\\(\\)=>supabase\\.from\\('articles'\\)\\.upsert\\(payload\\)\\)/);

const persistedFields = ['seo_title', 'seo_description', 'slug', 'keywords', 'og_image', 'geo_region', 'geo_place'];

test('the database setup defines every SEO/GEO field sent by the editorial upsert', () => {
  assert.ok(payload, 'The editorial article upsert payload must remain identifiable');
  const createTable = schema.match(/create table if not exists public\.articles\s*\(([\s\S]*?)\);/i);
  assert.ok(createTable, 'The canonical schema must create public.articles');
  for (const field of persistedFields) {
    assert.match(payload[1], new RegExp('\\b' + field + '\\s*:'));
    assert.match(createTable[1], new RegExp('\\b' + field + '\\b', 'i'), field + ' must exist on fresh installations');
    assert.match(schema, new RegExp('alter table public\\.articles add column if not exists\\s+' + field + '\\b', 'i'), field + ' must be added to existing installations');
  }
  assert.match(createTable[1], /keywords\s+text\[\]\s+not null\s+default\s+'\{\}'::text\[\]/i);
});
