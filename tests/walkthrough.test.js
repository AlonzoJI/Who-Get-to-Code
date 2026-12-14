import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseStep, stepHash, normalizeRole, orderRoles, progressLabel, neighbors } from '../src/walkthrough/model.js';
import { walkthroughStep, walkthroughIntro, walkthroughToc } from '../src/walkthrough/render.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { walkthrough } = JSON.parse(read('../data/next-steps.json'));
const pages = JSON.parse(read('../data/pages.json'));
const html = read('../walkthrough.html');

test('parseStep reads #step-n inside the range only', () => {
  assert.equal(parseStep('#step-3', 6), 3);
  assert.equal(parseStep(stepHash(6), 6), 6);
  assert.equal(parseStep('#step-0', 6), null);
  assert.equal(parseStep('#step-7', 6), null);
  assert.equal(parseStep('#main', 6), null);
  assert.equal(parseStep('', 6), null);
  assert.equal(parseStep(undefined, 6), null);
});

test('roles: unknown values are ignored and the chosen role goes first', () => {
  assert.equal(normalizeRole('counsel'), 'counsel');
  assert.equal(normalizeRole('admin'), null);
  assert.deepEqual(orderRoles(['teach', 'counsel'], 'counsel'), ['counsel', 'teach']);
  assert.deepEqual(orderRoles(['teach', 'counsel'], 'teach'), ['teach', 'counsel']);
  assert.deepEqual(orderRoles(['teach', 'counsel'], null), ['teach', 'counsel']);
});

test('progress label and neighbors', () => {
  assert.equal(progressLabel(2, 6), 'Step 2 of 6');
  assert.deepEqual(neighbors(1, 6), { back: null, next: 2 });
  assert.deepEqual(neighbors(6, 6), { back: 5, next: null });
});

test('one step per pipeline stage, each with both actions and short meaning text', () => {
  assert.deepEqual(walkthrough.steps.map((s) => s.stage), pages.map((_, i) => i + 1));
  for (const s of walkthrough.steps) {
    assert.ok(s.meaning.length >= 1 && s.meaning.length <= 3, `stage ${s.stage}`);
    for (const r of walkthrough.roles) {
      const a = s.actions[r.id];
      assert.ok(a?.title && a?.text, `stage ${s.stage} ${r.id}`);
      if (a.source) assert.match(a.source.url, /^https:\/\//);
    }
    for (const src of s.sources) assert.match(src.url, /^https:\/\//);
  }
});

test('walkthrough copy follows the house style', () => {
  const text = JSON.stringify(walkthrough);
  assert.doesNotMatch(text, /—/, 'no em dashes');
  assert.doesNotMatch(text, /\bI'd\b|\bI’d\b/, 'no "I\'d"');
});

test('rendered step has one h3 pair and an h4 per role, escaped', () => {
  const out = walkthroughStep(walkthrough, 2);
  assert.equal((out.match(/<h4 /g) ?? []).length, walkthrough.roles.length);
  assert.match(out, /data-role="teach"[\s\S]*data-role="counsel"/);
  assert.ok(!/<script/i.test(out));
  assert.match(walkthroughIntro(pages, 3), /id="step-3-title"/);
  assert.equal((walkthroughToc(pages).match(/<li>/g) ?? []).length, pages.length);
});

test('the page has every step, its markers and its gap panel marker', () => {
  for (let n = 1; n <= pages.length; n++) {
    const start = html.indexOf(`id="step-${n}"`);
    const end = n < pages.length ? html.indexOf(`id="step-${n + 1}"`) : html.length;
    const section = html.slice(start, end);
    assert.ok(start > 0, `step ${n}`);
    assert.match(section, new RegExp(`<!-- @walkthrough intro ${n} -->`));
    assert.match(section, new RegExp(`<!-- @walkthrough step ${n} -->`));
    assert.match(section, new RegExp(`<!-- @gap-panel ${n} -->`));
    assert.match(section, /<!-- @fromclass [\w-]+ -->/);
  }
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
  assert.match(html, /href="for-schools\.html"/);
});

import { readFileSync as readGapData } from 'node:fs';
import { gapPanels } from '../src/walkthrough/gap-panels.js';

test('gap panels render every group type for each stage as one slide each, with a baseline source', () => {
  const pipeline = JSON.parse(readGapData(new URL('../data/pipeline.json', import.meta.url), 'utf8'));
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const html = gapPanels(pipeline, n);
    assert.equal((html.match(/class="gv-panel"/g) ?? []).length, 3, `stage ${n}`);
    assert.equal((html.match(/data-slides aria-roledescription="carousel"/g) ?? []).length, 1, 'one deck');
    assert.equal((html.match(/aria-roledescription="slide"/g) ?? []).length, 3, 'one slide per group type');
    assert.match(html, /High school share: <a href="https?:/);
    assert.doesNotMatch(html, /class="gv-line-connector|<polyline|<path/);
  }
  assert.equal(gapPanels(pipeline, 9), '');
});
