import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  dotCounts, peopleText, headlineCount, barriersFor, stageCardModel, normalizeSelection, rowKind, showsComparison,
} from '../src/pipeline/cards.js';
import { renderStageCard, pipelineView } from '../src/pipeline/stage-card.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const sum = (a) => a.reduce((x, y) => x + y, 0);

// Test fixture only. These shares are made up to exercise the logic and never ship.
const rec = (group, value, extra = {}) => ({
  id: `${group}-${value}`, group, value, verified: true, display: `${value}%`,
  source: 'Fixture source', source_short: 'Fixture', url: 'https://example.org/fixture', year: 2024, data_year: '2024', ...extra,
});
const est = (group, value, extra = {}) => rec(group, value, { verified: false, estimate: 'Assumes the fixture.', ...extra });
const fixture = () => ({
  periods: [{ id: 'before', label: 'Before' }, { id: 'after', label: 'After' }],
  dimensions: [
    { id: 'all', groups: [{ id: 'all', label: 'All' }] },
    { id: 'race', short: 'Race', label: 'Race', groups: [{ id: 'a', label: 'Group A' }, { id: 'black', label: 'Group B' }, { id: 'c', label: 'Group C' }] },
    { id: 'income', short: 'Income', label: 'Income', groups: [{ id: 'low-income', label: 'Low' }, { id: 'not-low-income', label: 'Not low' }] },
  ],
  baseline: { n: '00', values: { current: [rec('race:a', 33.4), rec('race:black', 33.3), rec('race:c', 33.3), rec('income:low-income', 50), rec('income:not-low-income', 50)] } },
  stages: [
    { id: 'stage-1', n: '01', title: 'One', population: 'People at one',
      values: { current: [rec('race:a', 60.6), rec('race:black', 5.84), rec('race:c', 33.56), est('income:low-income', 40), est('income:not-low-income', 60)] } },
    // Income at stage 2 has no source. The copied records stay in the fixture to prove nothing reads them.
    { id: 'stage-2', n: '02', title: 'Two', population: 'People at two',
      no_source: [{ dimension: 'income', text: 'No source reports family income here.' }],
      values: { current: [rec('race:a', 50), rec('race:black', 20, { proxy: 'Counts something close.' }), rec('race:c', 30),
        est('income:low-income', 50, { url: 'https://example.org/copied' }), est('income:not-low-income', 50, { url: 'https://example.org/copied' })] } },
    { id: 'stage-3', n: '03', title: 'Three', population: 'People at three', has_periods: true,
      no_source: [{ dimension: 'income', period: 'after', text: 'No source reports income after yet.' }],
      values: { before: [rec('race:a', 70), rec('race:black', 10), rec('race:c', 20), rec('income:low-income', 30), rec('income:not-low-income', 70)],
        after: [rec('race:a', 75), rec('race:black', 5), rec('race:c', 20), rec('income:low-income', 30, { url: 'https://example.org/copied' }), rec('income:not-low-income', 70, { url: 'https://example.org/copied' })] } },
  ],
});
const barriers = {
  intro: 'Fixture.',
  categories: [
    { id: 'race', label: 'Race', dimension: 'race', summary: 'x', barriers: [
      { id: 'b1', title: 'First', sentence: 'One.', in_school: 'x', stages: ['02', '03'], readings: [{ reading_id: null, cite: 'Author (2000)', pages: 'pp. 1-2', apa: 'x' }], studies: [] },
      { id: 'b2', title: 'Second', sentence: 'Two.', in_school: 'x', stages: ['03'], readings: [], studies: [{ cite: 'Study (2020)', apa: 'x', url: 'https://doi.org/10.0/x' }] },
      { id: 'b3', title: 'Third', sentence: 'Three.', in_school: 'x', stages: ['01', '03'], readings: [], studies: [] },
      { id: 'b4', title: 'Fourth', sentence: 'Four.', in_school: 'x', stages: ['06'], readings: [], studies: [] },
    ] },
    { id: 'income', label: 'Income', dimension: 'income', summary: 'x', barriers: [] },
  ],
};

test('dot counts always add up to 100 with largest-remainder rounding', () => {
  assert.deepEqual(dotCounts([33.4, 33.3, 33.3]), [34, 33, 33]);
  assert.deepEqual(dotCounts([60.6, 5.84, 33.56]), [61, 6, 33]);
  assert.deepEqual(dotCounts([0.36, 0.91, 5.54, 14.82, 29.65, 44.32, 4.41]), [0, 1, 6, 15, 30, 44, 4]);
  for (const shares of [[12.5, 12.5, 75], [99.99, 0.01], [1, 1, 1], [50.004, 49.996], [0.2, 0.2, 0.2, 99.4]]) {
    assert.equal(sum(dotCounts(shares)), 100, String(shares));
  }
  assert.deepEqual(dotCounts([1, 1, 1]), [34, 33, 33], 'ties go to the earlier group');
  assert.deepEqual(dotCounts([0, 0]), [0, 0]);
});

test('every real stage and group type fills exactly 100 dots', () => {
  const p = load('pipeline');
  for (const stage of p.stages) {
    for (const dim of ['race', 'gender', 'income']) {
      const m = stageCardModel(p, stage, { dimension: dim }, null);
      for (const period of m.periods) if (period.grid) assert.equal(sum(period.grid.map((g) => g.count)), 100, `${stage.id} ${dim}`);
    }
  }
});

test('the headline rounds to whole people and matches the dots', () => {
  const p = fixture();
  const m = stageCardModel(p, p.stages[0], { dimension: 'race', group: 'black' }, null);
  const period = m.periods[0];
  assert.equal(period.count, 6);
  assert.equal(period.grid.find((g) => g.key === 'race:black').count, 6);
  assert.equal(period.baseCount, 33, 'high school number uses the same rounding over the baseline');
  assert.equal(peopleText(0, 0.36), 'Fewer than 1');
  assert.equal(peopleText(0, 0), '0');
  assert.equal(headlineCount(14.82, null, 'x'), 15);
});

test('the high school number appears only beside a verified figure', () => {
  const p = fixture();
  const verified = stageCardModel(p, p.stages[0], { dimension: 'race', group: 'black' }, null).periods[0];
  assert.equal(verified.kind, 'verified');
  assert.equal(verified.compare, true);
  assert.equal(verified.reason, null);

  const estimate = stageCardModel(p, p.stages[0], { dimension: 'income', group: 'low-income' }, null).periods[0];
  assert.equal(estimate.kind, 'estimate');
  assert.equal(estimate.compare, false);
  assert.equal(estimate.baseCount, null);
  assert.match(estimate.reason, /estimate/);

  const proxy = stageCardModel(p, p.stages[1], { dimension: 'race', group: 'black' }, null).periods[0];
  assert.equal(proxy.kind, 'proxy');
  assert.equal(proxy.compare, false);
  assert.match(proxy.reason, /something close/);
});

test('a group type no source reports shows one line, no number, no dots and no source', () => {
  const p = fixture();
  const m = stageCardModel(p, p.stages[1], { dimension: 'income', group: 'low-income' }, null);
  const period = m.periods[0];
  assert.equal(period.kind, 'no-source');
  assert.equal(period.count, null);
  assert.equal(period.grid, null);
  assert.equal(period.compare, false);
  assert.deepEqual(m.sources, []);
  for (const group of ['low-income', 'not-low-income']) {
    const html = renderStageCard(p, p.stages[1], { dimension: 'income', group }, null);
    assert.match(html, /<p class="pc-none">No source reports family income here\.<\/p>/);
    assert.doesNotMatch(html, /pc-dots|of every 100|Estimate|copied|50%/);
  }
});

test('a period no source reports shows its line while the other period keeps its dots', () => {
  const p = fixture();
  const m = stageCardModel(p, p.stages[2], { dimension: 'income', group: 'low-income' }, null);
  assert.deepEqual(m.periods.map((x) => x.kind), ['verified', 'no-source']);
  assert.equal(m.periods[1].grid, null);
  assert.equal(m.sources.some((r) => r.url.includes('copied')), false);
  const html = renderStageCard(p, p.stages[2], { dimension: 'income', group: 'low-income' }, null);
  assert.equal(html.match(/pc-dots"/g).length, 1);
  assert.match(html, /No source reports income after yet\./);
  assert.doesNotMatch(html, /copied/);
});

test('real data: a removed group never renders on a card, a panel, the table or a dot grid', async () => {
  const { renderStagePanel } = await import('../src/pipeline/stage-panel.js');
  const { representationTable } = await import('../lib/render.js');
  const p = load('pipeline');
  const s4 = p.stages.find((s) => s.n === '04');
  const line = s4.no_source.find((e) => e.dimension === 'income' && e.period === 'after').text;
  for (const group of ['low-income', 'not-low-income']) {
    const m = stageCardModel(p, s4, { dimension: 'income', group }, null);
    assert.deepEqual(m.periods.map((x) => x.kind), ['proxy', 'no-source']);
    const html = renderStageCard(p, s4, { dimension: 'income', group }, null);
    assert.equal((html.match(/pc-dots"/g) ?? []).length, 1, 'dots for fall 2023 only');
    assert.ok(html.includes(line));
  }
  const panel = renderStagePanel(p, s4, 'income');
  assert.equal(panel.match(/<li class="gv-row /g).length, 2, 'two fall 2023 rows, none for fall 2024');
  assert.ok(panel.includes(line));
  const table = representationTable(p);
  assert.equal(table.split(line).length - 1, 2, 'one short line per income group in the table');
  assert.doesNotMatch(table, /No difference assumed/);
});

test('barriers attach to a stage by its stages list, most affected first, at most two', () => {
  assert.deepEqual(barriersFor(barriers, 'race', '03').map((b) => b.id), ['b2', 'b1']);
  assert.deepEqual(barriersFor(barriers, 'race', '01').map((b) => b.id), ['b3']);
  assert.deepEqual(barriersFor(barriers, 'race', 6).map((b) => b.id), ['b4']);
  assert.deepEqual(barriersFor(barriers, 'race', '05'), []);
  assert.deepEqual(barriersFor(barriers, 'income', '01'), []);
  assert.deepEqual(barriersFor(null, 'race', '01'), [], 'no barriers file, no barriers');
});

test('cards show barriers when the file is there and nothing when it is not', () => {
  const p = fixture();
  const sel = { dimension: 'race', group: 'black' };
  const withB = renderStageCard(p, p.stages[2], sel, barriers);
  assert.match(withB, /What gets in the way/);
  assert.match(withB, /From class<\/span> Author \(2000\), pp\. 1-2/);
  const without = renderStageCard(p, p.stages[2], sel, null);
  assert.doesNotMatch(without, /What gets in the way/);
  assert.doesNotMatch(without, /coming soon/i);
});

test('stages with two periods get one figure per period and no connecting line', () => {
  const p = fixture();
  const m = stageCardModel(p, p.stages[2], { dimension: 'race', group: 'black' }, null);
  assert.deepEqual(m.periods.map((x) => x.count), [10, 5]);
  const html = renderStageCard(p, p.stages[2], { dimension: 'race', group: 'black' }, null);
  assert.equal(html.match(/pc-dots"/g).length, 2);
});

test('selections fall back to a real group type and group', () => {
  const p = fixture();
  assert.deepEqual(normalizeSelection(p, null), { dimension: 'race', group: 'black' });
  assert.deepEqual(normalizeSelection(p, { dimension: 'income', group: 'nope' }), { dimension: 'income', group: 'low-income' });
  assert.deepEqual(normalizeSelection(p, { dimension: 'all' }), { dimension: 'race', group: 'black' });
});

test('real data: estimates and proxies are never compared, and every card cites a source', () => {
  const p = load('pipeline');
  for (const stage of p.stages) {
    for (const dim of p.dimensions.filter((d) => d.id !== 'all')) {
      for (const g of dim.groups) {
        const m = stageCardModel(p, stage, { dimension: dim.id, group: g.id }, null);
        for (const period of m.periods) {
          if (period.kind === 'estimate' || period.kind === 'proxy') assert.equal(period.compare, false, `${stage.id} ${g.id}`);
          if (period.compare) assert.equal(showsComparison(period.row), true);
        }
        if (m.periods.some((x) => x.kind !== 'no-source')) assert.ok(m.sources.length, `${stage.id} ${dim.id}:${g.id} has a source`);
      }
    }
  }
});

test('the home block is six slides in a carousel with hidden controls for no-JS readers', () => {
  const html = pipelineView(load('pipeline'), null);
  assert.match(html, /data-slides="" aria-roledescription="carousel"/);
  assert.equal(html.match(/aria-roledescription="slide"/g).length, 6);
  assert.match(html, /data-pc-controls="" hidden=""/);
  assert.equal(html.match(/<h3 /g).length, 6, 'one h3 per card under the section h2');
});

test('legends explain the Estimate badge only when some stage shows an estimate', async () => {
  const { gapPanels } = await import('../src/walkthrough/gap-panels.js');
  const real = load('pipeline');
  assert.doesNotMatch(pipelineView(real, null), /badge-est/);
  assert.doesNotMatch(gapPanels(real, 1), /badge-est/);
  const withEstimate = fixture();
  assert.match(pipelineView(withEstimate, null), /badge-est">Estimate<\/span><span>Calculated/);
});
