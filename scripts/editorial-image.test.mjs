import assert from 'node:assert/strict';
import test from 'node:test';
import { applyUploadedImage } from '../src/lib/editorial-image.js';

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
