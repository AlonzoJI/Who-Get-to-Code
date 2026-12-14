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
  assert.equal(pipeline.filter((r) => r.verified).length, 88);
  assert.ok(pipeline.filter((r) => r.kind === 'placeholder').every((r) => r.value === null));
  // An estimate shows its value and is never counted as verified.
  for (const r of pipeline.filter((x) => x.kind === 'estimate')) {
    assert.equal(r.verified, false, r.id);
    assert.ok(r.value && r.estimate && r.estimate_inputs.length, r.id);
  }
  assert.equal(rows.filter((r) => r.file === 'school-access.json' && r.verified).length, 51);
});

test('stage 5 income is the Taulbee Pell proxy, not an ever-received estimate', async () => {
  const { readFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../data/pipeline.json', import.meta.url), 'utf8'));
  const stage = data.stages.find((s) => s.n === '05');
  const low = stage.values.current.find((r) => r.group === 'income:low-income');
  const not = stage.values.current.find((r) => r.group === 'income:not-low-income');
  assert.equal(low.value, Number(((27591 / 109290) * 100).toFixed(2)));
  assert.equal(not.value, Number((((109290 - 27591) / 109290) * 100).toFixed(2)));
  assert.equal(low.value + not.value, 100);
  for (const r of [low, not]) {
    assert.equal(r.verified, true);
    assert.match(r.proxy, /Pell/);
    assert.ok(!('estimate' in r), 'a proxy is one kind, not two');
    assert.match(r.notes, /one academic year/);
    assert.equal(rows.find((x) => x.id === r.id).kind, 'proxy');
  }
  assert.ok(stage.datasets.every((d) => data.datasets[d]), 'every stage dataset is defined');
});

test('stage 1 gender shares and access rates say no difference is assumed', async () => {
  const { readFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../data/pipeline.json', import.meta.url), 'utf8'));
  const stage = data.stages.find((s) => s.n === '01');
  const gender = [...stage.values.current, ...stage.inputs].filter((r) => r.group.startsWith('gender:'));
  assert.equal(gender.length, 4);
  for (const r of gender) {
    assert.equal(r.no_difference_assumed, true, r.id);
    assert.equal(r.verified, false, r.id);
    assert.match(r.estimate, /same rate/, r.id);
  }
  const shares = stage.values.current.filter((r) => r.group.startsWith('gender:'));
  const base = data.baseline.values.current.filter((r) => r.group.startsWith('gender:'));
  for (const r of shares) assert.equal(r.value, base.find((b) => b.group === r.group).value, 'equals the baseline by assumption');
  for (const r of [...stage.values.current, ...stage.inputs].filter((x) => !x.group.startsWith('gender:'))) {
    assert.ok(!r.no_difference_assumed, r.id);
  }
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
