import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runExclusive } from '../src/lib/editorial-save.js';

test('ignores overlapping editorial saves while the first request is pending', async () => {
  const lock = { current: false };
  let releaseFirst;
  let calls = 0;
  const first = runExclusive(lock, () => {
    calls += 1;
    return new Promise(resolve => { releaseFirst = resolve; });
  });

  const second = await runExclusive(lock, async () => { calls += 1; });
  assert.equal(second, false);
  assert.equal(calls, 1);
  assert.equal(lock.current, true);

  releaseFirst();
  assert.equal(await first, true);
  assert.equal(lock.current, false);
});

test('releases the editorial save lock after errors so the editor can retry', async () => {
  const lock = { current: false };
  const failure = new Error('simulated persistence failure');
  await assert.rejects(
    runExclusive(lock, async () => { throw failure; }),
    error => error === failure
  );
  assert.equal(lock.current, false);

  let retryCalls = 0;
  assert.equal(await runExclusive(lock, async () => { retryCalls += 1; }), true);
  assert.equal(retryCalls, 1);
  assert.equal(lock.current, false);
});

test('the editorial panel locks conflicting actions while a save is pending', () => {
  const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(appSource.includes("import { runExclusive } from './lib/editorial-save.js';"));
  assert.ok(appSource.includes('const saveInProgress=useRef(false);\n const [saving,setSaving]=useState(false);'));
  assert.ok(appSource.includes('const save=()=>runExclusive(saveInProgress,async()=>{'));
  assert.ok(appSource.includes('disabled={uploadingImage||saving} onClick={save}'));
  assert.ok(appSource.includes('disabled={uploadingImage||saving} onClick={()=>deleteArticle(a.id)}'));
  assert.ok(appSource.includes('disabled={uploadingImage||saving}'));
});
