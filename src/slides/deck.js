// Slide deck as a React component: one card on screen at a time. Shared by the
// build (react-dom/server, lib/slides.js) and the browser (hydrateRoot,
// src/slides/slides.js), so the first browser render matches the built HTML.
// Written with createElement, not JSX, so Node runs it as is in the build and tests.
//
// The first render is the plain list no-JS readers get: every card visible, no
// controls. Right after hydration a layout effect switches the deck on (before
// the browser paints): Back, dots, "N of M" and Next appear and only one card shows.
//
//   <DeckBody>   the track and controls. Rendered into an existing
//                <section data-slides> (DeckIsland) or inside <SlideDeck>.
//   <SlideDeck>  the whole <section>, for decks inside a larger React tree
//                (the home pipeline cards).
//
// Each deck fires "slides:change" with detail { index, total, source } and keeps
// its API on the section element: section.slidesApi = { go(index, { focus }),
// next(), back(), index, total, slides }. deckReady(section) resolves with it.
// Pure logic (index math, swipe decision, labels) lives in model.js.
import { createElement as h, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { moveIndex, startIndex, progressLabel, canMove, swipeDirection, keyDelta } from './model.js';

// useLayoutEffect warns under react-dom/server; effects never run there anyway.
const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const isFormField = (el) => el instanceof Element && !!el.closest('input, select, textarea, [contenteditable="true"], [role="slider"]');
const headingOf = (slide) => slide?.querySelector('h1, h2, h3, h4, h5, h6');
const headingText = (slide) => headingOf(slide)?.textContent.trim().replace(/\s+/g, ' ') ?? '';

export const deckSlideLabel = (i, total, prefix) => progressLabel(i, total, prefix);

export function deckReady(section) {
  if (section.slidesApi) return Promise.resolve(section.slidesApi);
  return new Promise((resolve) => section.addEventListener('slides:ready', () => resolve(section.slidesApi), { once: true }));
}

// slides: an array of HTML strings (cards built by lib/render.js) or React nodes.
// section: a ref to the <section data-slides> element.
export function DeckBody({ slides, labelPrefix = '', start, wrap = false, controls, sectionRef, onEnhance }) {
  const total = slides.length;
  const opts = { wrap };
  const [enhanced, setEnhanced] = useState(false);
  const [index, setIndex] = useState(() => startIndex(start, total));
  const [animate, setAnimate] = useState(false);
  const [titles, setTitles] = useState([]);
  const slideRefs = useRef([]);
  const dotRefs = useRef([]);
  const backRef = useRef(null);
  const nextRef = useRef(null);
  const pending = useRef(null); // { focus, source, changed } for the effect after a move
  const indexRef = useRef(index);
  indexRef.current = index;

  const go = useCallback((i, { focus = null, source = 'api' } = {}) => {
    const target = Math.min(total - 1, Math.max(0, i));
    const changed = target !== indexRef.current;
    pending.current = { focus, source, changed };
    indexRef.current = target;
    setAnimate(changed && !reducedMotion());
    setIndex(target);
    // Same index: no re-render happens, so focus now.
    if (!changed) runPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  function runPending() {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const i = indexRef.current;
    if (p.focus === 'heading') focusHeading(slideRefs.current[i]);
    else if (p.focus === 'dot') dotRefs.current[i]?.focus();
    if (p.changed) {
      sectionRef.current?.dispatchEvent(new CustomEvent('slides:change', { bubbles: true, detail: { index: i, total, source: p.source } }));
    }
  }

  // The heading takes focus so a screen reader reads the new card. Scroll only
  // when the deck's top is off screen.
  function focusHeading(slide) {
    if (!slide) return;
    const target = headingOf(slide) ?? slide;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    const deck = sectionRef.current;
    if (!deck) return;
    const top = deck.getBoundingClientRect().top;
    if (top < 60 || top > window.innerHeight * 0.7) {
      deck.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }

  // Switch the deck on right after hydration, before paint.
  useIsoLayoutEffect(() => {
    setTitles(slideRefs.current.map(headingText));
    setEnhanced(true);
    onEnhance?.(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus and the change event run after the new card is on screen.
  useIsoLayoutEffect(() => {
    if (enhanced) runPending();
  });

  // Keyboard, swipe, links to a card and the public API.
  useEffect(() => {
    if (!enhanced) return undefined;
    const deck = sectionRef.current;
    if (!deck) return undefined;
    const track = deck.querySelector(':scope > .slides-track');

    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isFormField(e.target)) return;
      if (e.target.closest?.('[data-slides]') !== deck) return; // a deck inside a card handles its own keys
      const delta = keyDelta(e.key);
      if (!delta) return;
      const current = indexRef.current;
      const target = moveIndex(current, delta, total, opts);
      e.preventDefault();
      if (target === current) return;
      const active = document.activeElement;
      const onDot = dotRefs.current.includes(active);
      const inSlide = slideRefs.current[current]?.contains(active);
      // Back or Next becomes disabled at either end; move focus off it so it is not lost to <body>.
      const onEndButton = (active === backRef.current && target === 0 && !wrap)
        || (active === nextRef.current && target === total - 1 && !wrap);
      go(target, { focus: onDot ? 'dot' : (inSlide || onEndButton) ? 'heading' : null, source: 'key' });
    };

    // Touch and pen only. touch-action: pan-y (CSS) keeps vertical scrolling native.
    let start = null;
    const onDown = (e) => {
      if (e.pointerType === 'mouse' || isFormField(e.target)) return;
      start = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const onUp = (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dir = swipeDirection(e.clientX - start.x, e.clientY - start.y);
      start = null;
      if (!dir) return;
      const target = moveIndex(indexRef.current, dir === 'next' ? 1 : -1, total, opts);
      if (target !== indexRef.current) go(target, { focus: null, source: 'swipe' });
    };
    const onCancel = () => { start = null; };

    // A link to an element inside a card opens that card.
    const showHashTarget = ({ focus = false } = {}) => {
      let id = '';
      try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      if (!id) return;
      const el = document.getElementById(id);
      const i = el ? slideRefs.current.findIndex((s) => s?.contains(el)) : -1;
      if (i >= 0) go(i, { focus: focus ? 'heading' : null, source: 'hash' });
    };
    const onHash = () => showHashTarget({ focus: true });

    deck.addEventListener('keydown', onKey);
    track?.addEventListener('pointerdown', onDown);
    track?.addEventListener('pointerup', onUp);
    track?.addEventListener('pointercancel', onCancel);
    window.addEventListener('hashchange', onHash);
    showHashTarget();

    deck.slidesApi = {
      go: (i, o) => go(i, o),
      next: () => go(moveIndex(indexRef.current, 1, total, opts), { source: 'api' }),
      back: () => go(moveIndex(indexRef.current, -1, total, opts), { source: 'api' }),
      get index() { return indexRef.current; },
      total,
      slides: slideRefs.current.slice(0, total),
    };
    deck.dispatchEvent(new CustomEvent('slides:ready'));

    return () => {
      deck.removeEventListener('keydown', onKey);
      track?.removeEventListener('pointerdown', onDown);
      track?.removeEventListener('pointerup', onUp);
      track?.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('hashchange', onHash);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enhanced, total, wrap, go]);

  const items = slides.map((slide, i) => {
    const on = i === index;
    const props = {
      key: i,
      ref: (el) => { slideRefs.current[i] = el; },
      className: enhanced ? `slide ${on ? 'is-current' : 'is-off'}${on && animate ? ' is-entering' : ''}` : 'slide',
      'aria-roledescription': 'slide',
      'aria-label': progressLabel(i, total, labelPrefix),
    };
    if (enhanced && !on) {
      props.inert = true;
      props['aria-hidden'] = 'true';
    }
    if (typeof slide === 'string') {
      // Built card HTML. React leaves it as is; the browser reads it back from the page.
      props.dangerouslySetInnerHTML = { __html: slide };
      props.suppressHydrationWarning = true;
      return h('li', props);
    }
    return h('li', props, slide);
  });
  const track = h('ol', { className: 'slides-track', key: 'track' }, items);
  // Always an array with keys, so the track keeps its DOM when the controls appear.
  if (!enhanced) return [track];

  const can = canMove(index, total, opts);
  const bar = h('div', { className: 'slides-controls', key: 'controls', hidden: total < 2 },
    h('button', {
      type: 'button', className: 'btn sm slides-back', ref: backRef, disabled: !can.back,
      onClick: () => go(moveIndex(indexRef.current, -1, total, opts), { focus: 'heading', source: 'button' }),
    }, h('span', { 'aria-hidden': 'true' }, '←'), ' Back'),
    h('div', { className: 'slides-mid' },
      h('div', { className: 'slides-dots', role: 'group', 'aria-label': 'Choose a card' },
        slides.map((_, i) => h('button', {
          key: i,
          type: 'button',
          className: 'slides-dot',
          ref: (el) => { dotRefs.current[i] = el; },
          'aria-label': `${progressLabel(i, total, labelPrefix)}${titles[i] ? `: ${titles[i]}` : ''}`,
          'aria-current': i === index ? 'true' : undefined,
          onClick: () => go(i, { focus: 'heading', source: 'dot' }),
        }))),
      h('p', { className: 'slides-count', 'aria-live': 'polite' }, progressLabel(index, total, labelPrefix))),
    h('button', {
      type: 'button', className: 'btn sm slides-next', ref: nextRef, disabled: !can.next,
      onClick: () => go(moveIndex(indexRef.current, 1, total, opts), { focus: 'heading', source: 'button' }),
    }, 'Next ', h('span', { 'aria-hidden': 'true' }, '→')));
  return controls === 'top' ? [bar, track] : [track, bar];
}

// The whole <section>, for a deck inside a larger React tree.
export function SlideDeck({ label, slides, className = '', labelPrefix = '', start, id, fit, controls, wrap = false }) {
  const sectionRef = useRef(null);
  const [enhanced, setEnhanced] = useState(false);
  const classes = ['slides', className, enhanced && 'is-enhanced', enhanced && fit === 'each' && 'fit-each'].filter(Boolean).join(' ');
  return h('section', {
    ref: sectionRef,
    id,
    className: classes,
    'data-slides': '',
    'aria-roledescription': 'carousel',
    'aria-label': label,
    'data-slides-label-prefix': labelPrefix || undefined,
    'data-start': start || undefined,
    'data-slides-fit': fit === 'each' ? 'each' : undefined,
    'data-slides-controls': controls === 'top' ? 'top' : undefined,
    'data-slides-wrap': wrap ? '' : undefined,
  }, h(DeckBody, { slides, labelPrefix, start, wrap, controls, sectionRef, onEnhance: setEnhanced }));
}

// Props for a deck island, read from a built <section data-slides>: its
// settings from data attributes, its cards from the page itself.
export function islandProps(section) {
  const track = section.querySelector(':scope > .slides-track');
  const slides = track ? [...track.children].filter((el) => el.classList.contains('slide')).map((li) => li.innerHTML) : [];
  return {
    slides,
    labelPrefix: section.dataset.slidesLabelPrefix ?? '',
    start: section.dataset.start,
    wrap: section.hasAttribute('data-slides-wrap'),
    controls: section.dataset.slidesControls,
    fit: section.dataset.slidesFit,
  };
}

// A deck hydrated into its own built <section>. The section is not rendered by
// React, so its "is-enhanced" and "fit-each" classes are set here.
export function DeckIsland({ section, slides, labelPrefix, start, wrap, controls, fit }) {
  const sectionRef = useRef(section);
  const onEnhance = useCallback((on) => {
    section.classList.toggle('is-enhanced', on);
    section.classList.toggle('fit-each', on && fit === 'each');
  }, [section, fit]);
  return h(DeckBody, { slides, labelPrefix, start, wrap, controls, sectionRef, onEnhance });
}
