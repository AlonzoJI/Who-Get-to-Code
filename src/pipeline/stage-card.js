// Home page stage cards as HTML strings. Pure (no DOM), so the build renders the
// no-JS version and the browser re-renders a card when the group changes.
//
//   pipelineControls(pipeline, selection)          category switch and group picker (hidden until JS)
//   renderStageCard(pipeline, stage, selection, barriers)  the inside of one card
//   stageCardDeck(pipeline, selection, barriers)   six cards in a slide deck (lib/slides.js)
//
// Every number comes from a record in data/pipeline.json. Model in cards.js.
import { slideDeck } from '../../lib/slides.js';
import { stageCardModel, normalizeSelection } from './cards.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const estBadge = '<span class="badge-est">Estimate</span>';
const proxyBadge = '<span class="gv-flag gv-flag-proxy">Proxy</span>';
const sourceLink = (r) =>
  `<a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.source_short ?? r.source)}, ${esc(r.data_year ?? r.year)}</a>`;

export function pipelineControls(pipeline, selection) {
  const sel = normalizeSelection(pipeline, selection);
  const dims = pipeline.dimensions.filter((d) => d.id !== 'all');
  const dim = dims.find((d) => d.id === sel.dimension);
  return `<div class="pc-controls" data-pc-controls hidden>
    <fieldset class="seg">
      <legend class="label">Compare by</legend>
      ${dims.map((d) => `<input type="radio" name="pc-dim" id="pc-dim-${esc(d.id)}" value="${esc(d.id)}"${d.id === sel.dimension ? ' checked' : ''}><label for="pc-dim-${esc(d.id)}">${esc(d.short)}</label>`).join('')}
    </fieldset>
    <div class="pc-pick">
      <label class="label" for="pc-group">Group</label>
      <select id="pc-group" class="pc-select">${groupOptions(dim, sel.group)}</select>
    </div>
  </div>`;
}

export const groupOptions = (dim, selected) =>
  dim.groups.map((g) => `<option value="${esc(g.id)}"${g.id === selected ? ' selected' : ''}>${esc(g.label)}</option>`).join('');

function dots(period, model) {
  if (!period.grid) return '';
  const cells = period.grid.flatMap((g, gi) => Array.from({ length: g.count }, () =>
    `<i class="${g.key === model.key ? 'is-sel' : `g${gi % 2}`}"></i>`)).join('');
  const others = period.grid.filter((g) => g.key !== model.key).map((g) => `${g.label} ${g.count}`).join(', ');
  const mine = period.grid.find((g) => g.key === model.key);
  const label = `100 dots, one for each 1 in 100 at this stage. ${mine.label}: ${mine.count}. Other groups: ${others}.${period.kind === 'estimate' ? ' These are estimates.' : period.kind === 'proxy' ? ' These come from a proxy that measures something close.' : ''}`;
  return `<figure class="pc-dots-fig">
      <div class="pc-dots${period.kind === 'estimate' ? ' is-estimate' : ''}" role="img" aria-label="${esc(label)}">${cells}</div>
      <figcaption class="pc-dots-cap${period.kind === 'estimate' ? ' is-estimate' : ''}"><i class="is-sel" aria-hidden="true"></i>${esc(mine.label)} <i class="g0" aria-hidden="true"></i><i class="g1" aria-hidden="true"></i>Other groups. Each dot is 1 in 100.</figcaption>
    </figure>`;
}

function figure(period, model) {
  const row = period.row;
  if (period.kind === 'missing') {
    return `<p class="pc-none">No figure for ${esc(model.groupLabel)} at this stage.${row?.gap ? ` ${esc(row.gap)}` : ''}</p>`;
  }
  if (period.kind === 'no-difference') {
    return `<div class="pc-nodiff">
      <p class="pc-big-line"><span class="pc-big-word">No difference assumed</span> ${estBadge}</p>
      <p class="pc-why">${esc(period.reason)}</p>
      <p class="gv-est">${esc(row.estimate)} <a href="sources.html#est-${esc(row.record.id)}">See the inputs</a></p>
    </div>`;
  }
  const badge = period.kind === 'estimate' ? ` ${estBadge}` : period.kind === 'proxy' ? ` ${proxyBadge}` : '';
  const stageFig = `<div class="pc-fig">
        <p class="label">At this stage</p>
        <p class="pc-big"><b>${esc(period.countText)}</b> <span>of every 100</span></p>
        <p class="pc-exact">${esc(row.display)}${row.derived ? ' (derived)' : ''}${badge}</p>
      </div>`;
  const baseFig = period.compare ? `<div class="pc-fig pc-fig-base">
        <p class="label">All public high school students</p>
        <p class="pc-big"><b>${esc(period.baseCountText)}</b> <span>of every 100</span></p>
        <p class="pc-exact">${esc(row.baseDisplay)}</p>
      </div>` : '';
  const notes = [
    period.compare ? `<p class="pc-gap is-${esc(row.direction)}">${esc(model.groupLabel)}. ${esc(row.compare)}</p>` : '',
    period.reason ? `<p class="pc-why">${esc(period.reason)}</p>` : '',
    row.proxy ? `<p class="gv-proxy">${proxyBadge} ${esc(row.proxy)}</p>` : '',
    row.estimate ? `<p class="gv-est"><span class="visually-hidden">How it was estimated: </span>${esc(row.estimate)} <a href="sources.html#est-${esc(row.record.id)}">See the inputs</a></p>` : '',
  ].join('');
  return `<div class="pc-compare${period.compare ? '' : ' is-single'}">${stageFig}${baseFig}</div>${notes}${dots(period, model)}`;
}

function barrierList(model, h) {
  if (!model.barriers.length) return '';
  return `<div class="pc-barriers">
      <h${h + 1} class="pc-sub">What gets in the way</h${h + 1}>
      <ul>${model.barriers.map((b) => {
        const reading = b.readings?.[0];
        const study = b.studies?.[0];
        const cites = [
          reading ? `<span class="bar-k">From class</span> ${esc(reading.cite)}${reading.pages ? `, ${esc(reading.pages)}` : ''}` : '',
          study ? (study.url ? `<a href="${esc(study.url)}" rel="noopener" target="_blank">${esc(study.cite)}</a>` : esc(study.cite)) : '',
        ].filter(Boolean).join('. ');
        return `<li><b>${esc(b.title)}.</b> ${esc(b.sentence)}${cites ? ` <span class="pc-cite">${cites}</span>` : ''}</li>`;
      }).join('')}</ul>
    </div>`;
}

export function renderStageCard(pipeline, stage, selection, barriers, { headingLevel = 3, idPrefix = 'pc' } = {}) {
  const model = stageCardModel(pipeline, stage, selection, barriers);
  const h = Math.min(5, Math.max(2, headingLevel));
  const id = `${idPrefix}-${esc(stage.id)}`;
  const many = model.periods.length > 1;
  const periods = model.periods.map((p) => `<div class="pc-period">
      ${many ? `<h${h + 1} class="pc-sub">${esc(p.label)}${p.year ? ` <span>${esc(p.year)}</span>` : ''}</h${h + 1}>` : ''}
      ${figure(p, model)}
    </div>`).join('');
  const sources = [
    model.sources.length ? `Source${model.sources.length > 1 ? 's' : ''}: ${model.sources.map(sourceLink).join('; ')}` : '',
    model.baseSources.length ? `High school share: ${model.baseSources.map(sourceLink).join('; ')}` : '',
  ].filter(Boolean).join('. ');
  return `<article class="pc-card" aria-labelledby="${id}-title">
    <header class="pc-head">
      <p class="eyebrow">Stage ${esc(stage.n)} of ${esc(String(pipeline.stages.length).padStart(2, '0'))}</p>
      <h${h} class="pc-title" id="${id}-title">${esc(stage.title)}</h${h}>
      <p class="pc-who"><span class="label">Who is counted</span> ${esc(stage.population)}</p>
      <p class="pc-year"><span class="label">Year</span> ${model.years.length ? esc(model.years.join(' and ')) : 'No figure'}. This stage counts its own group in its own year.</p>
      <p class="pc-group"><span class="label">Showing</span> ${esc(model.groupLabel)}</p>
    </header>
    <div class="pc-periods${many ? ' is-two' : ''}">${periods}</div>
    ${barrierList(model, h)}
    <p class="chart-src pc-src">${sources ? `<span>${sources}</span>` : '<span>No source for this group at this stage.</span>'}</p>
  </article>`;
}

export function stageCardDeck(pipeline, selection, barriers) {
  return slideDeck({
    label: 'Pipeline stages',
    labelPrefix: 'Stage',
    className: 'pc-deck',
    fit: 'each',
    controls: 'top',
    id: 'pipeline-cards',
    slides: pipeline.stages.map((s) => `<div class="pc-slot" data-stage="${esc(s.id)}">${renderStageCard(pipeline, s, selection, barriers)}</div>`),
  });
}

// The whole home page block: controls, a key, the no-JS note and the deck.
export function pipelineView(pipeline, barriers, selection = null) {
  const sel = normalizeSelection(pipeline, selection);
  const dim = pipeline.dimensions.find((d) => d.id === sel.dimension);
  const label = dim.groups.find((g) => g.id === sel.group)?.label ?? sel.group;
  return `<div id="pipeline-view" class="pc-view">
    ${pipelineControls(pipeline, sel)}
    <p class="pc-nojs">These cards show ${esc(label)} students. The table below lists every group at every stage.</p>
    <ul class="pc-legend" aria-label="How to read each card">
      <li><i class="k-sel" aria-hidden="true"></i><span>Dots in color are the group you picked. Each dot is 1 in 100 people at that stage.</span></li>
      <li>${estBadge}<span>Calculated from published numbers with a stated assumption. Never compared with the high school share.</span></li>
      <li>${proxyBadge}<span>Measures something close instead. The note says what. Never compared with the high school share.</span></li>
    </ul>
    ${stageCardDeck(pipeline, sel, barriers)}
  </div>`;
}
