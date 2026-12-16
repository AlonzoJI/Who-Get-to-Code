// Build-time HTML for the systemic barriers (data/barriers.json). Pure, no DOM and
// no file reads, so the home page marker and the tour share it and tests can call it.
//
//   barriersSection(barriers, { readingPages })      intro line plus the deck (<!-- @barriers -->)
//   barrierDeck(barriers, { readingPages, label, headingLevel })  one slide card per category
//
// readingPages maps a reading id from data/readings.json to the page that shows its
// From class card (src/barriers/pages.js builds it from the pages at build time).
// Without JS the deck is a plain list of three cards; src/slides/slides.js shows one at a time.
import { slideDeck } from '../../lib/slides.js';
import { pageHref } from '../../lib/urls.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ext = (url, text) => `<a href="${esc(url)}" rel="noopener" target="_blank">${text}</a>`;
const citeWithPages = (r) => `${esc(r.cite)}, ${esc(r.pages)}`;

function readMore(barrier, readingPages) {
  const links = [
    ...(barrier.readings ?? []).map((r) => {
      const href = r.reading_id && readingPages[r.reading_id] ? pageHref(readingPages[r.reading_id]) : null;
      return href ? `<a href="${esc(href)}">${esc(r.cite)} From class card</a>` : '';
    }),
    ...(barrier.studies ?? []).map((s) => (s.url ? ext(s.url, `${esc(s.cite)} study`) : '')),
  ].filter(Boolean);
  if (!links.length) return '';
  return `<p class="bar-more"><span class="bar-k">Read more</span> ${links.join('<span class="bar-sep" aria-hidden="true"> · </span>')}</p>`;
}

function barrierItem(barrier, h, readingPages) {
  const readings = (barrier.readings ?? [])
    .map((r) => `<p class="bar-read"><span class="bar-k">From class</span> ${citeWithPages(r)}. ${esc(r.shows ?? '')}</p>`)
    .join('');
  return `
          <li class="bar-item" data-barrier="${esc(barrier.id)}">
            <h${h + 1} class="bar-t">${esc(barrier.title)}</h${h + 1}>
            <p class="bar-s">${esc(barrier.sentence)}</p>
            <p class="bar-school"><span class="bar-k">In a school</span> ${esc(barrier.in_school)}</p>
            ${readings}
            ${readMore(barrier, readingPages)}
          </li>`;
}

// One line under each card naming every reading (with pages) and every study it cites.
export function sourceLine(category) {
  const unique = (list) => [...new Set(list)];
  const readings = unique(category.barriers.flatMap((b) => (b.readings ?? []).map(citeWithPages)));
  const studies = unique(category.barriers.flatMap((b) => (b.studies ?? []).map((s) => (s.url ? ext(s.url, esc(s.cite)) : esc(s.cite)))));
  return `<p class="chart-src bar-src"><span><span class="bar-k">Class readings</span> ${readings.join('; ')}.</span> <span><span class="bar-k">Studies</span> ${studies.join('; ')}.</span> <span>Full references are on the <a href="sources#bib-title">Methods and sources page</a>.</span></p>`;
}

function categoryCard(category, h, readingPages) {
  return `
      <div class="bar-card" data-dimension="${esc(category.dimension ?? category.id)}">
        <h${h} class="bar-cat">${esc(category.label)}</h${h}>
        <p class="bar-sum">${esc(category.summary)}</p>
        <ul class="bar-list">${category.barriers.map((b) => barrierItem(b, h, readingPages)).join('')}
        </ul>
        ${sourceLine(category)}
      </div>`;
}

export function barrierDeck(barriers, { readingPages = {}, label = 'Barriers by group', headingLevel = 3, className = '' } = {}) {
  if (!barriers?.categories?.length) return '';
  return slideDeck({
    label,
    className: `barrier-deck${className ? ` ${className}` : ''}`,
    fit: 'each',
    slides: barriers.categories.map((c) => categoryCard(c, headingLevel, readingPages)),
  });
}

export function barriersSection(barriers, opts = {}) {
  if (!barriers) return '';
  return `<p class="lede">${esc(barriers.intro)}</p>
        ${barrierDeck(barriers, opts)}`;
}
