import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyUploadedImage, createImageObjectPath } from '../src/lib/editorial-image.js';

test('applies an uploaded image to the article that started the upload', () => {
  const current = {
    id: 'article-a',
    title: 'Article A',
    image: 'https://example.test/old.jpg',
    imageAlt: 'Old description'
  };

  assert.deepEqual(
    applyUploadedImage(current, 'article-a', 'https://example.test/new.webp'),
    {
      ...current,
      image: 'https://example.test/new.webp',
      imageAlt: ''
    }
  );
});

test('does not attach a late upload to a different article selected meanwhile', () => {
  const newlySelectedArticle = {
    id: 'article-b',
    title: 'Article B',
    image: 'https://example.test/article-b.jpg',
    imageAlt: 'Article B image'
  };

  assert.equal(
    applyUploadedImage(newlySelectedArticle, 'article-a', 'https://example.test/article-a.webp'),
    newlySelectedArticle
  );
});

test('creates distinct sanitized storage paths for uploads with the same filename', () => {
  const first = createImageObjectPath('foto de portada!.webp', 'uuid-a');
  const second = createImageObjectPath('foto de portada!.webp', 'uuid-b');

  assert.equal(first, 'uuid-a-foto-de-portada-.webp');
  assert.equal(second, 'uuid-b-foto-de-portada-.webp');
  assert.notEqual(first, second);

  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const imageTypes = readFileSync(new URL('../src/lib/editorial-image.d.ts', import.meta.url), 'utf8');
  assert.ok(appSource.includes('createImageObjectPath(file.name,crypto.randomUUID())'));
  assert.match(imageTypes, /createImageObjectPath\(fileName: string, uniqueId: string\): string/);
  assert.doesNotMatch(appSource, /Date\.now\(\)\+'-'\+safe/);
});
