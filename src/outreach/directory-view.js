// STEM outreach directory as React components. The build renders them with
// react-dom/server (vite.config.js, <!-- @outreach-directory --> and
// <!-- @outreach-funding -->) in their loading state, and directory.js hydrates
// them and loads approved listings from /api/outreach. React escapes every
// visitor-supplied string, so listing text is never read as HTML.
// Written with createElement, not JSX, so Node runs it as is in the build.
import { createElement as h, Fragment, useEffect, useLayoutEffect, useState } from 'react';
import {
  COST_FILTERS, COSTS, FORMATS, GRADE_BANDS, NATIONWIDE, REGIONS, labelFor, matchesFilters,
} from '../../lib/outreach-options.js';

const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

const FILTERS = [
  { name: 'state', id: 'f-state', label: 'State', any: 'Any state', options: REGIONS },
  { name: 'grade', id: 'f-grade', label: 'Grade band', any: 'Any grade', options: GRADE_BANDS },
  { name: 'format', id: 'f-format', label: 'Format', any: 'Any format', options: FORMATS },
  { name: 'cost', id: 'f-cost', label: 'Cost', any: 'Any cost', options: COST_FILTERS },
];
const NAMES = ['q', ...FILTERS.map((f) => f.name)];
const EMPTY = Object.fromEntries(NAMES.map((n) => [n, '']));

// Only filters with a value, trimmed, as the API and matchesFilters expect.
const activeFilters = (values) =>
  Object.fromEntries(NAMES.map((n) => [n, (values[n] ?? '').trim()]).filter(([, v]) => v));

// Filters live in the URL, so a teacher can send a colleague a filtered link.
function filtersFromUrl(search) {
  const params = new URLSearchParams(search);
  const values = { ...EMPTY };
  for (const name of NAMES) {
    const value = params.get(name);
    if (!value) continue;
    const filter = FILTERS.find((f) => f.name === name);
    if (!filter || filter.options.some((o) => o.id === value)) values[name] = value;
  }
  return values;
}

const where = (p) => {
  if (p.state === NATIONWIDE) return p.city ? `${p.city} and nationwide online` : 'Nationwide, online';
  return [p.city, labelFor(REGIONS, p.state)].filter(Boolean).join(', ');
};

function ProgramCard({ p }) {
  const tags = [
    ...p.gradeBands.map((g) => labelFor(GRADE_BANDS, g)),
    ...p.formats.map((f) => labelFor(FORMATS, f)),
    labelFor(COSTS, p.cost),
    p.scholarships ? 'Scholarships available' : null,
  ].filter(Boolean);
  return h('li', { className: 'cell od-card' },
    h('p', { className: 'od-org' }, p.organization),
    h('h3', null, p.programName),
    h('p', { className: 'od-where' }, where(p)),
    h('p', { className: 'od-aud' }, p.audience),
    h('ul', { className: 'od-tags', 'aria-label': 'Grade, format and cost' }, tags.map((t, i) => h('li', { key: i, className: 'pill' }, t))),
    h('div', { className: 'od-connect' }, h('p', { className: 'od-label' }, 'How to connect students'), h('p', null, p.howToConnect)),
    h('div', { className: 'card-foot' },
      h('a', {
        className: 'btn text',
        // The server only accepts http(s) addresses; checked again here so a bad record can't become a script link.
        href: /^https?:\/\//i.test(p.website) ? p.website : undefined,
        target: '_blank',
        rel: 'noopener noreferrer',
      }, 'Visit website',
      h('span', { className: 'visually-hidden' }, ` for ${p.programName} (opens in a new tab)`),
      h('span', { className: 'arr', 'aria-hidden': 'true' }, ' ↗')),
      h('span', { className: 'od-self' }, 'Listed by the program')));
}

function countText(status, listings, shown) {
  if (status === 'loading') return 'Loading programs…';
  if (status === 'error') return 'The directory could not load right now. Please try again later.';
  if (!listings.length) return 'No programs are listed yet. If you run one, you can add it below.';
  if (!shown.length) return `No programs match these filters. Try a wider search or clear the filters (${listings.length} listed in all).`;
  return `Showing ${shown.length} of ${listings.length} listed program${listings.length === 1 ? '' : 's'}.`;
}

// Filters, note, count and cards. `data` is { status: 'loading' | 'ready' | 'error', listings }.
export function OutreachDirectory({ data = { status: 'loading', listings: [] } }) {
  const [values, setValues] = useState(EMPTY);
  const [fromUrl, setFromUrl] = useState(false);

  useIsoLayoutEffect(() => {
    setValues(filtersFromUrl(location.search));
    setFromUrl(true);
  }, []);

  const filters = activeFilters(values);
  const key = JSON.stringify(filters);
  useEffect(() => {
    if (!fromUrl || data.status !== 'ready') return;
    const url = new URL(location.href);
    url.search = new URLSearchParams(filters).toString();
    history.replaceState(null, '', url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fromUrl, data.status]);

  const set = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));
  const shown = data.listings.filter((p) => matchesFilters(p, filters));
  return h(Fragment, null,
    h('form', {
      className: 'od-filters', id: 'od-filters', 'aria-labelledby': 'find-title', role: 'search',
      onSubmit: (e) => e.preventDefault(),
      onReset: (e) => { e.preventDefault(); setValues(EMPTY); },
    },
    h('div', { className: 'od-field od-search' },
      h('label', { htmlFor: 'f-q' }, 'Search'),
      h('input', { id: 'f-q', name: 'q', type: 'search', placeholder: 'Name, organization, city', autoComplete: 'off', value: values.q, onChange: set('q') })),
    FILTERS.map((f) => h('div', { key: f.name, className: 'od-field' },
      h('label', { htmlFor: f.id }, f.label),
      h('select', { id: f.id, name: f.name, value: values[f.name], onChange: set(f.name) },
        h('option', { value: '' }, f.any),
        f.options.map((o) => h('option', { key: o.id, value: o.id }, o.label))))),
    h('button', { className: 'btn sm', type: 'reset', id: 'f-reset' }, 'Clear filters')),
    h('p', { className: 'od-note' }, 'Choosing a state also shows programs that serve students nationwide online. The filters sort by place, grade, format and cost only. Who a program serves is described on each card in the program\'s own words.'),
    h('p', { className: 'od-count', id: 'od-count', 'aria-live': 'polite' }, countText(data.status, data.listings, shown)),
    h('ul', { className: 'grid g3 od-cards', id: 'od-cards', 'aria-labelledby': 'find-title' },
      shown.map((p, i) => h(ProgramCard, { key: `${p.programName}|${p.organization}|${i}`, p }))));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

// The self-reported funding chart. Counts under 10 come back from the API as
// null (suppressed) and show as hidden. `data.funding` is null when it failed.
export function FundingChart({ data = { status: 'loading', funding: null } }) {
  if (data.status === 'loading') return null;
  const summary = data.status === 'ready' ? data.funding : null;
  const title = 'Listed programs reporting funding or partnership changes since 2025';
  const anyShown = summary && summary.rows.some((r) => !r.suppressed);
  const total = summary?.total ?? 0;
  const rows = (summary?.rows ?? []).map((r, i) => {
    const shown = !r.suppressed;
    const pct = shown && total ? ((r.count / total) * 100).toFixed(2) : 0;
    return h('tr', { key: i, className: shown ? undefined : 'is-pending' },
      h('th', { scope: 'row' }, r.label, h('span', { className: 'bc-sub' }, 'Self-reported')),
      h('td', null,
        h('span', { className: 'bc-track' }, shown ? h('span', { className: 'bc-bar', style: { width: `${pct}%` } }) : h('span', { className: 'bc-pending' }, 'Fewer than 10, hidden')),
        h('span', { className: 'bc-val' }, shown ? `${r.count} of ${total}` : '—')));
  });
  const note = !summary
    ? 'The chart could not load right now.'
    : !anyShown
      ? total
        ? 'Not enough listings yet. Each total stays hidden until it reaches 10.'
        : 'No listings yet. Each total stays hidden until it reaches 10.'
      : null;
  return h('figure', { className: 'bar-chart is-count od-chart' },
    h('figcaption', null, h('h3', { className: 'bc-title', id: 'od-chart-title' }, title), h('p', { className: 'bc-measure' }, 'Number of approved listings, by answer')),
    rows.length > 0 && h('table', { className: 'bc', style: { '--grid-step': '25%' }, 'aria-labelledby': 'od-chart-title' },
      h('thead', { className: 'visually-hidden' }, h('tr', null, h('th', { scope: 'col' }, 'Answer'), h('th', { scope: 'col' }, 'Listings'))),
      h('tbody', null, rows)),
    note && h('p', { className: 'bc-note' }, note),
    h('p', { className: 'chart-src' },
      h('span', null,
        'Source: self-reported by program leaders through this directory’s form, approved listings',
        summary?.asOf ? ` as of ${longDate(summary.asOf)}` : '',
        '. Not independently verified.'),
      h('span', { className: 'badge-ph' }, 'Self-reported, unverified')));
}
