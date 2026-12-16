// Home page stage cards as React components. Shared by the build (react-dom/server
// in stage-card.js) and the browser (hydrateRoot in diagram.js), so the first
// browser render matches the built HTML. Written with createElement, not JSX, so
// Node runs it as is in the build and tests.
//
//   <PipelineControls>  category switch and group picker (hidden until JS)
//   <StageCard>         one card
//   <PipelineView>      controls, key, the no-JS note and the six-card deck
//
// Every number comes from a record in data/pipeline.json. Model in cards.js.
import { createElement as h, Fragment, useEffect, useLayoutEffect, useState } from 'react';
import { stageCardModel, normalizeSelection } from './cards.js';
import { hasEstimates } from './representation.js';
import { SlideDeck } from '../slides/deck.js';

const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

// localStorage key for the chosen group type and group.
export const VIEW_KEY = 'wgc-pipeline-view';

const estBadge = () => h('span', { className: 'badge-est' }, 'Estimate');
const proxyBadge = () => h('span', { className: 'gv-flag gv-flag-proxy' }, 'Proxy');
const ext = { rel: 'noopener', target: '_blank' };
const sourceLink = (r, key) => h('a', { key, href: r.url, ...ext }, `${r.source_short ?? r.source}, ${r.data_year ?? r.year}`);

// [a, b, c] → [a, sep, b, sep, c]
const join = (nodes, sep) => nodes.flatMap((n, i) => (i ? [sep, n] : [n]));
const headingTag = (level) => `h${level}`;

export function PipelineControls({ pipeline, selection, enabled = false, onDimension, onGroup }) {
  const sel = normalizeSelection(pipeline, selection);
  const dims = pipeline.dimensions.filter((d) => d.id !== 'all');
  const dim = dims.find((d) => d.id === sel.dimension);
  return h('div', { className: 'pc-controls', 'data-pc-controls': '', hidden: !enabled },
    h('fieldset', { className: 'seg' },
      h('legend', { className: 'label' }, 'Compare by'),
      dims.map((d) => h(Fragment, { key: d.id },
        h('input', {
          type: 'radio', name: 'pc-dim', id: `pc-dim-${d.id}`, value: d.id,
          checked: d.id === sel.dimension,
          onChange: (e) => { if (e.target.checked) onDimension?.(d.id); },
        }),
        h('label', { htmlFor: `pc-dim-${d.id}` }, d.short)))),
    h('div', { className: 'pc-pick' },
      h('label', { className: 'label', htmlFor: 'pc-group' }, 'Group'),
      h('select', { id: 'pc-group', className: 'pc-select', value: sel.group, onChange: (e) => onGroup?.(e.target.value) },
        dim.groups.map((g) => h('option', { key: g.id, value: g.id }, g.label)))));
}

function Dots({ period, model }) {
  if (!period.grid) return null;
  const mine = period.grid.find((g) => g.key === model.key);
  const others = period.grid.filter((g) => g.key !== model.key).map((g) => `${g.label} ${g.count}`).join(', ');
  const kindNote = period.kind === 'estimate' ? ' These are estimates.' : period.kind === 'proxy' ? ' These come from a proxy that measures something close.' : '';
  const label = `100 dots, one for each 1 in 100 at this stage. ${mine.label}: ${mine.count}. Other groups: ${others}.${kindNote}`;
  const est = period.kind === 'estimate' ? ' is-estimate' : '';
  const cells = period.grid.flatMap((g, gi) => Array.from({ length: g.count }, (_, j) =>
    h('i', { key: `${g.key}-${j}`, className: g.key === model.key ? 'is-sel' : `g${gi % 2}` })));
  return h('figure', { className: 'pc-dots-fig' },
    h('div', { className: `pc-dots${est}`, role: 'img', 'aria-label': label }, cells),
    h('figcaption', { className: `pc-dots-cap${est}` },
      h('i', { className: 'is-sel', 'aria-hidden': 'true' }), `${mine.label} `,
      h('i', { className: 'g0', 'aria-hidden': 'true' }), h('i', { className: 'g1', 'aria-hidden': 'true' }),
      'Other groups. Each dot is 1 in 100.'));
}

function Figure({ period, model }) {
  const row = period.row;
  if (period.kind === 'no-source') return h('p', { className: 'pc-none' }, period.noSource);
  if (period.kind === 'missing') return h('p', { className: 'pc-none' }, `No figure for ${model.groupLabel} at this stage.`);
  const badge = period.kind === 'estimate' ? [' ', estBadge()] : period.kind === 'proxy' ? [' ', proxyBadge()] : [];
  const big = (text) => h('p', { className: 'pc-big' }, h('b', null, text), ' ', h('span', null, 'of every 100'));
  return h(Fragment, null,
    h('div', { className: `pc-compare${period.compare ? '' : ' is-single'}` },
      h('div', { className: 'pc-fig' },
        h('p', { className: 'label' }, 'At this stage'),
        big(period.countText),
        h('p', { className: 'pc-exact' }, `${row.display}${row.derived ? ' (derived)' : ''}`, ...badge)),
      period.compare && h('div', { className: 'pc-fig pc-fig-base' },
        h('p', { className: 'label' }, 'All public high school students'),
        big(period.baseCountText),
        h('p', { className: 'pc-exact' }, row.baseDisplay))),
    period.compare && h('p', { className: `pc-gap is-${row.direction}` }, `${model.groupLabel}. ${row.compare}`),
    period.reason && h('p', { className: 'pc-why' }, period.reason),
    row.proxy && h('p', { className: 'gv-proxy' }, proxyBadge(), ` ${row.proxy}`),
    row.estimate && h('p', { className: 'gv-est' },
      h('span', { className: 'visually-hidden' }, 'How it was estimated: '),
      `${row.estimate} `,
      h('a', { href: `sources#est-${row.record.id}` }, 'See the inputs')),
    h(Dots, { period, model }));
}

function Barriers({ model, level }) {
  if (!model.barriers.length) return null;
  return h('div', { className: 'pc-barriers' },
    h(headingTag(level + 1), { className: 'pc-sub' }, 'What gets in the way'),
    h('ul', null, model.barriers.map((b, i) => {
      const reading = b.readings?.[0];
      const study = b.studies?.[0];
      const cites = [
        reading && h(Fragment, { key: 'r' }, h('span', { className: 'bar-k' }, 'From class'), ` ${reading.cite}${reading.pages ? `, ${reading.pages}` : ''}`),
        study && (study.url ? h('a', { key: 's', href: study.url, ...ext }, study.cite) : h(Fragment, { key: 's' }, study.cite)),
      ].filter(Boolean);
      return h('li', { key: b.id ?? i },
        h('b', null, `${b.title}.`), ` ${b.sentence}`,
        cites.length ? [' ', h('span', { key: 'c', className: 'pc-cite' }, join(cites, '. '))] : null);
    })));
}

export function StageCard({ pipeline, stage, selection, barriers, headingLevel = 3, idPrefix = 'pc' }) {
  const model = stageCardModel(pipeline, stage, selection, barriers);
  const level = Math.min(5, Math.max(2, headingLevel));
  const id = `${idPrefix}-${stage.id}`;
  const many = model.periods.length > 1;
  const plural = (list) => (list.length > 1 ? 's' : '');
  const sourceParts = [
    model.sources.length && h(Fragment, { key: 'src' }, `Source${plural(model.sources)}: `, join(model.sources.map((r, i) => sourceLink(r, i)), '; ')),
    model.baseSources.length && h(Fragment, { key: 'base' }, 'High school share: ', join(model.baseSources.map((r, i) => sourceLink(r, i)), '; ')),
  ].filter(Boolean);
  return h('article', { className: 'pc-card', 'aria-labelledby': `${id}-title` },
    h('header', { className: 'pc-head' },
      h('p', { className: 'eyebrow' }, `Stage ${stage.n} of ${String(pipeline.stages.length).padStart(2, '0')}`),
      h(headingTag(level), { className: 'pc-title', id: `${id}-title` }, stage.title),
      h('p', { className: 'pc-who' }, h('span', { className: 'label' }, 'Who is counted'), ` ${stage.population}`),
      h('p', { className: 'pc-year' }, h('span', { className: 'label' }, 'Year'),
        ` ${model.years.length ? model.years.join(' and ') : 'No figure'}. This stage counts its own group in its own year.`),
      h('p', { className: 'pc-group' }, h('span', { className: 'label' }, 'Showing'), ` ${model.groupLabel}`)),
    h('div', { className: `pc-periods${many ? ' is-two' : ''}` },
      model.periods.map((p) => h('div', { key: p.id, className: 'pc-period' },
        many && h(headingTag(level + 1), { className: 'pc-sub' }, p.label, p.year ? [' ', h('span', { key: 'y' }, p.year)] : null),
        h(Figure, { period: p, model })))),
    h(Barriers, { model, level }),
    h('p', { className: 'chart-src pc-src' },
      sourceParts.length ? h('span', null, join(sourceParts, '. ')) : h('span', null, 'No source for this group at this stage.')));
}

function readSaved() {
  try { return JSON.parse(localStorage.getItem(VIEW_KEY) ?? 'null'); } catch { return null; }
}

// The whole home page block. The first render (build and hydration) shows the
// default group with the controls hidden and the no-JS note. Right after
// hydration it switches to the saved group and shows the controls, before paint.
// `version` changes when live API values were merged into `pipeline`.
export function PipelineView({ pipeline, barriers, selection = null, version = 0 }) {
  const [live, setLive] = useState(false);
  const [state, setState] = useState(() => normalizeSelection(pipeline, selection));

  useIsoLayoutEffect(() => {
    setState(normalizeSelection(pipeline, readSaved()));
    setLive(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (next) => {
    const sel = normalizeSelection(pipeline, next);
    setState(sel);
    try { localStorage.setItem(VIEW_KEY, JSON.stringify(sel)); } catch {}
  };

  const dim = pipeline.dimensions.find((d) => d.id === state.dimension);
  const label = dim.groups.find((g) => g.id === state.group)?.label ?? state.group;
  return h(Fragment, null,
    h(PipelineControls, {
      pipeline, selection: state, enabled: live,
      onDimension: (dimension) => choose({ dimension }),
      onGroup: (group) => choose({ dimension: state.dimension, group }),
    }),
    !live && h('p', { className: 'pc-nojs' }, `These cards show ${label} students. The table below lists every group at every stage.`),
    h('ul', { className: 'pc-legend', 'aria-label': 'How to read each card' },
      h('li', null, h('i', { className: 'k-sel', 'aria-hidden': 'true' }),
        h('span', null, 'Dots in color are the group you picked. Each dot is 1 in 100 people at that stage.')),
      hasEstimates(pipeline) && h('li', null, estBadge(),
        h('span', null, 'Calculated from published numbers with a stated assumption. Never compared with the high school share.')),
      h('li', null, proxyBadge(),
        h('span', null, 'Measures something close instead. The note says what. Never compared with the high school share.'))),
    h(SlideDeck, {
      label: 'Pipeline stages',
      labelPrefix: 'Stage',
      className: 'pc-deck',
      fit: 'each',
      controls: 'top',
      id: 'pipeline-cards',
      slides: pipeline.stages.map((s) => h('div', { key: s.id, className: 'pc-slot', 'data-stage': s.id },
        h(StageCard, { pipeline, stage: s, selection: state, barriers }))),
    }));
}
