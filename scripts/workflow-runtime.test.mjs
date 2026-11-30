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
    assert.ok(!source.includes('\\${{'), 'GitHub expressions must not be prefixed with a literal backslash');
    return source.split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.startsWith('uses: actions/'))
      .map(line => {
        const [action, version] = line.slice('uses: '.length).split('@');
        return { action, major: Number(version?.slice(1).split('.')[0]), file: file.pathname };
      });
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
