import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  groupKey, recordFor, columns, isUsable, niceMax, stageRows, stageModel, stagePeriods, scaleMax,
  pointsDiff, compareText, stageSources, trackPos, noSource,
} from '../src/pipeline/representation.js';
import { renderStagePanel } from '../src/pipeline/stage-panel.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));

// Test fixture only. These shares are made up to exercise the logic and never ship.
const rec = (group, value, extra = {}) => ({
  id: `${group}-${value}`, group, value, verified: value !== null, display: value === null ? null : `${value}%`,
  source: 'Fixture source', source_short: 'Fixture', url: 'https://example.org/fixture', year: 2024, data_year: '2024', ...extra,
});
const fixture = () => ({
  periods: [{ id: 'before', label: 'Before the rollback' }, { id: 'after', label: 'After the rollback' }],
  dimensions: [
    { id: 'all', groups: [{ id: 'all', label: 'All' }] },
    { id: 'sex', short: 'Sex', groups: [{ id: 'a', label: 'Group A' }, { id: 'b', label: 'Group B' }] },
  ],
  baseline: { n: '00', values: { current: [rec('sex:a', 50), rec('sex:b', 50)] } },
  stages: [
    { id: 'stage-1', n: '01', title: 'One', population: 'People at one', values: { current: [rec('sex:a', 40, { derived: true }), rec('sex:b', 60, { derived: true })] } },
    {
      id: 'stage-2', n: '02', title: 'Two', population: 'People at two',
      values: { current: [rec('sex:a', null), rec('sex:b', 55, { proxy: 'Counts something close instead.' })] },
    },
    {
      id: 'stage-3', n: '03', title: 'Three', population: 'People at three', has_periods: true,
      values: { before: [rec('sex:a', 25, { data_year: 'Fall 2023' }), rec('sex:b', 75, { data_year: 'Fall 2023' })],
        after: [rec('sex:a', 50.004, { data_year: 'Fall 2024' }), rec('sex:b', 49.996, { data_year: 'Fall 2024' })] },
    },
    {
      id: 'stage-4', n: '04', title: 'Four', population: 'People at four', has_periods: true,
      no_source: [{ dimension: 'sex', period: 'after', text: 'No source reports this group type after the change.' }],
      values: { before: [rec('sex:a', 30, { data_year: 'Fall 2023' }), rec('sex:b', 70, { data_year: 'Fall 2023' })],
        after: [rec('sex:a', 30, { data_year: 'Fall 2024', url: 'https://example.org/copied' }), rec('sex:b', 70, { data_year: 'Fall 2024', url: 'https://example.org/copied' })] },
    },
  ],
});

test('each row pairs the stage share with the baseline share and the gap in points', () => {
  const p = fixture();
  const [a, b] = stageRows(p, p.stages[0], 'sex', 'current');
  assert.equal(a.value, 40);
  assert.equal(a.baseValue, 50);
  assert.equal(a.diff, -10);
  assert.equal(a.direction, 'below');
  assert.equal(a.compare, '10 points below its high school share of 50%.');
  assert.equal(b.direction, 'above');
  assert.equal(a.derived, true);
  assert.deepEqual(stageRows(p, p.stages[0], 'all', 'current'), []);
});

test('points differences round to two decimals under one point and one decimal above', () => {
  assert.equal(pointsDiff(14.54, 14.82), -0.28);
  assert.equal(pointsDiff(25.88, 29.65), -3.8);
  assert.equal(pointsDiff(50.004, 50), 0);
  assert.equal(pointsDiff(null, 50), null);
  assert.equal(compareText(0, '50%'), 'Same as its high school share of 50%.');
  assert.equal(compareText(1, '50%'), '1 point above its high school share of 50%.');
  assert.equal(compareText(null, null), 'No high school share to compare with.');
});

test('a missing group is flagged missing and a proxy record keeps its note', () => {
  const p = fixture();
  const [a, b] = stageRows(p, p.stages[1], 'sex', 'current');
  assert.equal(a.missing, true);
  assert.equal(a.value, null);
  assert.equal(b.missing, false);
  assert.equal(b.proxy, 'Counts something close instead.');
  // A proxy measures something other than the baseline, so no gap is drawn or stated.
  assert.equal(b.baseValue, null);
  assert.equal(b.diff, null);
  assert.equal(b.direction, null);
  assert.match(b.compare, /^Not compared with the high school share of 50%/);
  assert.doesNotMatch(b.compare, /points? (below|above)/);
  const m = stageModel(p, p.stages[1], 'sex');
  assert.equal(m.hasMissing, true);
  assert.equal(m.hasProxy, true);
  assert.equal(isUsable(rec('x', null)), false);
});

test('a stage with periods keeps before and after apart, each with its own year', () => {
  const p = fixture();
  assert.deepEqual(stagePeriods(p, p.stages[0]).map((x) => x.id), ['current']);
  const m = stageModel(p, p.stages[2], 'sex');
  assert.deepEqual(m.periods.map((x) => x.id), ['before', 'after']);
  assert.deepEqual(m.periods.map((x) => x.years), [['Fall 2023'], ['Fall 2024']]);
  assert.deepEqual(m.periods.map((x) => x.rows[0].value), [25, 50.004]);
  assert.deepEqual(m.years, ['Fall 2023', 'Fall 2024']);
  assert.equal(stageSources(p.stages[2], 'sex').length, 2);
});

test('the scale is shared by every stage of a group type and rounds up', () => {
  const p = fixture();
  assert.equal(scaleMax(p, 'sex'), 80);
  assert.equal(niceMax([12, 44.3]), 50);
  assert.equal(niceMax([76.53]), 100);
  assert.equal(niceMax([]), 10);
  assert.equal(trackPos(40, 80), 50);
  assert.equal(trackPos(120, 80), 100);
});

test('a group type no source reports is left off that stage and period, with one line', () => {
  const p = fixture();
  const s4 = p.stages[3];
  assert.equal(noSource(s4, 'sex', 'before'), null);
  assert.equal(noSource(s4, 'sex', 'after'), 'No source reports this group type after the change.');
  assert.deepEqual(stageRows(p, s4, 'sex', 'after'), []);
  assert.equal(stageRows(p, s4, 'sex', 'before').length, 2);
  // The copied records are never cited.
  assert.deepEqual(stageSources(s4, 'sex').map((r) => r.url), ['https://example.org/fixture']);
  const m = stageModel(p, s4, 'sex');
  assert.deepEqual(m.periods.map((x) => x.noSource), [null, 'No source reports this group type after the change.']);
  assert.deepEqual(m.years, ['Fall 2023']);
  const html = renderStagePanel(p, s4, 'sex');
  assert.match(html, /<p class="gv-cmp gv-nosource">No source reports this group type after the change\.<\/p>/);
  assert.equal(html.match(/<li class="gv-row /g).length, 2, 'only the fall 2023 rows render');
  assert.doesNotMatch(html, /Fall 2024|copied/);
});

test('one stage panel renders shares, proxies, periods and no connecting line', () => {
  const p = fixture();
  const html = renderStagePanel(p, 'stage-2', 'sex');
  assert.match(html, /People at two/);
  // A group with no record is left out, never shown as a gap or a placeholder.
  assert.doesNotMatch(html, /Group A/);
  assert.doesNotMatch(html, /Placeholder data|No figure/);
  assert.match(html, /Proxy<\/span> Counts something close instead\./);
  assert.match(html, /<b>55%<\/b>/);
  assert.match(html, /Not compared with the high school share of 50%/);
  assert.doesNotMatch(html, /<path|<line|<polyline/);

  const periods = renderStagePanel(p, '03', 'sex', { headingLevel: 2, idPrefix: 'walk' });
  assert.match(periods, /<h2 class="gv-title" id="walk-stage-3-sex-title">Three<\/h2>/);
  assert.match(periods, /<h3 class="gv-period">Before the rollback <span>Fall 2023<\/span>/);
  assert.match(periods, /After the rollback <span>Fall 2024<\/span>/);
  assert.doesNotMatch(periods, /Placeholder data/);

  assert.match(renderStagePanel(p, p.stages[0], 'sex'), /gv-dot is-derived/);
  assert.equal(renderStagePanel(p, 'stage-9', 'sex'), '');
});

test('the shipped stages each render a panel with their population', () => {
  const data = load('pipeline');
  for (const stage of data.stages) {
    for (const dim of ['race', 'gender', 'income']) {
      const html = renderStagePanel(data, stage, dim);
      assert.ok(html.includes(stage.population.replace(/&/g, '&amp;').replace(/'/g, '&#39;')), `${stage.n} ${dim} population`);
      assert.doesNotMatch(html, /undefined|NaN/, `${stage.n} ${dim}`);
    }
  }
});

test('the shipped pipeline.json has a record for every group at every column, unless no source reports it', () => {
  const data = load('pipeline');
  assert.equal(data.stages.length, 6);
  assert.equal(groupKey('race', 'black'), 'race:black');
  const keys = data.dimensions.filter((d) => d.id !== 'all').flatMap((d) => d.groups.map((g) => groupKey(d.id, g.id)));
  for (const column of columns(data)) {
    for (const period of column.has_periods ? ['before', 'after'] : ['current']) {
      for (const key of keys) {
        const r = recordFor(column, key, period);
        if (noSource(column, key.split(':')[0], period)) {
          // A group type no source reports has no record at all, so nothing can copy another figure.
          assert.equal(r, null, `${column.n} ${period} ${key} is left out`);
          continue;
        }
        assert.ok(r, `${column.n} ${period} ${key} exists`);
        for (const field of ['source', 'year', 'url', 'verified']) assert.ok(field in r, `${r.id} has ${field}`);
        if (r.verified) {
          assert.equal(typeof r.value, 'number', r.id);
          assert.ok(r.source && r.url && typeof r.year === 'number', `${r.id} is sourced`);
          assert.equal(r.unit, 'percent of stage population', r.id);
        } else if (typeof r.estimate === 'string') {
          // An estimate: a computed number with its published inputs, never marked verified.
          assert.equal(typeof r.value, 'number', r.id);
          assert.ok(r.estimate_inputs?.length && r.estimate_inputs.every((i) => i.url && i.source && typeof i.value === 'number'), `${r.id} cites its inputs`);
        } else assert.fail(`${r.id} is neither verified nor an estimate`);
      }
    }
  }
  assert.deepEqual(data.stages.filter((s) => s.has_periods).map((s) => s.n), ['04']);
  // Only stage 4 fall 2024 income has no source today, and its line is short.
  const none = columns(data).flatMap((c) => (c.no_source ?? []).map((e) => `${c.n} ${e.dimension} ${e.period ?? 'all'}`));
  assert.deepEqual(none, ['04 income after']);
  for (const c of columns(data)) for (const e of c.no_source ?? []) assert.ok(e.text.length < 140 && !/—/.test(e.text), e.text);
});

test('no figure equals another by construction: no flag, no carry-forward, no reused input', () => {
  const data = load('pipeline');
  const text = JSON.stringify(data);
  assert.doesNotMatch(text, /no_difference_assumed/);
  assert.doesNotMatch(text, /carries forward|carried forward|reuses the stage|by construction/i);
  // Stage 4 fall 2024 never repeats fall 2023 for income, and stage 6 never repeats stage 5.
  const s4 = data.stages[3];
  assert.equal(s4.values.after.filter((r) => r.group.startsWith('income:')).length, 0);
  const s5low = recordFor(data.stages[4], 'income:low-income', 'current');
  const s6low = recordFor(data.stages[5], 'income:low-income', 'current');
  assert.notEqual(s6low.url, s5low.url);
});

test('every fully verified column is a set of shares of one population, never a chained product', () => {
  const data = load('pipeline');
  for (const column of columns(data)) {
    for (const records of Object.values(column.values)) {
      for (const dim of ['race', 'gender', 'income']) {
        const set = records.filter((r) => r.group.startsWith(`${dim}:`));
        if (!set.length || !set.every((r) => isUsable(r) && r.verified === true)) continue;
        const total = set.reduce((sum, r) => sum + r.value, 0);
        assert.ok(Math.abs(total - 100) < 0.1, `${column.n} ${dim} sums to ${total}`);
      }
    }
  }
});

test('stage points match their own source files', () => {
  const data = load('pipeline');
  const crdc = load('cs-enrollment').charts.find((c) => c.id === 'crdc-us').records;
  const total = crdc.reduce((s, r) => s + r.value, 0);
  const black = crdc.filter((r) => r.id.startsWith('crdc-cs-us-bl-')).reduce((s, r) => s + r.value, 0);
  assert.equal(recordFor(data.stages[1], 'race:black', 'after').value, Math.round((10000 * black) / total) / 100);
  assert.equal(recordFor(data.stages[4], 'gender:female', 'after').value,
    load('workforce').charts.find((c) => c.id === 'cs-degrees').records.find((r) => r.id === 'cs-deg-women').value);
  assert.notEqual(recordFor(data.stages[3], 'race:black', 'before').value, recordFor(data.stages[3], 'race:black', 'after').value);
});

test('derived points are flagged and stage 1 keeps the published access rates', () => {
  const data = load('pipeline');
  const s1 = data.stages[0];
  assert.ok(s1.values.current.filter((r) => r.group.startsWith('race:')).every((r) => r.derived === true));
  assert.equal(s1.inputs.find((r) => r.group === 'race:black').value, 80);
  const nhpi = recordFor(data.stages[5], 'race:pacific-islander', 'after');
  assert.equal(nhpi.verified, true);
  assert.equal(nhpi.derived, true);
});

const share = (part, whole) => Math.round((10000 * part) / whole) / 100;

test('stage 06 shares recompute from NSF 25-322 Table 2-1 and income from the NSCG 2023 microdata counts', () => {
  const data = load('pipeline');
  const s6 = data.stages[5];
  assert.equal(recordFor(s6, 'race:hispanic', 'current').value, share(425000, 4573000));
  assert.equal(recordFor(s6, 'gender:female', 'current').value, share(1214000, 4573000));
  // Weighted first-generation and continuing-generation computer and mathematical scientists.
  const low = recordFor(s6, 'income:low-income', 'current');
  const not = recordFor(s6, 'income:not-low-income', 'current');
  assert.equal(low.value, share(1613461, 1613461 + 2889517));
  assert.equal(not.value, share(2889517, 1613461 + 2889517));
  assert.equal(low.value, 35.83);
  for (const r of [low, not]) {
    assert.equal(r.verified, true);
    assert.equal(r.derived, true);
    assert.match(r.proxy, /bachelor/);
    assert.ok(!('estimate' in r));
    assert.match(r.notes, /1,613,461 \+ 2,889,517 = 4,502,978/);
  }
});

test('stage 01 sex and income shares recompute from the 2023-24 CRDC and CCD counts', () => {
  const data = load('pipeline');
  const s1 = data.stages[0];
  const girls = 4951502; const boys = 5224277;
  assert.equal(recordFor(s1, 'gender:female', 'current').value, share(girls, girls + boys));
  assert.equal(recordFor(s1, 'gender:male', 'current').value, share(boys, girls + boys));
  assert.equal(recordFor(s1, 'gender:female', 'current').value, 48.66);
  const rate = (g) => s1.inputs.find((r) => r.group === g).value;
  assert.equal(rate('gender:female'), share(girls, 6385371));
  assert.equal(rate('gender:male'), share(boys, 6731089));
  const members = 9021141; const lunch = 4486076;
  assert.equal(recordFor(s1, 'income:low-income', 'current').value, share(lunch, members));
  assert.equal(recordFor(s1, 'income:not-low-income', 'current').value, share(members - lunch, members));
  assert.equal(rate('income:low-income'), share(lunch, lunch + 1445193));
  assert.equal(rate('income:not-low-income'), share(members - lunch, members + 2489340 - lunch - 1445193));
  for (const r of [...s1.values.current, ...s1.inputs].filter((x) => !x.group.startsWith('race:') && x.group !== 'all')) {
    assert.equal(r.verified, true, r.id);
    assert.equal(r.derived, true, r.id);
    assert.ok(!('estimate' in r), r.id);
    assert.equal(typeof r.proxy === 'string', r.group.startsWith('income:'), `${r.id}: only lunch eligibility is a proxy`);
  }
});

test('the headline fills from verified records and falls back to the placeholder', async () => {
  const { pipelineHeadline } = await import('../lib/render.js');
  const data = load('pipeline');
  const html = pipelineHeadline(data);
  assert.match(html, /48\.52%.*23\.47%/);
  assert.doesNotMatch(html, /Placeholder/);
  data.stages[4].values.current.find((r) => r.id === 'degree-share-gender-female').verified = false;
  assert.match(pipelineHeadline(data), /Placeholder/);
});

test('the table version shows proxy notes and the no-source line', async () => {
  const { representationTable } = await import('../lib/render.js');
  const p = fixture();
  p.dimensions[1].label = 'Sex';
  const html = representationTable(p);
  assert.match(html, /55%†/);
  assert.match(html, /Proxy\. Counts something close instead\./);
  // Stage 4 after: both groups say "No source" with the line, and the copied 30% never shows there.
  assert.equal(html.match(/No source<span class="pl-src">No source reports this group type after the change\.<\/span>/g).length, 2);
  assert.doesNotMatch(html, /copied/);
});

