// One stage of the gap view as an HTML string. Pure (no DOM), so it can run in
// the browser, in the build or in a test, and a walkthrough page can reuse it.
//
//   renderStagePanel(pipeline, stage, dimensionId, options) -> string
//     pipeline     the parsed data/pipeline.json
//     stage        a stage object from pipeline.stages, or its id ("stage-4") or n ("04")
//     dimensionId  "race", "gender" or "income"
//     options.max           top of the share scale (default: scaleMax for the dimension)
//     options.headingLevel  heading level for the stage title (default 3)
//     options.idPrefix      prefix for element ids (default "gv")
//     options.title         heading text in place of the stage title (a slide per group type)
//
// Styles live in src/styles/pipeline.css (.gv-*). Every number comes from a record.
import { stageModel, scaleMax, trackPos } from './representation.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const badge = '<span class="badge-ph">Placeholder data</span>';
const estBadge = '<span class="badge-est">Estimate</span>';
const pct = (n) => `${n.toFixed(2)}%`;

// Legend line for the Estimate badge, shared by the home page and the walkthrough.
export const estimateLegendItem = `<li>${estBadge}<span>Calculated from published numbers with a stated assumption. Never compared with the high school share.</span></li>`;

export function findStage(pipeline, stage) {
  if (typeof stage === 'object' && stage) return stage;
  return pipeline.stages.find((s) => s.id === stage || s.n === stage || Number(s.n) === Number(stage)) ?? null;
}

function track(row, max) {
  const dot = trackPos(row.value, max);
  const base = row.baseValue === null ? null : trackPos(row.baseValue, max);
  const gap = base === null ? '' : `<span class="gv-gap" style="left:${pct(Math.min(dot, base))};width:${pct(Math.abs(dot - base))}"></span>`;
  return `<div class="gv-track" aria-hidden="true">${gap}${
    base === null ? '' : `<span class="gv-base" style="left:${pct(base)}"></span>`
  }<span class="gv-dot${row.derived ? ' is-derived' : ''}${row.estimate ? ' is-estimate' : ''}" style="left:${pct(dot)}"></span></div>`;
}

function rowHtml(row, max) {
  if (row.missing) {
    return `<li class="gv-row is-missing">
      <div class="gv-line"><span class="gv-name">${esc(row.group.label)}</span><span class="gv-val gv-none">No figure</span></div>
      <p class="gv-cmp">${esc(row.gap ?? 'No published figure for this group at this stage.')}</p>
      ${badge}
    </li>`;
  }
  const flags = [
    row.derived ? '<span class="gv-flag">Derived</span>' : '',
    row.proxy ? '<span class="gv-flag gv-flag-proxy">Proxy</span>' : '',
    row.estimate ? estBadge : '',
  ].join('');
  if (row.record?.no_difference_assumed === true) {
    return `<li class="gv-row is-none is-estimate">
      <div class="gv-line"><span class="gv-name">${esc(row.group.label)}</span><span class="gv-val">${flags}<b>No difference assumed</b></span></div>
      <p class="gv-est"><span class="visually-hidden">How it was estimated: </span>${esc(row.estimate)} <a href="sources.html#est-${esc(row.record.id)}">See the inputs</a></p>
    </li>`;
  }
  return `<li class="gv-row is-${row.direction ?? 'none'}${row.estimate ? ' is-estimate' : ''}">
      <div class="gv-line"><span class="gv-name">${esc(row.group.label)}</span><span class="gv-val">${flags}<b>${esc(row.display)}</b></span></div>
      ${track(row, max)}
      <p class="gv-cmp">${esc(row.compare)}</p>
      ${row.proxy ? `<p class="gv-proxy"><span class="gv-flag gv-flag-proxy" aria-hidden="true">Proxy</span> ${esc(row.proxy)}</p>` : ''}
      ${row.estimate ? `<p class="gv-est"><span class="visually-hidden">How it was estimated: </span>${esc(row.estimate)} <a href="sources.html#est-${esc(row.record.id)}">See the inputs</a></p>` : ''}
    </li>`;
}

export function renderStagePanel(pipeline, stageRef, dimensionId, options = {}) {
  const stage = findStage(pipeline, stageRef);
  if (!stage) return '';
  const { max = scaleMax(pipeline, dimensionId), headingLevel = 3, idPrefix = 'gv', title = stage.title } = options;
  const h = Math.min(6, Math.max(2, headingLevel));
  const model = stageModel(pipeline, stage, dimensionId);
  const id = `${idPrefix}-${esc(stage.id)}-${esc(dimensionId)}`;

  const periods = model.periods.map((p) => `
    ${p.label ? `<h${h + 1} class="gv-period">${esc(p.label)}${p.years.length ? ` <span>${esc(p.years.join(' and '))}</span>` : ''}</h${h + 1}>` : ''}
    <ul class="gv-rows">${p.rows.map((row) => rowHtml(row, max)).join('')}</ul>`).join('');

  const sources = model.sources.map((r) =>
    `<a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.source_short ?? r.source)}, ${esc(r.data_year ?? r.year)}</a>`);

  return `<article class="gv-panel" id="${id}" aria-labelledby="${id}-title">
    <header class="gv-head">
      <span class="gv-n">${esc(stage.n)}</span>
      <h${h} class="gv-title" id="${id}-title">${esc(title)}</h${h}>
      <p class="gv-pop">${esc(stage.population)}</p>
      <p class="gv-year"><span class="label">Year</span> ${model.years.length ? esc(model.years.join(' and ')) : 'No published figure'}</p>
    </header>
    ${periods}
    <p class="chart-src gv-src">${sources.length ? `<span>Source${sources.length > 1 ? 's' : ''}: ${sources.join('; ')}</span>` : '<span>No verified source for this group type yet.</span>'}</p>
  </article>`;
}
