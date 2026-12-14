// Pure logic for slide decks (src/slides/slides.js). No DOM, so it runs in tests.

// Keep an index inside 0..total-1. With wrap, stepping past either end comes
// round to the other end; without it, the index stops at the end.
export function moveIndex(index, delta, total, { wrap = false } = {}) {
  if (!Number.isInteger(total) || total < 1) return 0;
  const next = index + delta;
  if (wrap) return ((next % total) + total) % total;
  return Math.min(total - 1, Math.max(0, next));
}

// A 1-based start position from a data-start attribute. Anything else starts at 0.
export function startIndex(attr, total) {
  const n = Number.parseInt(attr, 10);
  if (!Number.isInteger(n) || n < 1 || n > total) return 0;
  return n - 1;
}

// "2 of 6", or "Stage 2 of 6" with a prefix.
export const progressLabel = (index, total, prefix = '') =>
  `${prefix ? `${prefix} ` : ''}${index + 1} of ${total}`;

// Whether Back and Next can move from here.
export function canMove(index, total, { wrap = false } = {}) {
  if (total < 2) return { back: false, next: false };
  return { back: wrap || index > 0, next: wrap || index < total - 1 };
}

export const SWIPE_MIN = 50;

// A finished touch drag becomes "next", "back" or nothing. It must travel at
// least `min` pixels sideways and be clearly more sideways than up or down,
// so scrolling the page never turns into a slide change.
export function swipeDirection(dx, dy, { min = SWIPE_MIN, ratio = 1.5 } = {}) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy) * ratio) return null;
  return dx < 0 ? 'next' : 'back';
}

// Arrow keys move one slide. Other keys do nothing.
export function keyDelta(key) {
  if (key === 'ArrowRight') return 1;
  if (key === 'ArrowLeft') return -1;
  return 0;
}
