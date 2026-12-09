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

test('GitHub workflows pin verified Node 24-compatible action releases to immutable commits', () => {
  const references = workflowFiles.flatMap(file => {
    const source = readFileSync(file, 'utf8');
    return source.split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.startsWith('uses: actions/'))
      .map(line => {
        const match = line.slice('uses: '.length).match(/^([^@]+)@([a-f0-9]{40})\\s+#\\s+v(\\d+)\\b/i);
        return { action: match?.[1], sha: match?.[2], major: Number(match?.[3]), file: file.pathname };
      });
  });

  assert.ok(references.length > 0, 'Workflow action references must be present');

  for (const reference of references) {
    assert.match(reference.sha || '', /^[a-f0-9]{40}$/i, reference.action + ' in ' + reference.file + ' must use an immutable 40-character commit SHA');
    const expected = expectedMajors.get(reference.action);
    if (expected !== undefined) {
      assert.equal(
        reference.major,
        expected,
        reference.action + ' in ' + reference.file + ' must retain the verified major release comment'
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
