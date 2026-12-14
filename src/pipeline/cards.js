// Model for the home page stage cards: one card per stage, one selected group.
// Pure, so it runs in the build, in the browser and under `node --test`.
//
// Each stage counts its own people in its own year. A card reads one group's
// share at one stage as "6 of every 100" and, only for a verified figure, sets
// it beside the same group's share of all public high school students. Proxies
// and estimates are never compared, and a record marked no_difference_assumed
// shows no number at all.
import { groupKey, stageRows, stagePeriods, baselineRecords } from './representation.js';

// The group each group type opens on.
export const DEFAULT_GROUPS = { race: 'black', gender: 'female', income: 'low-income' };

export function defaultGroup(pipeline, dimensionId) {
  const dim = pipeline.dimensions.find((d) => d.id === dimensionId);
  if (!dim) return null;
  const preferred = DEFAULT_GROUPS[dimensionId];
  return dim.groups.some((g) => g.id === preferred) ? preferred : dim.groups[0]?.id ?? null;
}

// A saved or linked choice counts only if the group type and group exist.
export function normalizeSelection(pipeline, value) {
  const dims = pipeline.dimensions.filter((d) => d.id !== 'all');
  const dim = dims.find((d) => d.id === value?.dimension) ?? dims.find((d) => d.id === 'race') ?? dims[0];
  const group = dim.groups.some((g) => g.id === value?.group) ? value.group : defaultGroup(pipeline, dim.id);
  return { dimension: dim.id, group };
}

// Largest-remainder rounding: whole dots that always add up to `total`.
// Shares are scaled to their own sum first, so a set that adds to 99.99 or
// 100.01 still fills the grid exactly. Ties go to the earlier group.
export function dotCounts(values, total = 100) {
  const nums = values.map((v) => (typeof v === 'number' && v > 0 ? v : 0));
  const sum = nums.reduce((a, b) => a + b, 0);
  if (sum <= 0) return nums.map(() => 0);
  const exact = nums.map((v) => (v / sum) * total);
  const counts = exact.map(Math.floor);
  let left = total - counts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, rem: v - Math.floor(v) }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    counts[i] += 1;
    left -= 1;
  }
  return counts;
}

// "6", or "Fewer than 1" when a real share rounds to no one.
export function peopleText(count, value) {
  if (count === 0 && typeof value === 'number' && value > 0) return 'Fewer than 1';
  return String(count);
}

// Whole people per 100 for one group, from a full set of shares when there is
// one (so the headline matches the dots) or by plain rounding otherwise.
export function headlineCount(value, grid, key) {
  const cell = grid?.find((g) => g.key === key);
  if (cell) return cell.count;
  return typeof value === 'number' ? Math.round(value) : null;
}

// Dots for one dimension at one stage and period: every group needs a usable
// share, and no share may rest on a "no difference" assumption.
export function dotGrid(rows) {
  if (!rows.length || rows.some((r) => r.missing || r.record?.no_difference_assumed === true)) return null;
  const counts = dotCounts(rows.map((r) => r.value));
  return rows.map((r, i) => ({ key: r.key, label: r.group.label, count: counts[i], estimate: !!r.estimate }));
}

// The high school dots for one dimension, so the high school headline is
// rounded the same way as the stage headline.
export function baselineGrid(pipeline, dimensionId) {
  const dim = pipeline.dimensions.find((d) => d.id === dimensionId);
  if (!dim) return null;
  const records = baselineRecords(pipeline, dimensionId);
  const values = dim.groups.map((g) => records.find((r) => r.group === groupKey(dimensionId, g.id))?.value);
  if (values.some((v) => typeof v !== 'number')) return null;
  const counts = dotCounts(values);
  return dim.groups.map((g, i) => ({ key: groupKey(dimensionId, g.id), label: g.label, count: counts[i] }));
}

// Which kind of figure a row is, for the card's wording and badge.
export function rowKind(row) {
  if (!row || row.missing) return 'missing';
  if (row.record?.no_difference_assumed === true) return 'no-difference';
  if (row.estimate) return 'estimate';
  if (row.proxy) return 'proxy';
  return 'verified';
}

// The high school number is shown only beside a verified figure whose own
// baseline is verified too (stageRows leaves baseValue null otherwise).
export const showsComparison = (row) => rowKind(row) === 'verified' && typeof row.baseValue === 'number';

// Why a figure is not set beside the high school share.
export function noCompareReason(kind, row) {
  if (kind === 'estimate') return 'Not set beside the high school share, because this figure is an estimate, not a published count.';
  if (kind === 'proxy') return 'Not set beside the high school share, because this figure measures something close instead.';
  if (kind === 'no-difference') return 'No number is shown, because this estimate assumes no difference between groups.';
  if (kind === 'verified' && typeof row?.baseValue !== 'number') return 'No verified high school share to compare with.';
  return null;
}

const pad = (n) => String(n).padStart(2, '0');

// The one or two barriers tied to a stage for one group type, most affected first.
// A barrier lists the stages it affects most first, so its position in that list ranks it.
export function barriersFor(barriers, dimensionId, stageN, limit = 2) {
  const category = barriers?.categories?.find((c) => (c.dimension ?? c.id) === dimensionId);
  if (!category || !Array.isArray(category.barriers)) return [];
  const n = pad(Number(stageN));
  return category.barriers
    .map((b, order) => ({ b, order, rank: (b.stages ?? []).map((s) => pad(Number(s))).indexOf(n) }))
    .filter((x) => x.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, limit)
    .map((x) => x.b);
}

// Everything one card needs.
export function stageCardModel(pipeline, stage, selection, barriers) {
  const { dimension, group } = normalizeSelection(pipeline, selection);
  const key = groupKey(dimension, group);
  const dim = pipeline.dimensions.find((d) => d.id === dimension);
  const groupLabel = dim.groups.find((g) => g.id === group)?.label ?? group;
  const baseGrid = baselineGrid(pipeline, dimension);
  const periods = stagePeriods(pipeline, stage).map((p) => {
    const rows = stageRows(pipeline, stage, dimension, p.id);
    const row = rows.find((r) => r.key === key) ?? null;
    const kind = rowKind(row);
    const grid = kind === 'no-difference' || kind === 'missing' ? null : dotGrid(rows);
    const count = kind === 'no-difference' || kind === 'missing' ? null : headlineCount(row.value, grid, key);
    const compare = showsComparison(row);
    const baseCount = compare ? headlineCount(row.baseValue, baseGrid, key) : null;
    return {
      ...p,
      row,
      kind,
      grid,
      count,
      countText: count === null ? null : peopleText(count, row.value),
      compare,
      baseCount,
      baseCountText: baseCount === null ? null : peopleText(baseCount, row.baseValue),
      reason: compare ? null : noCompareReason(kind, row),
      year: row && !row.missing ? row.record.data_year ?? row.record.year : null,
    };
  });
  // Cite every record behind the dots, or only the selected group's record when no dots are drawn.
  const shown = periods.flatMap((p) => (p.grid
    ? stageRows(pipeline, stage, dimension, p.id).filter((r) => !r.missing).map((r) => r.record)
    : p.row && !p.row.missing ? [p.row.record] : []));
  const usedSources = [...new Map(shown.map((r) => [`${r.url}|${r.data_year ?? r.year}`, r])).values()];
  const baseSources = periods.some((p) => p.compare)
    ? [...new Map(baselineRecords(pipeline, dimension).filter((r) => r.group === key).map((r) => [r.url, r])).values()]
    : [];
  return {
    stage,
    dimension,
    group,
    groupLabel,
    key,
    periods,
    years: [...new Set(periods.map((p) => p.year).filter(Boolean))],
    sources: usedSources,
    baseSources,
    barriers: barriersFor(barriers, dimension, stage.n),
  };
}

