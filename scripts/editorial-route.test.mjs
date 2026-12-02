import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveEditorialRoute } from '../src/lib/editorial-route.js';

const sectionPaths = {
  Inicio: '',
  'Agenda política': 'agenda',
  'Ciencia, tecnología e IA': 'ciencia-ia',
  'Libertad de expresión': 'comunicacion-medios'
};

test('resolves a clean public article URL after direct navigation', () => {
  assert.deepEqual(
    resolveEditorialRoute('/agenda/nota-de-prueba/', '', sectionPaths),
    { admin: false, section: 'Agenda política', articleSlug: 'nota-de-prueba' }
  );
});

test('resolves a clean category URL without selecting an article', () => {
  assert.deepEqual(
    resolveEditorialRoute('/ciencia-ia/', '', sectionPaths),
    { admin: false, section: 'Ciencia, tecnología e IA', articleSlug: '' }
  );
});

test('preserves a clean article route when the URL contains an ordinary fragment', () => {
  assert.deepEqual(
    resolveEditorialRoute('/agenda/nota-de-prueba/', '#fuentes', sectionPaths),
    { admin: false, section: 'Agenda política', articleSlug: 'nota-de-prueba' }
  );
});

test('preserves a clean category route when the URL contains an ordinary fragment', () => {
  assert.deepEqual(
    resolveEditorialRoute('/ciencia-ia/', '#contacto', sectionPaths),
    { admin: false, section: 'Ciencia, tecnología e IA', articleSlug: '' }
  );
});

test('preserves the hash-based editorial admin route', () => {
  assert.deepEqual(
    resolveEditorialRoute('/agenda/nota-de-prueba/', '#/admin', sectionPaths),
    { admin: true, section: 'Inicio', articleSlug: '' }
  );
});

test('preserves hash-based category and article routes', () => {
  assert.deepEqual(
    resolveEditorialRoute('/', '#/comunicacion-medios/nota-con-espacios%20codificados', sectionPaths),
    { admin: false, section: 'Libertad de expresión', articleSlug: 'nota-con-espacios codificados' }
  );
});

test('keeps malformed percent-encoding from breaking route resolution', () => {
  assert.deepEqual(
    resolveEditorialRoute('/agenda/%E0%A4%A/', '', sectionPaths),
    { admin: false, section: 'Agenda política', articleSlug: '%E0%A4%A' }
  );
});

test('the React app uses pathname routing and handles browser history changes', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes("import { resolveEditorialRoute } from './lib/editorial-route.js';"));
  assert.ok(app.includes('resolveEditorialRoute(window.location.pathname,window.location.hash,sectionPaths)'));
  assert.ok(app.includes("window.addEventListener('popstate',sync)"));
  assert.ok(app.includes('routeArticlePending'));
});

test('clean public article URLs are not rewritten into hash routes before hydration', () => {
  const entry = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  assert.match(
    entry,
    /const hasPrerenderedPage = Boolean\(root\?\.querySelector\('\.prerendered-article, \.prerendered-category'\)\)/,
    'Prerendered article and category pages must be detected before the interactive app starts'
  );
  assert.match(
    entry,
    /if \(root && !hasPrerenderedPage\)/,
    'The client app must not replace static public article content during hydration'
  );
  assert.doesNotMatch(
    entry,
    /window\.location\.hash\s*=/,
    'Clean public URLs must never be rewritten into hash routes at startup'
  );
});
