import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('media radar scrolls right-to-left at a calmer pace', async () => {
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(css, /\.radar-track\{[^}]*animation:media-radar-scroll 220s linear infinite\}/);
  assert.match(css, /\.radar-streaming \.radar-track\{animation-duration:248s\}/);
  assert.match(css, /@keyframes media-radar-scroll\{from\{transform:translateX\(0\)\}to\{transform:translateX\(-50%\)\}\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.radar-track\{animation:none!important\}\}/);
});
