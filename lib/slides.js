// Build-time markup for a slide deck. The deck is a React component
// (src/slides/deck.js) rendered here with react-dom/server into a built
// <section data-slides>; src/slides/slides.js hydrates it in the browser.
// Without JS it is a plain ordered list of cards.
//
//   slideDeck({ label, slides: [html, ...], className, labelPrefix, start, id })
//     label        accessible name of the carousel (required)
//     slides       one HTML string per slide, each holding one idea
//     className    extra classes on the section
//     labelPrefix  word before the count, e.g. "Stage" -> "Stage 2 of 6"
//     start        1-based slide to show first
//     id           id on the section
//     fit          "each" lets every slide keep its own height
//     controls     "top" puts Back, dots and Next above the cards
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { DeckIsland } from '../src/slides/deck.js';

const esc = (value) =>
  String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function slideDeck({ label, slides, className = '', labelPrefix = '', start, id, fit, controls }) {
  if (!label) throw new Error('slideDeck: label is required');
  const list = (slides ?? []).filter((s) => typeof s === 'string' && s.trim());
  if (!list.length) return '';
  const attrs = [
    id ? ` id="${esc(id)}"` : '',
    labelPrefix ? ` data-slides-label-prefix="${esc(labelPrefix)}"` : '',
    start ? ` data-start="${esc(start)}"` : '',
    fit === 'each' ? ' data-slides-fit="each"' : '',
    controls === 'top' ? ' data-slides-controls="top"' : '',
  ].join('');
  // No whitespace between the section and its React content: hydrateRoot
  // expects the section's children to be exactly what the component renders.
  const body = renderToString(createElement(DeckIsland, { section: null, slides: list, labelPrefix, start, fit, controls }));
  return `<section class="slides${className ? ` ${esc(className)}` : ''}" data-slides aria-roledescription="carousel" aria-label="${esc(label)}"${attrs}>${body}</section>`;
}
