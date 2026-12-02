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
      imageAlt: '',
      og_image: 'https://example.test/new.webp'
    }
  );
});

test('updates the social preview when it previously followed the cover image', () => {
  const current = {
    id: 'article-a',
    image: 'https://example.test/old.jpg',
    og_image: 'https://example.test/old.jpg'
  };

  assert.deepEqual(
    applyUploadedImage(current, 'article-a', 'https://example.test/new.webp'),
    {
      ...current,
      image: 'https://example.test/new.webp',
      imageAlt: '',
      og_image: 'https://example.test/new.webp'
    }
  );
});

test('preserves a deliberately separate social preview image', () => {
  const current = {
    id: 'article-a',
    image: 'https://example.test/old.jpg',
    og_image: 'https://example.test/social-card.png'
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

test('preserves alt text entered while the image is uploading', () => {
  const current = {
    id: 'article-a',
    image: 'https://example.test/old.jpg',
    imageAlt: 'A red bicycle beside a tree'
  };

  assert.deepEqual(
    applyUploadedImage(current, 'article-a', 'https://example.test/new.webp', 'Old description'),
    {
      ...current,
      image: 'https://example.test/new.webp',
      imageAlt: 'A red bicycle beside a tree',
      og_image: 'https://example.test/new.webp'
    }
  );
});

test('preserves an intentional empty alt text entered while the image is uploading', () => {
  const current = {
    id: 'article-a',
    image: 'https://example.test/old.jpg',
    imageAlt: ''
  };

  assert.deepEqual(
    applyUploadedImage(current, 'article-a', 'https://example.test/new.webp', 'Old description'),
    {
      ...current,
      image: 'https://example.test/new.webp',
      imageAlt: '',
      og_image: 'https://example.test/new.webp'
    }
  );
});


test('creates unique sanitized paths for repeated filenames', () => {
  const first = createImageObjectPath('foto de portada!.webp', 'uuid-a');
  const second = createImageObjectPath('foto de portada!.webp', 'uuid-b');
  assert.equal(first, 'uuid-a-foto-de-portada-.webp');
  assert.equal(second, 'uuid-b-foto-de-portada-.webp');
  assert.notEqual(first, second);
  assert.equal(createImageObjectPath('', 'uuid-c'), 'uuid-c-image');
  assert.throws(() => createImageObjectPath('foto.webp', '../'), /unique upload id/);
});

test('editorial upload uses a unique path and verifies public access before attaching the image', () => {
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(appSource.includes('createImageObjectPath(file.name,crypto.randomUUID())'));
  assert.ok(appSource.includes('if(saveInProgress.current)return;'));
  assert.ok(appSource.includes("if(!isEditor){alert('Tu cuenta no tiene permisos editoriales.');return;}"));
  const verificationIndex = appSource.indexOf('await verifyUploadedPublicImage(data.publicUrl,file.type,path,storage)');
  const attachIndex = appSource.indexOf('setForm(old=>applyUploadedImage(old,uploadTargetId,data.publicUrl,imageAltAtUploadStart))');
  assert.ok(verificationIndex >= 0 && attachIndex > verificationIndex, 'Public access must be verified before attaching the URL to the article');
  assert.ok(appSource.includes('storage.remove') === false, 'The UI must delegate exact-object cleanup to the tested helper');
});
