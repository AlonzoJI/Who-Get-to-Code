// Slide decks: one card on screen at a time. Enhances every [data-slides] built
// by lib/slides.js (slideDeck). Without this script each deck is a plain list of
// cards, so nothing is hidden from readers without JS.
//
// Optional attributes on the deck:
//   data-slides-label-prefix="Stage"   progress reads "Stage 2 of 6"
//   data-start="3"                     1-based slide to show first
//   data-slides-wrap                   Next on the last slide goes to the first
//   data-slides-controls="top"         put Back, dots and Next above the cards
//   data-slides-fit="each"             each slide keeps its own height (default: all as tall as the tallest)
//
// Each deck fires "slides:change" with detail { index, total, source } and keeps
// its API on deck.slidesApi: go(index, { focus }), next(), back(), index, total.
// Pure logic (index math, swipe decision, labels) lives in model.js.
import '../styles/slides.css';
import { moveIndex, startIndex, progressLabel, canMove, swipeDirection, keyDelta } from './model.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const isFormField = (el) => el instanceof Element && !!el.closest('input, select, textarea, [contenteditable="true"], [role="slider"]');
const headingOf = (slide) => slide.querySelector('h1, h2, h3, h4, h5, h6');

export function enhanceDeck(deck) {
  if (deck.slidesApi) return deck.slidesApi;
  const track = deck.querySelector(':scope > .slides-track');
  if (!track) return null;
  const slides = [...track.children].filter((el) => el.classList.contains('slide'));
  const total = slides.length;
  if (!total) return null;

  const prefix = deck.dataset.slidesLabelPrefix ?? '';
  const wrap = deck.hasAttribute('data-slides-wrap');
  const opts = { wrap };
  let index = startIndex(deck.dataset.start, total);

  // ── controls ──
  const controls = document.createElement('div');
  controls.className = 'slides-controls';
  const back = button('slides-back', '<span aria-hidden="true">←</span> Back');
  const next = button('slides-next', 'Next <span aria-hidden="true">→</span>');
  const dots = document.createElement('div');
  dots.className = 'slides-dots';
  dots.setAttribute('role', 'group');
  dots.setAttribute('aria-label', 'Choose a card');
  const dotButtons = slides.map((slide, i) => {
    const dot = button('slides-dot', '');
    const title = headingOf(slide)?.textContent.trim().replace(/\s+/g, ' ');
    dot.setAttribute('aria-label', `${progressLabel(i, total, prefix)}${title ? `: ${title}` : ''}`);
    dot.addEventListener('click', () => go(i, { focus: 'heading', source: 'dot' }));
    dots.append(dot);
    return dot;
  });
  const count = document.createElement('p');
  count.className = 'slides-count';
  count.setAttribute('aria-live', 'polite');
  const middle = document.createElement('div');
  middle.className = 'slides-mid';
  middle.append(dots, count);
  controls.append(back, middle, next);
  if (total < 2) controls.hidden = true;
  if (deck.dataset.slidesControls === 'top') deck.insertBefore(controls, track);
  else deck.append(controls);

  back.addEventListener('click', () => go(moveIndex(index, -1, total, opts), { focus: 'heading', source: 'button' }));
  next.addEventListener('click', () => go(moveIndex(index, 1, total, opts), { focus: 'heading', source: 'button' }));

  // ── keyboard: Left and Right while focus is anywhere in the deck ──
  deck.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isFormField(e.target)) return;
    if (e.target.closest?.('[data-slides]') !== deck) return; // a deck inside a card handles its own keys
    const delta = keyDelta(e.key);
    if (!delta) return;
    const target = moveIndex(index, delta, total, opts);
    e.preventDefault();
    if (target === index) return;
    const onDot = dotButtons.includes(document.activeElement);
    const inSlide = slides[index].contains(document.activeElement);
    // Back or Next becomes disabled at either end; move focus off it so it is not lost to <body>.
    const onEndButton = (document.activeElement === back && target === 0 && !opts.wrap)
      || (document.activeElement === next && target === total - 1 && !opts.wrap);
    go(target, { focus: onDot ? 'dot' : (inSlide || onEndButton) ? 'heading' : null, source: 'key' });
  });

  // ── swipe on touch and pen. touch-action: pan-y (CSS) keeps vertical scrolling native. ──
  let start = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || isFormField(e.target)) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  track.addEventListener('pointerup', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dir = swipeDirection(e.clientX - start.x, e.clientY - start.y);
    start = null;
    if (!dir) return;
    const target = moveIndex(index, dir === 'next' ? 1 : -1, total, opts);
    if (target !== index) go(target, { focus: null, source: 'swipe' });
  });
  track.addEventListener('pointercancel', () => { start = null; });

  deck.classList.add('is-enhanced');
  if (deck.dataset.slidesFit === 'each') deck.classList.add('fit-each');

  function go(i, { focus = null, source = 'api' } = {}) {
    const target = Math.min(total - 1, Math.max(0, i));
    const changed = target !== index;
    index = target;
    render(changed);
    if (focus === 'heading') focusHeading(slides[index]);
    else if (focus === 'dot') dotButtons[index].focus();
    if (changed || source === 'init') {
      deck.dispatchEvent(new CustomEvent('slides:change', { bubbles: true, detail: { index, total, source } }));
    }
  }

  function render(animate) {
    slides.forEach((slide, i) => {
      const on = i === index;
      slide.classList.toggle('is-current', on);
      slide.classList.toggle('is-off', !on);
      slide.inert = !on;
      if (on) slide.removeAttribute('aria-hidden');
      else slide.setAttribute('aria-hidden', 'true');
      slide.classList.remove('is-entering');
    });
    if (animate && !reducedMotion()) {
      void slides[index].offsetWidth; // restart the fade
      slides[index].classList.add('is-entering');
    }
    dotButtons.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    const can = canMove(index, total, opts);
    back.disabled = !can.back;
    next.disabled = !can.next;
    count.textContent = progressLabel(index, total, prefix);
  }

  // The heading takes focus so a screen reader reads the new card. Scroll only
  // when the card's top is off screen.
  function focusHeading(slide) {
    const target = headingOf(slide) ?? slide;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    const top = deck.getBoundingClientRect().top;
    if (top < 60 || top > window.innerHeight * 0.7) {
      deck.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }

  // A link to an element inside a card opens that card.
  function showHashTarget({ focus = false } = {}) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return false;
    const el = document.getElementById(id);
    const i = el ? slides.findIndex((s) => s.contains(el)) : -1;
    if (i < 0) return false;
    go(i, { focus: focus ? 'heading' : null, source: 'hash' });
    return true;
  }
  window.addEventListener('hashchange', () => showHashTarget({ focus: true }));

  render(false);
  showHashTarget();

  deck.slidesApi = {
    go: (i, o) => go(i, o),
    next: () => go(moveIndex(index, 1, total, opts), { source: 'api' }),
    back: () => go(moveIndex(index, -1, total, opts), { source: 'api' }),
    get index() { return index; },
    total,
    slides,
  };
  return deck.slidesApi;
}

function button(className, html) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className.startsWith('slides-dot') ? className : `btn sm ${className}`;
  b.innerHTML = html;
  return b;
}

export function enhanceSlides(root = document) {
  const decks = root.matches?.('[data-slides]') ? [root] : [];
  decks.push(...root.querySelectorAll('[data-slides]'));
  return decks.map(enhanceDeck).filter(Boolean);
}

// Decks added later (the guided tour builds its screens from a <template>) are
// enhanced as they enter the page.
if (typeof document !== 'undefined') {
  enhanceSlides(document);
  new MutationObserver((records) => {
    for (const r of records) {
      for (const node of r.addedNodes) if (node.nodeType === 1) enhanceSlides(node);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
