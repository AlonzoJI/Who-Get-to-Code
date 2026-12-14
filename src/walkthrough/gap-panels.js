// Build-time stage gap panels for walkthrough.html.
//   <!-- @gap-panel <n> -->  one stage, one panel per group type (race open, the rest folded)
// Reuses the home page renderer (src/pipeline/stage-panel.js), so every number comes
// from data/pipeline.json. Each group type carries its own baseline source, since the
// panel itself only cites the stage's source.
import { esc } from '../../lib/render.js';
import { slideDeck } from '../../lib/slides.js';
import { comparableDimensions, baselineRecords, scaleMax, hasEstimates } from '../pipeline/representation.js';
import { renderStagePanel, findStage, estimateLegendItem } from '../pipeline/stage-panel.js';

function baselineSource(pipeline, dimensionId) {
  const base = [...new Map(baselineRecords(pipeline, dimensionId).map((r) => [`${r.url}|${r.data_year}`, r])).values()];
  return base
    .map((r) => `<a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.source_short ?? r.source)}, ${esc(r.data_year ?? r.year)}</a>`)
    .join('; ');
}

const legend = (pipeline) => `<ul class="gv-legend" aria-label="How to read each panel">
    <li><i class="k-dot" aria-hidden="true"></i>Share of the people at this stage</li>
    <li><i class="k-base" aria-hidden="true"></i>Share of all public high school students</li>
    <li><i class="k-dot k-below" aria-hidden="true"></i>Below its high school share</li>
    <li><i class="k-dot k-hollow" aria-hidden="true"></i>Derived from more than one published figure</li>
    <li><span class="gv-flag gv-flag-proxy">Proxy</span><span>Measures something close instead. The note says what.</span></li>
    ${hasEstimates(pipeline) ? estimateLegendItem : ''}
  </ul>`;

// One slide per group type (race, gender, income), so each card holds one idea.
// options.idPrefix keeps element ids unique when a page holds the same stage twice (the guided tour).
export function gapPanels(pipeline, n, { idPrefix = `wt${n}`, headingLevel = 3 } = {}) {
  const stage = findStage(pipeline, n);
  if (!stage) return '';
  const dims = comparableDimensions(pipeline);
  const slides = dims.map((d) => {
    const panel = renderStagePanel(pipeline, stage, d.id, {
      max: scaleMax(pipeline, d.id),
      headingLevel,
      idPrefix,
      title: `By ${d.label.toLowerCase()}`,
    });
    const base = baselineSource(pipeline, d.id);
    return `${panel}
      <p class="chart-src wt-gap-base"><span>High school share: ${base || 'no published source'}</span></p>`;
  });
  return `<div class="wt-gap">
    <p class="wt-gap-lead">Who is at stage ${esc(stage.n)}, compared with all public high school students. This stage counts its own group of people in its own year.</p>
    ${legend(pipeline)}
    ${slideDeck({ label: `Stage ${stage.n} by group type`, slides, className: 'wt-gap-deck', labelPrefix: 'Group type' })}
  </div>`;
}
