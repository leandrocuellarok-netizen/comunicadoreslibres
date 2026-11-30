import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const workflow = fs.readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');

test('pull requests run the full build workflow', () => {
  assert.match(workflow, /^  pull_request:\n    branches: \[main\]$/m);
});

test('manual workflow dispatch is declared as a valid YAML event', () => {
  assert.match(workflow, /^  workflow_dispatch:$/m);
});

test('pull request validation cannot deploy to GitHub Pages', () => {
  assert.match(workflow, /^  deploy:\n    if: \$\{\{ github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main' \}\}$/m);
});

test('manual dispatches from non-main branches cannot deploy to production', () => {
  const deployJob = workflow.match(/^  deploy:\n([\s\S]*)$/m)?.[1] ?? '';
  assert.match(deployJob, /github\.ref == 'refs\/heads\/main'/);
});

test('Pages write and OIDC permissions are limited to the deploy job', () => {
  const topLevelPermissions = workflow.match(/^permissions:\n((?:  .*\n)+)/m)?.[1] ?? '';
  const buildJob = workflow.match(/^  build:\n([\s\S]*?)^  deploy:/m)?.[1] ?? '';
  const deployJob = workflow.match(/^  deploy:\n([\s\S]*)$/m)?.[1] ?? '';

  assert.doesNotMatch(topLevelPermissions, /pages: write|id-token: write/);
  assert.match(buildJob, /pages: read/);
  assert.match(deployJob, /pages: write/);
  assert.match(deployJob, /id-token: write/);
});

test('each pull request uses an isolated concurrency group', () => {
  assert.match(workflow, /group: pages-\$\{\{ github\.event\.pull_request\.number \|\| github\.ref \}\}/);
});
