// Build-time HTML for the home page stage cards, rendered from the React
// components in pipeline-view.js with react-dom/server. diagram.js hydrates the
// same components in the browser.
//
//   renderStageCard(pipeline, stage, selection, barriers)  one card (static HTML)
//   pipelineView(pipeline, barriers, selection)           the whole home block, ready to hydrate
//
// Every number comes from a record in data/pipeline.json. Model in cards.js.
import { createElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { PipelineView, StageCard } from './pipeline-view.js';

export function renderStageCard(pipeline, stage, selection, barriers, { headingLevel = 3, idPrefix = 'pc' } = {}) {
  return renderToStaticMarkup(createElement(StageCard, { pipeline, stage, selection, barriers, headingLevel, idPrefix }));
}

// The container is not part of the React tree: diagram.js hydrates its children.
// data-owns-decks tells src/slides/slides.js to leave the deck inside to this tree.
export function pipelineView(pipeline, barriers, selection = null) {
  const body = renderToString(createElement(PipelineView, { pipeline, barriers, selection }));
  return `<div id="pipeline-view" class="pc-view" data-island="pipeline" data-owns-decks>${body}</div>`;
}
