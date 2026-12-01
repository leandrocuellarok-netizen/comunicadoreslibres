import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

const policyPattern = /create\s+policy\s+"([^"]+)"\s+on\s+(public\.articles|storage\.objects)\s+for\s+(select|insert|update|delete)\s+to\s+([a-z_,\s]+?)\s+(?=using\b|with\s+check\b)([\s\S]*?);/gi;

function getPolicies() {
  return [...schema.matchAll(new RegExp(policyPattern.source, 'gi'))].map(match => ({
    name: match[1],
    table: match[2],
    command: match[3].toLowerCase(),
    roles: match[4].trim(),
    body: match[5]
  }));
}

function findPolicy(name, table, command) {
  return getPolicies().find(policy =>
    policy.name === name &&
    policy.table === table &&
    policy.command === command
  );
}

const editorWritePolicies = [
  ['Authenticated editors can insert articles', 'public.articles', 'insert'],
  ['Authenticated editors can update articles', 'public.articles', 'update'],
  ['Authenticated editors can delete articles', 'public.articles', 'delete'],
  ['Authenticated editors can upload article images', 'storage.objects', 'insert'],
  ['Authenticated editors can update article images', 'storage.objects', 'update'],
  ['Authenticated editors can delete article images', 'storage.objects', 'delete']
];

test('article and image writes are restricted to authenticated editor claims', () => {
  const writePolicies = getPolicies().filter(policy => policy.command !== 'select');
  assert.equal(writePolicies.length, editorWritePolicies.length, 'The versioned schema must not add anonymous write policies');

  for (const [name, table, command] of editorWritePolicies) {
    const policy = findPolicy(name, table, command);
    assert.ok(policy, 'Missing policy: ' + name);
    assert.equal(policy.roles, 'authenticated', name + ' must not grant anonymous access');
    assert.match(
      policy.body,
      /auth\.jwt\(\)\s*->\s*'app_metadata'\s*->>\s*'role'\)\s*=\s*'editor'/i,
      name + ' must enforce the editor app_metadata role'
    );
  }
});

test('the canonical schema explicitly removes the legacy anonymous image-upload exception', () => {
  assert.match(
    schema,
    /drop\\s+policy\\s+if\\s+exists\\s+"Allow upload of syscom deepfake note image"\\s+on\\s+storage\\.objects/i
  );
});

test('public reads expose only published articles and public article images', () => {
  const articleRead = findPolicy('Public can read published articles', 'public.articles', 'select');
  assert.ok(articleRead);
  assert.match(articleRead.roles, /\banon\b/i);
  assert.match(articleRead.body, /published\s*=\s*true/i);
  assert.match(articleRead.body, /app_metadata/i);

  const imageRead = findPolicy('Public can view article images', 'storage.objects', 'select');
  assert.ok(imageRead);
  assert.match(imageRead.roles, /\banon\b/i);
  assert.match(imageRead.body, /bucket_id\s*=\s*'cl-article-images'/i);
});

test('the editorial client checks the editor role before write operations', () => {
  assert.match(app, /const isEditor = session\?\.user\?\.app_metadata\?\.role === 'editor'/);
  assert.match(app, /persistArticle=async\(item:Article\)=>\{if\(!isEditor\)/);
  assert.match(app, /deleteArticle=async\(id:string\)=>\{if\(!isEditor\)/);
  assert.match(app, /uploadArticleImage=async\(file:File\)=>\{if\(!isEditor\)/);
});

test('the public image bucket keeps its server-side size and MIME restrictions', () => {
  assert.match(
    schema,
    /values\s*\(\s*'cl-article-images'\s*,\s*'cl-article-images'\s*,\s*true\s*,\s*8388608\s*,\s*ARRAY\[\s*'image\/jpeg'\s*,\s*'image\/png'\s*,\s*'image\/webp'\s*,\s*'image\/avif'\s*\]::text\[\]/i
  );
});
