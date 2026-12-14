import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveIndex, startIndex, progressLabel, canMove, swipeDirection, keyDelta } from '../src/slides/model.js';
import { slideDeck } from '../lib/slides.js';

test('moveIndex clamps at both ends by default', () => {
  assert.equal(moveIndex(0, -1, 5), 0);
  assert.equal(moveIndex(4, 1, 5), 4);
  assert.equal(moveIndex(2, 1, 5), 3);
  assert.equal(moveIndex(2, -1, 5), 1);
});

test('moveIndex wraps when asked', () => {
  assert.equal(moveIndex(4, 1, 5, { wrap: true }), 0);
  assert.equal(moveIndex(0, -1, 5, { wrap: true }), 4);
  assert.equal(moveIndex(0, -6, 5, { wrap: true }), 4);
});

test('moveIndex survives an empty deck', () => {
  assert.equal(moveIndex(0, 1, 0), 0);
});

test('startIndex reads a 1-based start and ignores anything else', () => {
  assert.equal(startIndex('3', 6), 2);
  assert.equal(startIndex('0', 6), 0);
  assert.equal(startIndex('7', 6), 0);
  assert.equal(startIndex(undefined, 6), 0);
  assert.equal(startIndex('two', 6), 0);
});

test('progressLabel counts from 1 and takes a prefix', () => {
  assert.equal(progressLabel(1, 6), '2 of 6');
  assert.equal(progressLabel(0, 6, 'Stage'), 'Stage 1 of 6');
});

test('canMove disables Back on the first card and Next on the last', () => {
  assert.deepEqual(canMove(0, 3), { back: false, next: true });
  assert.deepEqual(canMove(2, 3), { back: true, next: false });
  assert.deepEqual(canMove(0, 1), { back: false, next: false });
  assert.deepEqual(canMove(0, 3, { wrap: true }), { back: true, next: true });
});

test('swipeDirection needs a long, mostly sideways drag', () => {
  assert.equal(swipeDirection(-80, 5), 'next');
  assert.equal(swipeDirection(80, -5), 'back');
  assert.equal(swipeDirection(-30, 0), null, 'too short');
  assert.equal(swipeDirection(-80, 70), null, 'more like a scroll');
  assert.equal(swipeDirection(-80, 50), 'next');
  assert.equal(swipeDirection(NaN, 0), null);
});

test('keyDelta maps only Left and Right arrows', () => {
  assert.equal(keyDelta('ArrowRight'), 1);
  assert.equal(keyDelta('ArrowLeft'), -1);
  assert.equal(keyDelta('ArrowDown'), 0);
  assert.equal(keyDelta('Enter'), 0);
});

test('slideDeck emits the contract markup', () => {
  const html = slideDeck({ label: 'Five practices', slides: ['<h3>A</h3>', '<h3>B</h3>', ''], labelPrefix: 'Card', className: 'x' });
  assert.match(html, /<section class="slides x" data-slides aria-roledescription="carousel" aria-label="Five practices" data-slides-label-prefix="Card">/);
  assert.match(html, /<ol class="slides-track">/);
  assert.equal(html.match(/<li class="slide" aria-roledescription="slide"/g).length, 2, 'empty slides are dropped');
  assert.match(html, /aria-label="Card 1 of 2"/);
  assert.match(html, /aria-label="Card 2 of 2"/);
  assert.doesNotMatch(html, /hidden/, 'nothing is hidden without JS');
});

test('slideDeck escapes the label and returns nothing for no slides', () => {
  assert.match(slideDeck({ label: 'A "quoted" <deck>', slides: ['<p>x</p>'] }), /aria-label="A &quot;quoted&quot; &lt;deck&gt;"/);
  assert.equal(slideDeck({ label: 'Empty', slides: [] }), '');
  assert.throws(() => slideDeck({ slides: ['<p>x</p>'] }));
});
