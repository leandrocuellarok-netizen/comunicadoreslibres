import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflowFiles = [
  new URL('../.github/workflows/deploy.yml', import.meta.url),
  new URL('../.github/workflows/expand-zip.yml', import.meta.url)
];

const expectedMajors = new Map([
  ['actions/checkout', 7],
  ['actions/configure-pages', 6],
  ['actions/setup-node', 7],
  ['actions/upload-pages-artifact', 5],
  ['actions/deploy-pages', 5]
]);

test('GitHub workflows use the verified Node 24-compatible action releases', () => {
  const references = workflowFiles.flatMap(file => {
    const source = readFileSync(file, 'utf8');
    return [...source.matchAll(/^\\s*uses:\\s*(actions\\/[a-z-]+)@v(\\d+)(?:\\s|$)/gm)]
      .map(([, action, major]) => ({ action, major: Number(major), file: file.pathname }));
  });

  assert.ok(references.length > 0, 'Workflow action references must be present');

  for (const reference of references) {
    const expected = expectedMajors.get(reference.action);
    if (expected !== undefined) {
      assert.equal(
        reference.major,
        expected,
        reference.action + ' in ' + reference.file + ' must stay on the verified major release'
      );
    }
  }

  for (const action of expectedMajors.keys()) {
    assert.ok(
      references.some(reference => reference.action === action),
      'Expected workflow action is missing: ' + action
    );
  }
});
