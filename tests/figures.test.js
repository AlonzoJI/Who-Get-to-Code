import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { collectFigures } from '../lib/render.js';

const dataDir = new URL('../data/', import.meta.url);
const files = readdirSync(dataDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => [f, JSON.parse(readFileSync(new URL(f, dataDir), 'utf8'))]);
const rows = collectFigures(files);

test('collects figures from every data file that shows numbers', () => {
  const seen = new Set(rows.map((r) => r.file));
  for (const f of ['home-stats.json', 'pipeline.json', 'school-access.json', 'before-classroom.json', 'rollback.json', 'college.json', 'workforce.json', 'about.json']) {
    assert.ok(seen.has(f), f);
  }
});

test('the Methods page includes every pipeline share, its stage 1 inputs and the remaining gaps', () => {
  const pipeline = rows.filter((r) => r.file === 'pipeline.json');
  assert.equal(pipeline.length, 100);
  assert.equal(pipeline.filter((r) => r.verified).length, 84);
  assert.ok(pipeline.filter((r) => r.kind === 'placeholder').every((r) => r.value === null));
  // An estimate shows its value and is never counted as verified.
  for (const r of pipeline.filter((x) => x.kind === 'estimate')) {
    assert.equal(r.verified, false, r.id);
    assert.ok(r.value && r.estimate && r.estimate_inputs.length, r.id);
  }
  assert.equal(rows.filter((r) => r.file === 'school-access.json' && r.verified).length, 51);
});

test('a verified row always has a value and a source', () => {
  for (const r of rows.filter((x) => x.verified)) {
    assert.ok(r.value, JSON.stringify(r));
    assert.ok(r.source, JSON.stringify(r));
  }
});

test('seeded pipeline datapoints keep proxy and derived flags', async () => {
  const { buildDatapoints, readDataDir } = await import('../lib/seed-data.js');
  const docs = buildDatapoints(readDataDir((await import('node:url')).fileURLToPath(new URL('..', import.meta.url))));
  const pell = docs.find((d) => d.recordId === 'college-share-2023-income-low-income');
  assert.ok(pell, 'Pell record is seeded');
  assert.match(pell.proxy, /Pell/);
  assert.equal(pell.derived, true);
  const plain = docs.find((d) => d.sourceFile === 'pipeline.json' && d.proxy === null);
  assert.ok(plain, 'records without a proxy store null');
});
