import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TOUR_KEY, TOUR_STATES, SCREENS, normalizeTourState, wantsRestart, shouldStartTour, showReplay,
  progressLabel, tourNeighbors, clampScreen, keyRollbackEvents,
} from '../src/tour/model.js';
import { tourTemplate, guidedPathLink } from '../src/tour/render.js';
import { ROLE_KEY } from '../src/walkthrough/model.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = (name) => JSON.parse(read(`../data/${name}.json`));
const data = {
  pages: json('pages'),
  pipeline: json('pipeline'),
  walkthrough: json('next-steps').walkthrough,
  rollback: json('rollback'),
  homeStats: json('home-stats'),
  barriers: json('barriers'),
  readingPages: { 'tracked-banaji': 'who-gets-tracked-in.html' },
};

test('screen order: opening, barriers, six stages in data order, rollback, actions, community, open site', () => {
  assert.deepEqual(SCREENS, [
    'welcome', 'barriers', 'stage-1', 'stage-2', 'stage-3', 'stage-4', 'stage-5', 'stage-6',
    'rollback', 'act', 'community', 'open',
  ]);
  assert.equal(data.pages.length, 6);
});

test('progress label, neighbors and clamping', () => {
  assert.equal(SCREENS.length, 12);
  assert.equal(progressLabel(3, SCREENS.length), '3 of 12');
  assert.deepEqual(tourNeighbors(1, 12), { back: null, next: 2 });
  assert.deepEqual(tourNeighbors(5, 12), { back: 4, next: 6 });
  assert.deepEqual(tourNeighbors(12, 12), { back: 11, next: null });
  assert.equal(clampScreen(0, 12), 1);
  assert.equal(clampScreen(13, 12), 12);
  assert.equal(clampScreen('x', 12), 1);
});

test('storage state: only finished or skipped count', () => {
  assert.equal(TOUR_KEY, 'wgc-tour');
  assert.equal(normalizeTourState('finished'), 'finished');
  assert.equal(normalizeTourState('skipped'), 'skipped');
  assert.equal(normalizeTourState('true'), null);
  assert.equal(normalizeTourState(null), null);
});

test('the tour starts on a first visit only, and #tour or ?tour restarts it', () => {
  assert.equal(shouldStartTour({ state: null }), true);
  assert.equal(shouldStartTour({ state: null, hash: '#' }), true);
  assert.equal(shouldStartTour({ state: 'finished' }), false);
  assert.equal(shouldStartTour({ state: 'skipped' }), false);
  // A link to a section of the home page goes to that section.
  assert.equal(shouldStartTour({ state: null, hash: '#pipeline' }), false);
  assert.equal(shouldStartTour({ state: 'finished', hash: '#tour' }), true);
  assert.equal(shouldStartTour({ state: 'skipped', search: '?tour' }), true);
  assert.equal(wantsRestart('', '?a=1&tour'), true);
  assert.equal(wantsRestart('#main', ''), false);
});

test('the hero replay button shows only after the tour was finished or skipped', () => {
  assert.equal(showReplay(null), false);
  assert.equal(showReplay('true'), false);
  assert.equal(showReplay('finished'), true);
  assert.equal(showReplay('skipped'), true);
});

test('the hero holds a hidden "Replay the intro" button right under the h1', () => {
  const html = read('../index.html');
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('</section>'));
  const h1End = hero.indexOf('</h1>');
  const wrap = hero.indexOf('data-tour-replay-wrap');
  assert.ok(h1End > 0 && wrap > h1End, 'replay sits after the h1');
  assert.ok(wrap < hero.indexOf('class="lede"'), 'and before the lede');
  // nothing focusable between the h1 and the button, so it is the first stop in <main>
  assert.doesNotMatch(hero.slice(0, wrap), /<(a|button|input|select|textarea)\b/);
  assert.match(hero, /<p class="hero-replay" data-tour-replay-wrap hidden>/);
  assert.match(hero, /<button type="button" class="btn primary lg" data-tour-replay>Replay the intro<\/button>/);
  // the inline reveal uses the same key and states as the model
  const inline = hero.slice(hero.indexOf('<script>'), hero.indexOf('</script>'));
  assert.ok(inline.includes(`'${TOUR_KEY}'`));
  for (const state of TOUR_STATES) assert.ok(inline.includes(`'${state}'`), state);
  assert.match(read('../src/tour/tour-dialog.js'), /data-tour-replay/);
});

test('rollback screen: one event per arena, each with a supporters quote', () => {
  const events = keyRollbackEvents(data.rollback);
  assert.ok(events.length >= 1 && events.length <= data.rollback.arenas.length);
  assert.equal(new Set(events.map((e) => e.arena)).size, events.length);
  for (const ev of events) {
    assert.ok(ev.supporters.quote, `${ev.id} has a quote`);
    assert.ok(ev.outcome?.text, `${ev.id} has an outcome`);
  }
});

test('the template holds every screen in order, one h2 each and no h1', () => {
  const html = tourTemplate(data);
  assert.match(html, /^<template id="tour-template">/);
  const order = [...html.matchAll(/data-screen="([\w-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, SCREENS);
  assert.equal((html.match(/<h2 /g) ?? []).length, SCREENS.length);
  assert.doesNotMatch(html, /<h1/);
  // ids are unique inside the tour and never reuse the walkthrough's prefix
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.some((id) => id.startsWith('wt')));
  // the role picker and every action link into the step-by-step guide
  assert.match(html, /name="tour-role" value="teach"/);
  for (let n = 1; n <= 6; n++) assert.ok(html.includes(`walkthrough.html#step-${n}`));
  for (const page of ['rollback.html', 'share.html', 'from-the-classroom.html', 'outreach.html']) {
    assert.ok(html.includes(`href="${page}"`), page);
  }
});

test('the barriers screen follows the opening and holds one slide card per category', () => {
  const html = tourTemplate(data);
  const start = html.indexOf('data-screen="barriers"');
  const end = html.indexOf('data-screen="stage-1"');
  assert.ok(start > html.indexOf('data-screen="welcome"') && start < end);
  const screen = html.slice(start, end);
  assert.match(screen, /class="slides barrier-deck tour-barriers" data-slides/);
  assert.equal((screen.match(/class="slide"/g) ?? []).length, data.barriers.categories.length);
  assert.match(screen, /href="who-gets-tracked-in\.html">Banaji and Greenwald \(2013\) From class card/);
});

test('the tour and the walkthrough share one role key', () => {
  assert.equal(ROLE_KEY, 'wgc-role');
  assert.match(read('../src/tour/tour-dialog.js'), /ROLE_KEY/);
});

test('every stage page links to its step in the guided path', () => {
  for (const page of data.pages) {
    const n = Number(page.n);
    assert.ok(read(`../${page.file}`).includes(`<!-- @guided-path ${n} -->`), page.file);
    assert.match(guidedPathLink(data.pages, n), new RegExp(`walkthrough\\.html#step-${n}`));
  }
  assert.throws(() => guidedPathLink(data.pages, 7));
});

test('only the home page loads the tour, and the footer links back to it', () => {
  assert.match(read('../index.html'), /<!-- @tour -->/);
  assert.match(read('../index.html'), /src\/tour\/tour\.js/);
  assert.match(read('../partials/foot.html'), /href="index\.html#tour"/);
  for (const page of data.pages) assert.doesNotMatch(read(`../${page.file}`), /tour\.js|@tour -->/);
});

test('tour copy follows the house rules', () => {
  const html = tourTemplate(data);
  const own = read('../src/tour/render.js');
  assert.doesNotMatch(own, /—/, 'no em dashes in tour copy');
  assert.ok(html.length > 0);
});
