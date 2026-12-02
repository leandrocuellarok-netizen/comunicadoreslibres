import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getEditorialDashboardStats } from '../src/lib/editorial-dashboard.js';

test('counts only confirmed CMS records and separates local-only content', () => {
  const articles = [
    { id: 'published-1', published: true },
    { id: 'draft-1', published: false },
    { id: 'local-1', published: true },
    { id: 'local-2', published: false }
  ];

  assert.deepEqual(
    getEditorialDashboardStats(articles, ['published-1', 'draft-1']),
    { total: 2, published: 1, drafts: 1, localOnly: 2 }
  );
});

test('does not classify local-only records as CMS publications when no CMS IDs are available', () => {
  assert.deepEqual(
    getEditorialDashboardStats([{ id: 'local-1', published: true }], []),
    { total: 0, published: 0, drafts: 0, localOnly: 1 }
  );
});

test('the editorial dashboard withholds indicators when the CMS query fails', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes('setCmsSyncError(true)'));
  assert.ok(app.includes('Los indicadores no están disponibles y no se muestran cifras estimadas.'));
});
