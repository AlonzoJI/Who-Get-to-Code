// Build-time markup for a slide deck. Without JS it is a plain ordered list of
// cards; src/slides/slides.js turns every [data-slides] into one card at a time.
//
//   slideDeck({ label, slides: [html, ...], className, labelPrefix, start, id })
//     label        accessible name of the carousel (required)
//     slides       one HTML string per slide, each holding one idea
//     className    extra classes on the section
//     labelPrefix  word before the count, e.g. "Stage" -> "Stage 2 of 6"
//     start        1-based slide to show first
//     id           id on the section
//     slideAttrs   optional array of extra attribute strings, one per slide
//     fit          "each" lets every slide keep its own height
//     controls     "top" puts Back, dots and Next above the cards
const esc = (value) =>
  String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function slideDeck({ label, slides, className = '', labelPrefix = '', start, id, slideAttrs = [], fit, controls }) {
  if (!label) throw new Error('slideDeck: label is required');
  const list = (slides ?? []).filter((s) => typeof s === 'string' && s.trim());
  if (!list.length) return '';
  const total = list.length;
  const attrs = [
    id ? ` id="${esc(id)}"` : '',
    labelPrefix ? ` data-slides-label-prefix="${esc(labelPrefix)}"` : '',
    start ? ` data-start="${esc(start)}"` : '',
    fit === 'each' ? ' data-slides-fit="each"' : '',
    controls === 'top' ? ' data-slides-controls="top"' : '',
  ].join('');
  const prefix = labelPrefix ? `${labelPrefix} ` : '';
  return `<section class="slides${className ? ` ${esc(className)}` : ''}" data-slides aria-roledescription="carousel" aria-label="${esc(label)}"${attrs}>
      <ol class="slides-track">${list
        .map((html, i) => `
        <li class="slide" aria-roledescription="slide" aria-label="${esc(`${prefix}${i + 1} of ${total}`)}"${slideAttrs[i] ? ` ${slideAttrs[i]}` : ''}>${html}</li>`)
        .join('')}
      </ol>
    </section>`;
}
