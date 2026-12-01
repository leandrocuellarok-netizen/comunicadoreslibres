import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));

test('all locked cross-spawn copies include the Windows batch-argument fix', () => {
  const copies = Object.entries(lock.packages || {}).filter(([path]) =>
    path === 'node_modules/cross-spawn' || path.endsWith('/node_modules/cross-spawn')
  );

  assert.ok(copies.length > 0, 'The lockfile must include cross-spawn');

  for (const [path, dependency] of copies) {
    const [major, minor, patch] = dependency.version.split('.').map(Number);
    const fixed =
      major > 7 ||
      (major === 7 && minor >= 1) ||
      (major === 6 && (minor > 0 || patch >= 7));

    assert.ok(fixed, `${path} is vulnerable at ${dependency.version}; use cross-spawn 7.1.0+ or 6.0.7+`);
    assert.match(dependency.resolved || '', /registry\.npmjs\.org\/cross-spawn\/-/);
    assert.match(dependency.integrity || '', /^sha512-/);
  }
});
