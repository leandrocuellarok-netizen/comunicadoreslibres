import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEditorialArticle } from '../src/lib/editorial-validation.js';

test('rejects a missing or whitespace-only title before saving', () => {
  assert.equal(validateEditorialArticle({ title: '', body: 'Texto' }), 'Escribí un título antes de guardar la publicación.');
  assert.equal(validateEditorialArticle({ title: '  \n ', body: 'Texto' }), 'Escribí un título antes de guardar la publicación.');
});

test('rejects a missing or whitespace-only body before saving', () => {
  assert.equal(validateEditorialArticle({ title: 'Título', body: '' }), 'Agregá el cuerpo de la publicación antes de guardar.');
  assert.equal(validateEditorialArticle({ title: 'Título', body: ' \n\t ' }), 'Agregá el cuerpo de la publicación antes de guardar.');
});

test('accepts an article with a non-empty title and body', () => {
  assert.equal(validateEditorialArticle({ title: 'Título', body: 'Contenido' }), null);
});
