import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

test('public and editorial controls expose a visible keyboard focus indicator', () => {
  assert.match(
    css,
    /\\.site\\s+:where\\(a,button,input,select,textarea,summary,\\[tabindex\\]\\):focus-visible\\s*\\{[^}]*outline:\\s*3px solid #641f32;[^}]*outline-offset:\\s*3px;/s
  );
});

test('focus remains visible against dark hero and footer surfaces', () => {
  assert.match(
    css,
    /\\.site\\s+:where\\(\\.hero-art,footer\\)\\s+:where\\(a,button,input,select,textarea,summary,\\[tabindex\\]\\):focus-visible\\s*\\{[^}]*outline-color:\\s*#eadcc7;/s
  );
});
