// Pure helpers for the guided tour on the home page (src/tour/tour.js).
// No DOM here, so the same logic runs in the browser and in tests/tour.test.js.

// localStorage key. The value is one of TOUR_STATES once the reader has
// finished or skipped the tour; anything else counts as a first visit.
export const TOUR_KEY = 'wgc-tour';
export const TOUR_STATES = ['finished', 'skipped'];

// Screen order. The barriers screen follows the opening question, so readers see
// why gaps start before the numbers. Stage screens follow data/pages.json (stage-1 ... stage-6).
export const SCREENS = [
  'welcome',
  'barriers',
  'stage-1',
  'stage-2',
  'stage-3',
  'stage-4',
  'stage-5',
  'stage-6',
  'rollback',
  'act',
  'community',
  'open',
];

export const normalizeTourState = (value) => (TOUR_STATES.includes(value) ? value : null);

// The hero's "Replay the intro" button is for readers who have finished or skipped
// the tour. On a first visit the tour opens on its own, so the button stays hidden.
export const showReplay = (state) => normalizeTourState(state) !== null;

// "#tour" or "?tour" restarts the tour, even after it was finished or skipped.
export function wantsRestart(hash, search) {
  if (hash === '#tour') return true;
  try {
    return new URLSearchParams(search ?? '').has('tour');
  } catch {
    return false;
  }
}

// Start on a first visit to the home page with no section in the URL, or on a restart.
// A link to a section of the home page (#pipeline) goes straight to that section.
export function shouldStartTour({ state, hash = '', search = '' } = {}) {
  if (wantsRestart(hash, search)) return true;
  if (normalizeTourState(state)) return false;
  return hash === '' || hash === '#';
}

export const progressLabel = (n, total) => `${n} of ${total}`;

// Screen n is 1-based. Back is null on the first screen; next is null on the last.
export function tourNeighbors(n, total) {
  return { back: n > 1 ? n - 1 : null, next: n < total ? n + 1 : null };
}

// Keep a screen number inside 1..total.
export const clampScreen = (n, total) => Math.min(Math.max(1, Math.trunc(Number(n)) || 1), total);

// The tour's rollback screen shows one event from each arena: the earliest policy
// event that has a supporters' quote, in the order the arenas are listed.
export function keyRollbackEvents(rollback) {
  const events = [...rollback.events].sort((a, b) => a.date.localeCompare(b.date));
  return rollback.arenas
    .map((arena) => events.find((e) => e.arena === arena.id && e.kind !== 'outcome' && e.supporters?.quote))
    .filter(Boolean);
}
