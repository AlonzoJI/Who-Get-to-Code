// React pre-rendering: the components render the same markup the old string
// renderers did (tests/fixtures/legacy-*.js, kept only for this comparison),
// so the stylesheets keep matching and no-JS readers get the same page. Also
// checks that the build output is ready for hydrateRoot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeHtml } from './fixtures/normalize-html.js';
import * as legacyCards from './fixtures/legacy-stage-card.js';
import * as legacySlides from './fixtures/legacy-slides.js';
import { renderStageCard, pipelineView } from '../src/pipeline/stage-card.js';
import { slideDeck } from '../lib/slides.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
// The old markup linked to sources.html; clean URLs drop the extension.
const cleanLinks = (html) => html.replace(/href="sources\.html#/g, 'href="sources#');
const same = (a, b, msg) => assert.equal(normalizeHtml(a), normalizeHtml(cleanLinks(b)), msg);

test('every stage card matches the old renderer for every group', () => {
  const pipeline = load('pipeline');
  const barriers = load('barriers');
  let compared = 0;
  for (const stage of pipeline.stages) {
    for (const dim of pipeline.dimensions.filter((d) => d.id !== 'all')) {
      for (const g of dim.groups) {
        const sel = { dimension: dim.id, group: g.id };
        same(renderStageCard(pipeline, stage, sel, barriers), legacyCards.renderStageCard(pipeline, stage, sel, barriers), `${stage.id} ${g.id}`);
        compared += 1;
      }
    }
  }
  assert.ok(compared >= 6 * 10, `compared ${compared} cards`);
});

test('the home pipeline block matches the old no-JS markup', () => {
  const pipeline = load('pipeline');
  const barriers = load('barriers');
  same(pipelineView(pipeline, barriers), legacyCards.pipelineView(pipeline, barriers));
  same(pipelineView(pipeline, null, { dimension: 'income', group: 'low-income' }), legacyCards.pipelineView(pipeline, null, { dimension: 'income', group: 'low-income' }));
});

test('the pipeline block is a hydration island with the default view and no controls shown', () => {
  const html = pipelineView(load('pipeline'), load('barriers'));
  assert.match(html, /^<div id="pipeline-view" class="pc-view" data-island="pipeline" data-owns-decks><div class="pc-controls"/, 'React content starts right inside the container');
  assert.match(html, /data-pc-controls="" hidden=""/);
  assert.match(html, /<p class="pc-nojs">These cards show Black students\./);
  assert.doesNotMatch(html, /class="slides-controls|class="[^"]*is-enhanced| inert[ =>]/, 'no carousel controls before JS');
  assert.equal(html.match(/aria-roledescription="slide"/g).length, 6);
});

test('slide decks match the old markup and hold their cards with no whitespace around them', () => {
  const opts = { label: 'Five "practices"', slides: ['<h3>A &amp; B</h3>', '<h3>B</h3>', ''], labelPrefix: 'Card', className: 'x', fit: 'each', controls: 'top', id: 'd1', start: 2 };
  const html = slideDeck(opts);
  same(html, legacySlides.slideDeck(opts));
  assert.match(html, /data-slides-controls="top"><ol class="slides-track"><li /);
  assert.match(html, /<\/li><\/ol><\/section>$/);
  assert.match(html, /<h3>A &amp; B<\/h3>/, 'card HTML is kept as written');
});

test('every deck built from /data keeps its cards and labels', async () => {
  const { barrierDeck } = await import('../src/barriers/render.js');
  const { gapPanels } = await import('../src/walkthrough/gap-panels.js');
  const pipeline = load('pipeline');
  const decks = [barrierDeck(load('barriers'), { readingPages: {} }), ...pipeline.stages.map((_, i) => gapPanels(pipeline, i + 1))];
  for (const html of decks) {
    const total = html.match(/aria-roledescription="slide"/g)?.length ?? 0;
    if (!total) continue;
    for (let i = 1; i <= total; i++) assert.match(html, new RegExp(`aria-label="[^"]*${i} of ${total}"`));
  }
});
