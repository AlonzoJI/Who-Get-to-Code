// The estimate and hidden kinds (data rule of Dec 13, 2026), end to end on fixtures.
// Every number here is made up to exercise the code and never ships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figureKind, isShownNumber } from '../lib/figure-kind.js';
import { stageRows, stageModel, isUsable } from '../src/pipeline/representation.js';
import { renderStagePanel } from '../src/pipeline/stage-panel.js';
import {
  statGrid, statTile, barChart, debateCard, representationTable, collectFigures, figureTable,
  figureSummary, estimatesList, rowsFromDatapoints, chartCitations, pipelineSource, pipelineHeadline,
} from '../lib/render.js';
import { rollbackTimeline } from '../lib/render-decks.js';
import { authorWritingSpots, classifyData, pagePlaceholders, placeholderReport } from '../lib/placeholders.js';
import { buildDatapoints } from '../lib/seed-data.js';

const INPUTS = [
  { label: 'Fixture input A', value: 40, source: 'Fixture Survey', url: 'https://example.org/a', year: 2024 },
  { label: 'Fixture input B', value: 0.5, source: 'Fixture Report', url: 'https://example.org/b', year: 2023 },
];
const SENTENCE = 'Input A times input B, assuming the group splits the same way as all students.';

const rec = (group, value, extra = {}) => ({
  id: `${group.replace(':', '-')}-${value}`, metric: 'Share of fixture people', group, value, unit: 'percent of stage population',
  verified: value !== null, display: value === null ? null : `${value}%`,
  source: 'Fixture source', source_short: 'Fixture', url: 'https://example.org/fixture', year: 2024, data_year: '2024', ...extra,
});
const est = (group, value) => rec(group, value, { id: `est-${group.replace(':', '-')}`, verified: false, estimate: SENTENCE, estimate_inputs: INPUTS });

const pipelineFixture = () => ({
  periods: [],
  datasets: { fx: { name: 'Fixture dataset', publisher: 'Fixture', url: 'https://example.org/fixture' } },
  dimensions: [
    { id: 'all', groups: [{ id: 'all', label: 'All' }] },
    { id: 'sex', label: 'Sex', short: 'Sex', groups: [{ id: 'a', label: 'Group A' }, { id: 'b', label: 'Group B' }, { id: 'c', label: 'Group C' }] },
  ],
  baseline: { id: 'baseline', n: '00', short: 'All', population: 'All', datasets: ['fx'], values: { current: [rec('sex:a', 50), rec('sex:b', 30), rec('sex:c', 20)] } },
  stages: [{
    id: 'stage-1', n: '01', short: 'One', title: 'One', population: 'People at one', datasets: ['fx'],
    values: { current: [est('sex:a', 20), rec('sex:b', 25), { ...rec('sex:c', null), verified: false }] },
  }],
});

test('figureKind tells verified, proxy, estimate, placeholder and hidden apart', () => {
  assert.equal(figureKind(rec('x', 5)), 'verified');
  assert.equal(figureKind(rec('x', 5, { proxy: 'Counts something close.' })), 'proxy');
  assert.equal(figureKind(est('x', 5)), 'estimate');
  assert.equal(figureKind(rec('x', null)), 'placeholder');
  assert.equal(figureKind({ ...rec('x', 5), verified: false }), 'placeholder');
  assert.equal(figureKind({ ...est('x', 5), value: null }), 'placeholder');
  assert.equal(figureKind({ ...rec('x', null), hidden: true }), 'hidden');
  // text findings with no value key
  assert.equal(figureKind({ text: 'A finding.', verified: false, estimate: SENTENCE, source: {} }), 'estimate');
  assert.equal(isShownNumber(est('x', 5)), true);
  assert.equal(isShownNumber({ ...rec('x', 5), verified: false }), false);
});

test('an estimate row is usable, shows its value and badge, and gets no gap', () => {
  const p = pipelineFixture();
  const [a, b, c] = stageRows(p, p.stages[0], 'sex', 'current');
  assert.equal(isUsable(a.record), true);
  assert.equal(a.missing, false);
  assert.equal(a.value, 20);
  assert.equal(a.display, '20%');
  assert.equal(a.estimate, SENTENCE);
  assert.equal(a.estimateInputs.length, 2);
  assert.equal(a.baseValue, null);
  assert.equal(a.diff, null);
  assert.equal(a.direction, null);
  assert.match(a.compare, /^Not compared with the high school share of 50%, because this figure is an estimate/);
  assert.doesNotMatch(a.compare, /points? (below|above)/);
  // a verified row beside it still gets its gap
  assert.equal(b.diff, -5);
  // an unverified row without an estimate is not usable
  assert.equal(c.missing, true);
  assert.equal(stageModel(p, p.stages[0], 'sex').hasEstimate, true);

  const html = renderStagePanel(p, 'stage-1', 'sex');
  const rowA = html.slice(html.indexOf('Group A'), html.indexOf('Group B'));
  assert.match(rowA, /<span class="badge-est">Estimate<\/span>/);
  assert.match(rowA, /<b>20%<\/b>/);
  assert.match(rowA, /class="gv-est"/);
  assert.ok(rowA.includes(SENTENCE));
  assert.match(rowA, /href="sources\.html#est-est-sex-a"/);
  assert.doesNotMatch(rowA, /gv-gap|gv-base|points below|Placeholder data/);
  // and the panel leaves it out instead of showing a placeholder
  assert.doesNotMatch(html, /Group C|Placeholder data/);
});

test('the pipeline table and source line mark estimates and never state a headline from one', () => {
  const p = pipelineFixture();
  const table = representationTable(p);
  assert.match(table, /20%‡/);
  assert.match(table, /badge-est/);
  assert.ok(table.includes(SENTENCE));
  const src = pipelineSource(p);
  assert.match(src, /Of 6 figures, 4 verified, 1 estimate and 1 still missing\./);
  assert.match(src, /badge-est/);
  p.headline = { verified: true, text: 'A is {est-sex-a}.', records: ['est-sex-a'] };
  assert.match(pipelineHeadline(p), /Placeholder/);
});

test('stat tiles: hidden tiles render nothing, an estimate tile carries the badge and its sentence', () => {
  const hidden = { ...rec('Chapter', null), id: 'chapter-members', hidden: true, verified: false };
  assert.equal(statTile(hidden), '');
  assert.equal(statGrid([hidden, { ...hidden, id: 'eboard' }], 'Key figures'), '');
  const grid = statGrid([hidden, rec('All', 12), est('all', 7)], 'Key figures');
  assert.equal((grid.match(/class="cell stat/g) ?? []).length, 2);
  assert.doesNotMatch(grid, /chapter-members/);
  const tile = statTile(est('all', 7));
  assert.match(tile, /data-kind="estimate"/);
  assert.match(tile, /<span class="badge-est">Estimate<\/span>/);
  assert.ok(tile.includes(SENTENCE));
  assert.doesNotMatch(tile, /Placeholder data/);
  assert.match(statTile({ ...rec('x', null), verified: false }), /Placeholder data/);
});

test('bar charts draw an estimate bar with its badge and sentence and state no gap against it', () => {
  const chart = { id: 'fx', title: 'Fixture', measure: 'Share', annotate: 'gap', records: [est('Group A', 30), rec('Group B', 50)] };
  const html = barChart(chart);
  assert.match(html, /<tr class="is-estimate" data-record="est-Group A" data-kind="estimate"/);
  assert.match(html, /bc-bar" style="width:30\.00%"/);
  assert.match(html, /<span class="badge-est">Estimate<\/span><\/th>/);
  assert.ok(html.includes(`Group A. ${SENTENCE}`));
  assert.doesNotMatch(html, /Gap:|Placeholder data/);
  assert.match(barChart({ ...chart, records: [rec('A', 30), rec('B', 50)] }), /Gap: 20 percentage points/);
  const cites = chartCitations({ charts: [chart], stats: [{ ...rec('Hidden', null), hidden: true }] });
  assert.ok(cites.includes(SENTENCE));
  assert.match(cites, /href="https:\/\/example\.org\/a"/);
  assert.doesNotMatch(cites, /Hidden/);
});

test('a debate slot fills from an estimate, marked as one', () => {
  const data = {
    stats: [est('all', 7), rec('all', 12, { id: 'plain' })],
    debate: {
      supporters: { label: 'Supporters', quote: 'Q', who: 'W', source: { url: 'https://example.org/s', cite: 'S', year: 2024 } },
      outcome: { label: 'Outcome', text: 'It was {est-all} and {plain}.', records: ['est-all', 'plain'] },
    },
  };
  const html = debateCard(data);
  assert.match(html, /It was 7% \(estimate\) and 12%\./);
  assert.match(html, /class="est-note"><span class="badge-est">Estimate<\/span>/);
  assert.doesNotMatch(html, /Placeholder data/);
});

test('a rollback outcome that is an estimate shows the Estimate badge, not the placeholder', () => {
  const data = {
    axis: { start: '2023-01-01', end: '2026-12-31' },
    arenas: [{ id: 'law', label: 'Law' }],
    events: [{
      id: 'ev1', date: '2024-05-01', date_label: 'May 2024', arena: 'law', title: 'Fixture event', happened: ['x'], stages: [1], affects: 'y', sources: [],
      supporters: { who: 'Someone', source: { url: 'https://example.org/s', cite: 'S', year: 2024 } },
      outcome: { text: 'About 40 colleges changed.', verified: false, estimate: SENTENCE, estimate_inputs: INPUTS, source: { url: 'https://example.org/a', cite: 'A', year: 2024 } },
    }],
  };
  const html = rollbackTimeline(data, { stages: [{ n: '01', short: 'One', file: 'stage-1-offers.html' }] });
  assert.match(html, /badge-est/);
  assert.match(html, /href="sources\.html#est-ev1-outcome"/);
  assert.doesNotMatch(html, /Placeholder data/);
});

const dataFiles = () => [
  ['pipeline.json', pipelineFixture()],
  ['about.json', { stats: [{ ...rec('Chapter', null), id: 'chapter-members', metric: 'Chapter members', verified: false, hidden: true }], other: { text: 'x' } }],
  ['rollback.json', { events: [{ id: 'ev1', title: 'Fixture event', outcome: { text: 'About 40.', verified: false, estimate: SENTENCE, estimate_inputs: INPUTS, source: { cite: 'A', url: 'https://example.org/a', year: 2024 } } }] }],
  ['workforce.json', { charts: [{ id: 'w', records: [rec('Group A', 10, { proxy: 'Counts close people.' })] }] }],
  ['readings.json', [{ id: 'r1', placeholder: 'Add one sentence.' }]],
  ['bibliography.json', { entries: [] }],
];

test('the Methods page counts kinds, shows a Kind column and lists every estimate with its inputs', () => {
  const rows = collectFigures(dataFiles());
  const kinds = Object.fromEntries(['verified', 'proxy', 'estimate', 'placeholder'].map((k) => [k, rows.filter((r) => r.kind === k).length]));
  assert.deepEqual(kinds, { verified: 4, proxy: 1, estimate: 2, placeholder: 1 });
  assert.ok(!rows.some((r) => r.figure.startsWith('Chapter members')), 'hidden records are left out');
  const estimate = rows.find((r) => r.id === 'est-sex-a');
  assert.equal(estimate.verified, false);
  assert.equal(estimate.value, '20%');
  assert.equal(rows.find((r) => r.kind === 'estimate' && r.file === 'rollback.json').id, 'ev1-outcome');

  const table = figureTable(rows);
  assert.match(table, /<th scope="col">Kind<\/th>/);
  assert.match(table, /fig-ok">Verified</);
  assert.match(table, /fig-ok">Proxy</);
  assert.match(table, /badge-est">Estimate<\/span> <a class="fig-est-link" href="#est-est-sex-a">/);
  assert.match(table, /4 verified · 1 estimate · 1 placeholder/);

  const summary = figureSummary(rows);
  assert.match(summary, /data-placeholders="1" data-estimates="2"/);
  assert.match(summary, /<p class="v">5<\/p><p class="cap">published figures checked/);

  const list = estimatesList(rows);
  assert.equal((list.match(/class="est-item"/g) ?? []).length, 2);
  assert.match(list, /id="est-est-sex-a"/);
  assert.match(list, /id="est-ev1-outcome"/);
  assert.ok(list.includes(SENTENCE));
  assert.match(list, /Fixture input A: <b>40<\/b>\. <a href="https:\/\/example\.org\/a"[^>]*>Fixture Survey<\/a>, 2024\./);
  assert.match(estimatesList([]), /no estimates on the site right now/);
  assert.doesNotMatch(list, /No difference assumed/);
});

test('rowsFromDatapoints gives the same kinds from the API and skips hidden docs', () => {
  const docs = buildDatapoints(dataFiles());
  const rows = rowsFromDatapoints(docs);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(byId['est-sex-a'].kind, 'estimate');
  assert.equal(byId['est-sex-a'].estimate, SENTENCE);
  assert.equal(byId['est-sex-a'].estimate_inputs.length, 2);
  assert.equal(byId['est-sex-a'].verified, false);
  assert.equal(byId['ev1-outcome'].kind, 'estimate');
  assert.equal(rows.find((r) => r.figure.includes('[proxy]')).kind, 'proxy');
  assert.equal(byId['chapter-members'], undefined);
  assert.match(figureTable(rows), /<th scope="col">Kind<\/th>/);
});

test('seed docs carry estimate, estimate inputs and hidden, and stay unverified', () => {
  const docs = buildDatapoints(dataFiles());
  const e = docs.find((d) => d.recordId === 'est-sex-a');
  assert.equal(e.estimate, SENTENCE);
  assert.deepEqual(e.estimateInputs, INPUTS);
  assert.equal(e.verified, false);
  assert.equal(e.value, 20);
  assert.equal(e.hidden, false);
  const plain = docs.find((d) => d.recordId === 'sex-b-25');
  assert.equal(plain.estimate, null);
  assert.equal(plain.estimateInputs, null);
  assert.equal(docs.find((d) => d.recordId === 'chapter-members').hidden, true);
  assert.equal(docs.find((d) => d.recordId === 'ev1-outcome').estimate, SENTENCE);
  for (const d of docs) assert.ok(!('contactEmail' in d) && !('contactName' in d));
});

test('placeholders lists only real gaps, hidden records apart and estimates for information', () => {
  const files = dataFiles();
  const { placeholders, hidden, estimates, proxies } = classifyData(files);
  const lines = placeholders.flatMap((s) => s.lines).join('\n');
  assert.match(lines, /Stage 01 One: sex:c\./);
  assert.doesNotMatch(lines, /sex:a|Chapter members|ev1|Fixture event/);
  assert.match(lines, /r1: Add one sentence\./);
  assert.equal(hidden.length, 1);
  assert.match(hidden[0], /about\.json: Chapter members \(chapter-members\)/);
  assert.equal(estimates.length, 2);
  assert.equal(proxies.length, 1);

  const pages = [
    ['index.html', '<div class="ph-copy"><span class="tag">Placeholder · author\'s story</span><p>Story goes here.</p></div><!-- @fromclass r1 --><!-- @fromclass nope -->'],
    ['styleguide.html', '<span class="tag">Placeholder</span><p>Sample.</p>'],
  ];
  const pageLines = pagePlaceholders(pages, files.find(([f]) => f === 'readings.json')[1]);
  assert.deepEqual(pageLines, [
    "- index.html: Placeholder · author's story: Story goes here.",
    '- index.html: From class card "nope" has no reading yet.',
  ]);

  const report = placeholderReport(files, pages);
  assert.match(report, /^# Placeholders visible on the site \(4\)/);
  assert.match(report, /## Hidden until the author supplies them \(1\)/);
  assert.doesNotMatch(report, /Estimate badge/);
  const full = placeholderReport(files, pages, { all: true });
  assert.match(full, /# For information only \(not placeholders\)/);
  assert.match(full, /## Estimates, each with an Estimate badge \(2\)/);
  assert.match(full, /## Proxies, each with a Proxy note \(1\)/);
});

test('author writing spots are hidden comments, listed apart and never counted as visible', () => {
  const pages = [
    ['index.html', '<section><!-- AUTHOR-WRITING id="home-story" : the author\'s story --></section>'],
    ['about.html', '<!-- AUTHOR-WRITING id="a1" : one\n   two -->\n<!-- @fromclass x -->'],
  ];
  assert.deepEqual(authorWritingSpots(pages), [
    "- index.html: home-story: the author's story",
    '- about.html: a1: one two',
  ]);
  assert.deepEqual(pagePlaceholders(pages, [{ id: 'x' }]), []);
  const report = placeholderReport([['readings.json', [{ id: 'x' }]]], pages);
  assert.match(report, /^# Placeholders visible on the site \(0\)\nNone\./);
  assert.match(report, /## Author writing spots \(hidden from visitors\) \(2\)/);
});

test('the real pages show no visible placeholder and every author writing spot is filled in', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const root = new URL('../', import.meta.url);
  const pages = readdirSync(root).filter((f) => f.endsWith('.html')).map((f) => [f, readFileSync(new URL(f, root), 'utf8')]);
  const visible = pages.filter(([f]) => f !== 'styleguide.html');
  assert.deepEqual(pagePlaceholders(visible, JSON.parse(readFileSync(new URL('data/readings.json', root), 'utf8'))), []);
  for (const [f, html] of visible) assert.doesNotMatch(html, /coming soon|class="ph-copy"|badge-ph/i, f);
  assert.deepEqual(authorWritingSpots(pages), []);
  const all = pages.map(([, html]) => html).join('\n');
  for (const id of ['about-eboard', 'about-missing', 'about-sponsors', 'home-story', 'walkthrough-note']) assert.match(all, new RegExp(`id="${id}"`), id);
});

test('a debate outcome can cite its own sources, and an unverified one is a placeholder', async () => {
  const { debateCard } = await import('../lib/render.js');
  const supporters = { label: 'S', quote: 'q', who: 'w', source: { cite: 'c', year: 2025, url: 'https://s.example' } };
  const sourced = debateCard({ debate: { supporters, outcome: { label: 'O', text: 'Plain fact.', records: [], verified: true,
    sources: [{ cite: 'News story', year: 2025, url: 'https://news.example' }] } } });
  assert.match(sourced, /Sources: <a href="https:\/\/news.example"[^>]*>News story<\/a>, 2025/);
  assert.doesNotMatch(sourced, /badge-ph|Source: pending/);

  const pending = { debate: { supporters, outcome: { label: 'Open', text: 't', records: [], verified: false } } };
  const { placeholders } = classifyData([['x.json', pending]]);
  assert.match(placeholders.map((s) => s.lines.join('\n')).join('\n'), /Outcome side "Open"/);
});

test('live updates are refused when the database lags behind the build', async () => {
  const { expectedFingerprints, isStaleSeed } = await import('../lib/seed-match.js');
  const { buildDatapoints, readDataDir } = await import('../lib/seed-data.js');
  const { fileURLToPath } = await import('node:url');
  const docs = buildDatapoints(readDataDir(fileURLToPath(new URL('..', import.meta.url))));
  const expected = expectedFingerprints(docs);
  assert.equal(isStaleSeed(docs, expected), false, 'a seed from the same /data matches');
  const old = docs.map((d) => (d.recordId === 'hired-share-race-hispanic' ? { ...d, value: 6.05, year: 2021 } : d));
  assert.equal(isStaleSeed(old, expected), true, 'an older stage 6 seed is stale');
  assert.equal(isStaleSeed([{ sourceFile: 'x.json', recordId: 'unknown', value: 1 }], expected), false, 'unknown records are ignored');
  assert.equal(isStaleSeed(old, null), false, 'no expectations outside the build');
});

test('the ColorStack tiles show the author chapter records, never as verified', async () => {
  const { readFileSync } = await import('node:fs');
  const { statTile } = await import('../lib/render.js');
  const { figureKind, isShownNumber } = await import('../lib/figure-kind.js');
  const about = JSON.parse(readFileSync(new URL('../data/about.json', import.meta.url), 'utf8'));
  const tiles = about.stats.filter((r) => r.id === 'eboard' || r.id === 'events');
  assert.equal(tiles.length, 2);
  for (const r of tiles) {
    assert.equal(r.verified, false);
    assert.ok(!r.hidden);
    assert.equal(figureKind(r), 'author');
    assert.equal(isShownNumber(r), false, 'chapter records never feed charts or comparisons');
    const html = statTile(r);
    assert.match(html, /Chapter records/);
    assert.doesNotMatch(html, /badge-ph|year pending/);
  }
  assert.match(statTile(tiles.find((r) => r.id === 'events')), /12 per semester[\s\S]*since 2023/);
});
