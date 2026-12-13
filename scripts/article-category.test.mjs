import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  canonicalArticleCategory,
  getArticleCategoryPath,
  getArticlesForSection
} from '../src/lib/article-category.js';

const sectionPaths = {
  'Inicio': '',
  'Agenda política': 'agenda',
  'Libertad de expresión': 'comunicacion-medios'
};
const slugify = value => value.normalize('NFD')
  .replace(/[\\u0300-\\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

test('maps the legacy communication label to the current public section', () => {
  assert.equal(canonicalArticleCategory('Comunicación, medios y redes'), 'Libertad de expresión');
  assert.equal(canonicalArticleCategory('Libertad de expresión'), 'Libertad de expresión');
  assert.equal(canonicalArticleCategory('Agenda política'), 'Agenda política');
});

test('matches section labels despite accents, case and extra whitespace', () => {
  const articles = [
    { id: 'agenda-1', category: '  AGENDA   POLITICA ' },
    { id: 'other-1', category: 'Economía y finanzas' }
  ];
  assert.deepEqual(
    getArticlesForSection(articles, 'Agenda política').map(article => article.id),
    ['agenda-1']
  );
});

test('includes legacy-category records in the current section feed', () => {
  const articles = [
    { id: 'legacy-1', category: 'Comunicación, medios y redes' },
    { id: 'current-1', category: 'Libertad de expresión' },
    { id: 'other-1', category: 'Agenda política' }
  ];
  assert.deepEqual(
    getArticlesForSection(articles, 'Libertad de expresión').map(article => article.id),
    ['legacy-1', 'current-1']
  );
});

test('builds article links with the canonical section path', () => {
  assert.equal(
    getArticleCategoryPath('Comunicación, medios y redes', sectionPaths, slugify),
    'comunicacion-medios'
  );
});

test('the legacy category is present in public editorial additions', () => {
  const additions = readFileSync(new URL('../src/editorialAdditions.ts', import.meta.url), 'utf8');
  assert.ok(additions.includes('"category": "Comunicación, medios y redes"'));
});

test('the client and prerenderer share canonical category filtering and URLs', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const prerender = readFileSync(new URL('../scripts/prerender-articles.mjs', import.meta.url), 'utf8');

  assert.ok(app.includes("import { canonicalArticleCategory, getArticleCategoryPath, getArticlesForSection } from './lib/article-category.js';"));
  assert.ok(app.includes('getArticlesForSection(visible,name)'));
  assert.ok(app.includes('getArticleCategoryPath(a.category,sectionPaths,slugify)'));
  assert.ok(app.includes('canonicalArticleCategory(selected.category).toUpperCase()'));
  assert.ok(app.includes('canonicalArticleCategory(a.category)'));

  assert.ok(prerender.includes("import { canonicalArticleCategory } from '../src/lib/article-category.js';"));
  assert.ok(prerender.includes('canonicalArticleCategory(article.category)'));
  assert.ok(prerender.includes('canonicalArticleCategory(article.category) === category'));
  assert.ok(prerender.includes("'Libertad de expresión': 'comunicacion-medios'"));
});
