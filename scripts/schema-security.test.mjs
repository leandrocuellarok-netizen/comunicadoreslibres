import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const policies = [...schema.matchAll(
  /create policy "([^"]+)"\s+on ([\w.]+) for (select|insert|update|delete)\s+to ([^\n]+)\n([\s\S]*?);/gi
)].map((match) => ({
  name: match[1],
  table: match[2].toLowerCase(),
  command: match[3].toLowerCase(),
  roles: match[4].trim().toLowerCase(),
  body: match[5].toLowerCase()
}));

const editorCheck = /auth\.jwt\(\)[\s\S]*?app_metadata[\s\S]*?role[\s\S]*?editor/;

test('article reads are public only for published records; editors may also read drafts', () => {
  const policy = policies.find((item) => item.table === 'public.articles' && item.command === 'select');
  assert.ok(policy, 'The public article SELECT policy must exist');
  assert.equal(policy.roles, 'anon, authenticated');
  assert.match(policy.body, /published\s*=\s*true/);
  assert.match(policy.body, editorCheck);
});

test('article insert, update and delete policies require authenticated editors', () => {
  for (const command of ['insert', 'update', 'delete']) {
    const policy = policies.find((item) => item.table === 'public.articles' && item.command === command);
    assert.ok(policy, 'Missing articles ' + command.toUpperCase() + ' policy');
    assert.equal(policy.roles, 'authenticated');
    assert.match(policy.body, editorCheck);
  }
});

test('storage object writes require authenticated editors and the article-image bucket', () => {
  for (const command of ['insert', 'update', 'delete']) {
    const policy = policies.find((item) => item.table === 'storage.objects' && item.command === command);
    assert.ok(policy, 'Missing storage ' + command.toUpperCase() + ' policy');
    assert.equal(policy.roles, 'authenticated');
    assert.match(policy.body, /bucket_id\s*=\s*'cl-article-images'/);
    assert.match(policy.body, editorCheck);
  }
});

test('the declared schema never grants anonymous write access to articles or storage objects', () => {
  const anonymousWrites = policies.filter((item) =>
    ['public.articles', 'storage.objects'].includes(item.table) &&
    ['insert', 'update', 'delete'].includes(item.command) &&
    item.roles.split(',').map((role) => role.trim()).includes('anon')
  );
  assert.deepEqual(anonymousWrites, []);
});

test('article images are publicly readable without granting public write access', () => {
  const policy = policies.find((item) => item.table === 'storage.objects' && item.command === 'select');
  assert.ok(policy, 'The public image SELECT policy must exist');
  assert.equal(policy.roles, 'anon, authenticated');
  assert.match(policy.body, /bucket_id\s*=\s*'cl-article-images'/);
});
