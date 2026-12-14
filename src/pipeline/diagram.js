// Stage-by-stage gap view for the outcomes pipeline. Each stage is its own panel
// with its own population and year. In each panel a group's share at that stage
// sits beside its share of all high school students. Stages are never connected,
// because each one counts different people in a different year.
// Model in representation.js, one panel's markup in stage-panel.js.
import '../styles/pipeline.css';
import pipeline from '../../data/pipeline.json';
import { columns, comparableDimensions, baselineRecords, scaleMax, isUsable } from './representation.js';
import { renderStagePanel, estimateLegendItem } from './stage-panel.js';
import { isUnsourcedPlaceholder, loadDatapoints } from '../data-client.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function mountPipeline(root) {
  const dims = comparableDimensions(pipeline);
  const state = { dimension: dims.some((d) => d.id === 'race') ? 'race' : dims[0].id };

  root.replaceChildren();
  root.classList.add('engine', 'gv');

  // group type switcher
  const bar = document.createElement('div');
  bar.className = 'eng-bar';
  bar.innerHTML = `<fieldset class="seg">
      <legend class="label">Compare by</legend>
      ${dims.map((d) => `<input type="radio" name="gv-dim" id="gv-dim-${esc(d.id)}" value="${esc(d.id)}"${d.id === state.dimension ? ' checked' : ''}><label for="gv-dim-${esc(d.id)}">${esc(d.short)}</label>`).join('')}
    </fieldset>`;

  const key = document.createElement('div');
  key.className = 'gv-key';
  const grid = document.createElement('div');
  grid.className = 'gv-grid';
  root.append(bar, key, grid);

  function renderKey() {
    const base = [...new Map(baselineRecords(pipeline, state.dimension).map((r) => [`${r.url}|${r.data_year}`, r])).values()];
    const baseSrc = base.map((r) =>
      `<a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.source_short ?? r.source)}, ${esc(r.data_year ?? r.year)}</a>`).join('; ');
    key.innerHTML = `<ul class="gv-legend" aria-label="How to read each stage">
        <li><i class="k-dot" aria-hidden="true"></i>Share of the people at this stage</li>
        <li><i class="k-base" aria-hidden="true"></i><span>Share of all public high school students${baseSrc ? ` (${baseSrc})` : ''}</span></li>
        <li><i class="k-dot k-below" aria-hidden="true"></i>Below its high school share</li>
        <li><i class="k-dot k-hollow" aria-hidden="true"></i>Derived from more than one published figure</li>
        <li><span class="gv-flag gv-flag-proxy">Proxy</span><span>Measures something close instead. The note says what.</span></li>
        ${estimateLegendItem}
      </ul>`;
  }

  function draw() {
    renderKey();
    const max = scaleMax(pipeline, state.dimension);
    grid.innerHTML = pipeline.stages.map((s) => renderStagePanel(pipeline, s, state.dimension, { max })).join('');
  }

  bar.addEventListener('change', (e) => {
    if (e.target.name !== 'gv-dim') return;
    state.dimension = e.target.value;
    draw();
  });
  // Colors come from CSS tokens, so the theme toggle restyles the marks; redraw
  // anyway so any future theme-dependent markup stays in step.
  window.addEventListener('themechange', () => draw());

  draw();
  return { redraw: () => draw() };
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

const mount = document.getElementById('pipeline-diagram');
if (mount) {
  const widget = mountPipeline(mount);
  loadDatapoints().then((byId) => {
    if (byId && mergeApiRates(byId)) widget.redraw();
  });
}
