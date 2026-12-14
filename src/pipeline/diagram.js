// Home page pipeline: one slide card per stage (src/pipeline/stage-card.js).
// The build renders the cards for the default group, so the page reads without
// JS. This script shows the category switch and group picker, remembers the
// choice in localStorage and redraws the cards in place as it changes. Each
// stage stands alone; nothing connects one card to the next.
import '../styles/pipeline.css';
import '../slides/slides.js';
import pipeline from '../../data/pipeline.json';
import { columns, isUsable } from './representation.js';
import { normalizeSelection } from './cards.js';
import { renderStageCard, groupOptions } from './stage-card.js';
import { isUnsourcedPlaceholder, loadDatapoints } from '../data-client.js';

// data/barriers.json is optional. When it is absent the cards show no barriers.
const barrierFiles = import.meta.glob('../../data/barriers.json', { eager: true, import: 'default' });
const barriers = Object.values(barrierFiles)[0] ?? null;

export const VIEW_KEY = 'wgc-pipeline-view';

export function mountPipeline(root) {
  const controls = root.querySelector('[data-pc-controls]');
  const slots = [...root.querySelectorAll('.pc-slot[data-stage]')];
  if (!controls || !slots.length) return null;
  const select = controls.querySelector('#pc-group');
  const radios = [...controls.querySelectorAll('input[name="pc-dim"]')];

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(VIEW_KEY) ?? 'null'); } catch (e) {}
  let state = normalizeSelection(pipeline, saved);

  controls.hidden = false;
  root.querySelector('.pc-nojs')?.remove();

  function save() {
    try { localStorage.setItem(VIEW_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function draw() {
    for (const slot of slots) {
      const stage = pipeline.stages.find((s) => s.id === slot.dataset.stage);
      if (stage) slot.innerHTML = renderStageCard(pipeline, stage, state, barriers);
    }
  }

  function syncControls() {
    for (const r of radios) r.checked = r.value === state.dimension;
    const dim = pipeline.dimensions.find((d) => d.id === state.dimension);
    select.innerHTML = groupOptions(dim, state.group);
  }

  controls.addEventListener('change', (e) => {
    if (e.target.name === 'pc-dim') {
      state = normalizeSelection(pipeline, { dimension: e.target.value });
      syncControls();
    } else if (e.target === select) {
      state = normalizeSelection(pipeline, { dimension: state.dimension, group: select.value });
    } else return;
    save();
    draw();
  });

  syncControls();
  draw();
  return { redraw: draw, get state() { return state; } };
}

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
  const widget = mountPipeline(mount);
  // loadDatapoints refuses a database seeded before this build, so live values
  // only replace the build's when they match it (lib/seed-match.js).
  if (widget) {
    loadDatapoints().then((byId) => {
      if (byId && mergeApiRates(byId)) widget.redraw();
    });
  }
}
