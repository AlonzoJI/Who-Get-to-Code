import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { barrierDeck, barriersSection, sourceLine } from '../src/barriers/render.js';
import { fromClassPages } from '../src/barriers/pages.js';
import { barriersFor } from '../src/pipeline/cards.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = (name) => JSON.parse(read(`../data/${name}.json`));
const barriers = json('barriers');
const pipeline = json('pipeline');
const readings = json('readings');
const bibUrls = new Set(json('bibliography').entries.map((e) => e.url).filter(Boolean));
const bibApa = new Set(json('bibliography').entries.map((e) => e.apa));
const stageIds = new Set(pipeline.stages.map((s) => String(s.n).padStart(2, '0')));
const dimensions = new Set(pipeline.dimensions.map((d) => d.id).filter((id) => id !== 'all'));
const allBarriers = barriers.categories.flatMap((c) => c.barriers.map((b) => ({ c, b })));

test('three categories, one per pipeline dimension, each with 3 or 4 barriers', () => {
  assert.ok(barriers.intro && barriers.intro.length > 20);
  assert.deepEqual(barriers.categories.map((c) => c.dimension), ['race', 'gender', 'income']);
  for (const c of barriers.categories) {
    assert.ok(dimensions.has(c.dimension), `${c.id}: known dimension`);
    assert.ok(c.label && c.summary, `${c.id}: label and summary`);
    assert.ok(c.barriers.length >= 3 && c.barriers.length <= 4, `${c.id}: 3 or 4 barriers`);
  }
});

test('every barrier has a sentence, an in-school line and valid stage ids', () => {
  const ids = new Set();
  for (const { c, b } of allBarriers) {
    const key = `${c.id}/${b.id}`;
    assert.ok(!ids.has(key), `${key} unique`);
    ids.add(key);
    assert.ok(b.title, key);
    assert.ok(b.sentence?.length > 20 && /\.$/.test(b.sentence), `${key}: one sentence`);
    assert.ok(b.in_school?.length > 10, `${key}: in_school`);
    assert.ok(b.stages.length >= 1, `${key}: stages`);
    for (const s of b.stages) assert.ok(stageIds.has(s), `${key}: stage ${s}`);
  }
});

test('every barrier cites a class reading with pages and a study whose URL is in the bibliography', () => {
  const readingIds = new Set(readings.map((r) => r.id));
  for (const { c, b } of allBarriers) {
    const key = `${c.id}/${b.id}`;
    assert.ok(b.readings.length >= 1, `${key}: a reading`);
    for (const r of b.readings) {
      assert.match(r.pages, /\bpp?\. \d/, `${key}: pages`);
      assert.ok(r.cite && r.apa, `${key}: cite and apa`);
      assert.ok(bibApa.has(r.apa), `${key}: reading APA matches the bibliography: ${r.apa}`);
      assert.ok(r.reading_id === null || readingIds.has(r.reading_id), `${key}: reading_id ${r.reading_id}`);
      assert.doesNotMatch(r.cite, /Pugach/, 'Pugach was not read, so it is never cited');
    }
    assert.ok(b.studies.length >= 1, `${key}: a study`);
    for (const s of b.studies) {
      assert.match(s.url, /^https:\/\/doi\.org\/10\./, `${key}: study DOI`);
      assert.ok(bibUrls.has(s.url), `${key}: ${s.url} in bibliography`);
    }
  }
});

test('copy follows the house rules', () => {
  const text = JSON.stringify(barriers);
  assert.doesNotMatch(text, /—/, 'no em dashes');
  assert.doesNotMatch(text, /\b(I'd|coming soon)\b/i);
});

test('the deck emits the slide card contract markup, one card per category', () => {
  const html = barrierDeck(barriers, { readingPages: { 'tracked-banaji': 'who-gets-tracked-in.html' } });
  assert.match(html, /^<section class="slides barrier-deck" data-slides aria-roledescription="carousel" aria-label="Barriers by group"/);
  assert.match(html, /<ol class="slides-track">/);
  const slides = [...html.matchAll(/<li class="slide" aria-roledescription="slide" aria-label="(\d) of (\d)"/g)];
  assert.equal(slides.length, 3);
  assert.deepEqual(slides.map((m) => m[1]), ['1', '2', '3']);
  // headings: h3 per category, h4 per barrier, no h1 or h2 inside the deck
  assert.equal((html.match(/<h3 /g) ?? []).length, 3);
  assert.equal((html.match(/<h4 /g) ?? []).length, allBarriers.length);
  assert.doesNotMatch(html, /<h[12][ >]/);
  // read more links to the From class card page and every study
  assert.match(html, /<a href="who-gets-tracked-in\.html">Banaji and Greenwald \(2013\) From class card<\/a>/);
  for (const { b } of allBarriers) for (const s of b.studies) assert.ok(html.includes(`href="${s.url}"`), s.url);
  // a cited source line under each card
  assert.equal((html.match(/class="chart-src bar-src"/g) ?? []).length, 3);
  assert.doesNotMatch(html, /—/);
});

test('the source line lists each reading with its pages once', () => {
  const line = sourceLine(barriers.categories[0]);
  assert.match(line, /Kober et al\. \(2020\), p\. 6/);
  assert.match(line, /Banaji and Greenwald \(2013\), pp\. 15–16/);
  assert.equal(line.match(/Kim \(2025\)/g).length, 1);
});

test('section renders the intro, and nothing without data', () => {
  assert.match(barriersSection(barriers), /<p class="lede">The gaps on this site/);
  assert.equal(barriersSection(null), '');
  assert.equal(barrierDeck({ categories: [] }), '');
});

test('the home page places the barrier deck right before the pipeline', () => {
  const html = read('../index.html');
  const at = html.indexOf('<!-- @barriers -->');
  assert.ok(at > 0 && at < html.indexOf('<section class="sec" id="pipeline"'));
  assert.match(html, /src\/barriers\/barriers\.js/);
});

test('every cited reading id has a From class card on a page', () => {
  const pages = fromClassPages(fileURLToPath(new URL('..', import.meta.url)));
  for (const { b } of allBarriers) for (const r of b.readings) {
    if (r.reading_id) assert.ok(pages[r.reading_id]?.endsWith('.html'), r.reading_id);
  }
  assert.notEqual(pages['pipeline-love'], 'index.html', 'Read more leaves the home page when it can');
});

test('each pipeline stage card finds one or two barriers by stage', () => {
  for (const dim of dimensions) {
    for (const id of stageIds) {
      const found = barriersFor(barriers, dim, id);
      assert.ok(found.length <= 2);
    }
  }
  assert.deepEqual(barriersFor(barriers, 'race', '01').map((b) => b.id), ['which-schools']);
  assert.ok(barriersFor(barriers, 'income', '04').some((b) => b.id === 'counselors'));
  assert.ok(barriersFor(barriers, 'gender', '05').some((b) => b.id === 'early-experience'));
});
