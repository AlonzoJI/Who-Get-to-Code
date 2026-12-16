// Home page pipeline: one slide card per stage (React components in pipeline-view.js).
// The build renders the cards for the default group, so the page reads without
// JS. This script hydrates them: the category switch and group picker appear,
// the choice is remembered in localStorage (wgc-pipeline-view) and the cards
// redraw as it changes. Each stage stands alone; nothing connects one card to the next.
import '../styles/pipeline.css';
import '../slides/slides.js';
import { createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import pipeline from '../../data/pipeline.json';
import { columns, isUsable } from './representation.js';
import { PipelineView, VIEW_KEY } from './pipeline-view.js';
import { isUnsourcedPlaceholder, loadDatapoints } from '../data-client.js';

export { VIEW_KEY };

// data/barriers.json is optional. When it is absent the cards show no barriers.
const barrierFiles = import.meta.glob('../../data/barriers.json', { eager: true, import: 'default' });
const barriers = Object.values(barrierFiles)[0] ?? null;

// The bundled pipeline.json is the fallback. If the API has newer values for the
// same records, copy them in and redraw.
export function mergeApiRates(byId) {
  let changed = false;
  for (const column of columns(pipeline)) {
    for (const records of Object.values(column.values)) {
      for (const r of records) {
        const d = byId.get(r.id);
        if (!d) continue;
        if (r.verified && isUnsourcedPlaceholder(d)) continue;
        // A database seeded before this build can lag behind it; keep the build's figure.
        if (isUsable(r) && !isUsable(d)) continue;
        const next = {
          value: d.value, year: d.year, verified: d.verified, source: d.source?.title ?? r.source, url: d.source?.url ?? r.url,
          estimate: typeof d.estimate === 'string' ? d.estimate : undefined,
          estimate_inputs: Array.isArray(d.estimateInputs) ? d.estimateInputs : undefined,
          proxy: typeof d.proxy === 'string' ? d.proxy : undefined,
        };
        if (typeof d.value === 'number') next.display = d.display ?? `${d.value}%`;
        for (const [k, v] of Object.entries(next)) {
          if (r[k] !== v) { r[k] = v; changed = true; }
        }
      }
    }
  }
  return changed;
}

const mount = document.getElementById('pipeline-view');
if (mount) {
  const root = hydrateRoot(mount, createElement(PipelineView, { pipeline, barriers, version: 0 }));
  // loadDatapoints refuses a database seeded before this build, so live values
  // only replace the build's when they match it (lib/seed-match.js).
  loadDatapoints().then((byId) => {
    if (byId && mergeApiRates(byId)) root.render(createElement(PipelineView, { pipeline, barriers, version: 1 }));
  });
}
