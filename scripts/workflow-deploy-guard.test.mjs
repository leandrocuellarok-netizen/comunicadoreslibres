import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');

test('production deployment is restricted to the main branch', () => {
  assert.match(
    workflow,
    /^  deploy:\n    if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'$/m,
    'Manual workflow dispatches from feature branches must never deploy to production'
  );
});

test('pull requests still run the build pipeline without receiving a deployment path', () => {
  assert.match(workflow, /^  pull_request:\s*$/m);
  assert.match(workflow, /^  build:\s*$/m);
  assert.match(workflow, /^  deploy:\s*$/m);
});
