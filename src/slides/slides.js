// Hydrates every built slide deck (<section data-slides>, lib/slides.js) with the
// React deck in deck.js. The cards are read back from the page, so the browser's
// first render matches the built HTML exactly. Without this script each deck
// stays a plain list of cards, so nothing is hidden from readers without JS.
//
// Optional attributes on the deck:
//   data-slides-label-prefix="Stage"   progress reads "Stage 2 of 6"
//   data-start="3"                     1-based slide to show first
//   data-slides-wrap                   Next on the last slide goes to the first
//   data-slides-controls="top"         put Back, dots and Next above the cards
//   data-slides-fit="each"             each slide keeps its own height (default: all as tall as the tallest)
//
// Decks rendered by a larger React tree (inside [data-owns-decks], such as the
// home pipeline cards) are hydrated by that tree, not here.
import '../styles/slides.css';
import { createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { DeckIsland, islandProps, deckReady } from './deck.js';

export { deckReady };

const roots = new WeakMap();

// Returns a promise of the deck's API (deck.js), or null for a deck this script does not own.
export function hydrateDeck(section) {
  if (roots.has(section)) return deckReady(section);
  if (section.closest('[data-owns-decks]')) return null;
  const props = islandProps(section);
  if (!props.slides.length) return null;
  roots.set(section, hydrateRoot(section, createElement(DeckIsland, { section, ...props })));
  return deckReady(section);
}

export function hydrateSlides(root = document) {
  const decks = root.matches?.('[data-slides]') ? [root] : [];
  decks.push(...root.querySelectorAll('[data-slides]'));
  return decks.map(hydrateDeck).filter(Boolean);
}

// Decks added later (the guided tour shows its screens from a <template>) are
// hydrated as they enter the page.
if (typeof document !== 'undefined') {
  hydrateSlides(document);
  new MutationObserver((records) => {
    for (const r of records) {
      for (const node of r.addedNodes) if (node.nodeType === 1) hydrateSlides(node);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
