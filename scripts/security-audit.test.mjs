import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const audit = readFileSync(new URL('../supabase/security-audit.sql', import.meta.url), 'utf8');

test('live Supabase audit detects anonymous and PUBLIC write policies, including ALL commands', () => {
  assert.match(audit, /pg_catalog\\.pg_policies/i);
  assert.match(audit, /upper\\(cmd\\)\\s+in\\s*\\(\\s*'INSERT'\\s*,\\s*'UPDATE'\\s*,\\s*'DELETE'\\s*,\\s*'ALL'\\s*\\)/i);
  assert.match(audit, /'anon'\\s*=\\s*any\\(roles\\)/i);
  assert.match(audit, /'public'\\s*=\\s*any\\(roles\\)/i);
  assert.match(audit, /schemaname\\s*=\\s*'public'\\s+and\\s+tablename\\s*=\\s*'articles'/i);
  assert.match(audit, /schemaname\\s*=\\s*'storage'\\s+and\\s+tablename\\s*=\\s*'objects'/i);
});

test('live Supabase audit detects anonymous and PUBLIC table write grants, including TRUNCATE', () => {
  assert.match(audit, /information_schema\\.role_table_grants/i);
  assert.match(audit, /lower\\(grantee\\)\\s+in\\s*\\(\\s*'anon'\\s*,\\s*'public'\\s*\\)/i);
  assert.match(audit, /upper\\(privilege_type\\)\\s+in\\s*\\([\\s\\S]*?'TRUNCATE'/i);
  assert.match(audit, /'anonymous_write_grants'/i);
});

test('live Supabase audit checks article RLS and the expected image bucket configuration', () => {
  assert.match(audit, /relrowsecurity/i);
  assert.match(audit, /storage\\.buckets/i);
  assert.match(audit, /file_size_limit\\s*=\\s*8388608/i);
  assert.match(audit, /allowed_mime_types/i);
  assert.match(audit, /image\\/jpeg/i);
  assert.match(audit, /image\\/avif/i);
});

test('security audit contains only read-only SQL statements', () => {
  const executableSql = audit.replace(/^\\s*--.*$/gm, '');
  assert.doesNotMatch(executableSql, /^\\s*(?:insert|update|delete|alter|drop|create|grant|revoke|truncate)\\b/im);
  assert.match(executableSql, /^\\s*with\\b/im);
  assert.match(executableSql, /union\\s+all/i);
});
