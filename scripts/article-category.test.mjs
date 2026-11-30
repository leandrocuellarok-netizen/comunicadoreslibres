import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonicalArticleCategory } from '../src/lib/article-category.js';

const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

test('maps the existing CMS communication category to the current public section', () => {
  assert.equal(canonicalArticleCategory('Comunicación, medios y redes'), 'Libertad de expresión');
});

test('preserves categories that do not need an alias', () => {
  assert.equal(canonicalArticleCategory('Economía y finanzas'), 'Economía y finanzas');
  assert.equal(canonicalArticleCategory('Ciencia, tecnología e IA'), 'Ciencia, tecnología e IA');
});

test('uses canonical categories for section filtering, article URLs, labels and back navigation', () => {
  assert.ok(appSource.includes('visible.filter(a=>canonicalArticleCategory(a.category)===name)'));
  assert.ok(appSource.includes('const category=canonicalArticleCategory(a.category);const sectionSlug=sectionPaths[category]||slugify(category);'));
  assert.ok(appSource.includes("if (routeSlug === 'comunicacion-medios-y-redes') routeSlug = 'comunicacion-medios';"));
  assert.ok(appSource.includes('onClick={()=>go(canonicalArticleCategory(selected.category))}'));
  assert.ok(appSource.includes('{canonicalArticleCategory(selected.category).toUpperCase()}'));
  assert.ok(appSource.includes('{canonicalArticleCategory(a.category)} / {a.date}'));
});
