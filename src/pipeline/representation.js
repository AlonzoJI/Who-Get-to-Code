// Stage-by-stage gap view model. Pure, so it runs under `node --test`, in the
// build and in the browser.
//
// Each stage stands alone. A group's share at a stage is read straight from that
// stage's record in data/pipeline.json and set beside the same group's share of
// all public high school students (the baseline). Nothing is multiplied or
// carried from one stage to the next, and stages are never connected.

import { isEstimate, isShownNumber, isVerified } from '../../lib/figure-kind.js';

export const groupKey = (dimensionId, groupId) => `${dimensionId}:${groupId}`;

// A record the panel can show: verified, proxy or estimate, with a number.
export const isUsable = (record) => isShownNumber(record);
// Only a verified, non-proxy, non-estimate share is set against the baseline.
const isComparable = (record) => isUsable(record) && isVerified(record) && typeof record.proxy !== 'string';

// The baseline column, then the six stages.
export const columns = (pipeline) => [pipeline.baseline, ...pipeline.stages];

// Group types that can be compared (everything except "All students").
export const comparableDimensions = (pipeline) => pipeline.dimensions.filter((d) => d.id !== 'all');

// The record set a column uses for one period. Columns without periods use "current".
export function recordsFor(column, period) {
  return column.has_periods ? column.values[period] : column.values.current;
}

export function recordFor(column, key, period) {
  return recordsFor(column, period)?.find((r) => r.group === key) ?? null;
}

// The periods a stage shows: before and after for stages that have both,
// otherwise one unlabeled "current" period.
export function stagePeriods(pipeline, stage) {
  if (!stage.has_periods) return [{ id: 'current', label: null }];
  return pipeline.periods.map((p) => ({ id: p.id, label: p.label }));
}

// When no source reports a group type at a stage (or in one period of it), the
// stage lists it in `no_source` with one short sentence, and that group type is
// left off the stage: no rows, no dots, no number. An entry without `period`
// covers every period.
export function noSource(stage, dimensionId, period) {
  const entry = (stage.no_source ?? []).find((e) => e.dimension === dimensionId && (!e.period || e.period === period));
  return entry ? entry.text : null;
}

// Rounded difference in percentage points: two decimals under 1 point, else one.
export function pointsDiff(value, baseValue) {
  if (typeof value !== 'number' || typeof baseValue !== 'number') return null;
  const diff = value - baseValue;
  const digits = Math.abs(diff) < 1 ? 2 : 1;
  return Number(diff.toFixed(digits));
}

// "2.3 points below its high school share of 15.1%."
export function compareText(diff, baseDisplay) {
  if (diff === null || baseDisplay == null) return 'No high school share to compare with.';
  const of = `its high school share of ${baseDisplay}`;
  if (diff === 0) return `Same as ${of}.`;
  const size = Math.abs(diff);
  return `${size} ${size === 1 ? 'point' : 'points'} ${diff < 0 ? 'below' : 'above'} ${of}.`;
}

// A proxy row says why it is not set against the high school share.
export function proxyCompareText(baseDisplay) {
  return baseDisplay == null
    ? 'Not compared with a high school share, because this figure measures something close instead.'
    : `Not compared with the high school share of ${baseDisplay}, because that counts something different. No gap is shown.`;
}

// An estimate row says why it is not set against the high school share.
export function estimateCompareText(baseDisplay) {
  return baseDisplay == null
    ? 'Not compared with a high school share, because this figure is an estimate.'
    : `Not compared with the high school share of ${baseDisplay}, because this figure is an estimate, not a published count. No gap is shown.`;
}

// One row per group for one period of one stage.
export function stageRows(pipeline, stage, dimensionId, period) {
  const dimension = pipeline.dimensions.find((d) => d.id === dimensionId);
  if (!dimension || dimensionId === 'all' || noSource(stage, dimensionId, period)) return [];
  return dimension.groups.map((group) => {
    const key = groupKey(dimensionId, group.id);
    const base = recordFor(pipeline.baseline, key, 'current');
    const record = recordFor(stage, key, period);
    const usable = isUsable(record);
    const baseUsable = isUsable(base);
    const value = usable ? record.value : null;
    const proxy = usable && typeof record.proxy === 'string' ? record.proxy : null;
    const estimate = usable && isEstimate(record) ? record.estimate : null;
    // A proxy measures something else and an estimate is not a published count,
    // so neither is set against the baseline. Nor is anything set against an
    // estimated or proxy baseline.
    const baseValue = usable && isComparable(record) && isComparable(base) ? base.value : null;
    const diff = pointsDiff(value, baseValue);
    const baseDisplay = baseUsable ? (base.display ?? `${base.value}%`) : null;
    return {
      group,
      key,
      record,
      base,
      value,
      baseValue,
      display: usable ? (record.display ?? `${record.value}%`) : null,
      baseDisplay,
      diff,
      direction: diff === null ? null : diff < 0 ? 'below' : diff > 0 ? 'above' : 'same',
      compare: !usable ? null
        : estimate ? estimateCompareText(baseDisplay)
          : proxy ? proxyCompareText(baseDisplay)
            : compareText(diff, baseDisplay),
      derived: usable && record.derived === true,
      proxy,
      estimate,
      estimateInputs: estimate && Array.isArray(record.estimate_inputs) ? record.estimate_inputs : [],
      missing: !usable,
    };
  });
}

// Records of one dimension in a list of records.
const ofDimension = (records, dimensionId) =>
  (records ?? []).filter((r) => r.group.startsWith(`${dimensionId}:`));

// Verified sources a stage uses for one dimension, unique by url and year.
export function stageSources(stage, dimensionId) {
  const records = Object.entries(stage.values)
    .filter(([period]) => !noSource(stage, dimensionId, period))
    .flatMap(([, set]) => ofDimension(set, dimensionId)).filter(isUsable);
  return [...new Map(records.map((r) => [`${r.url}|${r.data_year ?? r.year}`, r])).values()];
}

// Everything one stage's panel needs for one dimension.
export function stageModel(pipeline, stage, dimensionId) {
  const periods = stagePeriods(pipeline, stage).map((p) => {
    const rows = stageRows(pipeline, stage, dimensionId, p.id);
    const years = [...new Set(rows.filter((r) => !r.missing).map((r) => r.record.data_year ?? r.record.year))];
    return { ...p, rows, years, noSource: noSource(stage, dimensionId, p.id) };
  });
  const rows = periods.flatMap((p) => p.rows);
  return {
    stage,
    dimensionId,
    periods,
    years: [...new Set(periods.flatMap((p) => p.years))],
    sources: stageSources(stage, dimensionId),
    hasMissing: rows.some((r) => r.missing),
    hasDerived: rows.some((r) => r.derived),
    hasProxy: rows.some((r) => r.proxy),
    hasEstimate: rows.some((r) => r.estimate),
  };
}

// Whether any stage shows an estimate, so legends only explain badges that appear.
export const hasEstimates = (pipeline) =>
  columns(pipeline).some((c) => Object.values(c.values).some((set) => (set ?? []).some((r) => isUsable(r) && isEstimate(r))));

// Baseline records for one dimension (the high school comparison).
export const baselineRecords = (pipeline, dimensionId) =>
  ofDimension(pipeline.baseline.values.current, dimensionId).filter(isUsable);

// Upper bound for the share scale of one dimension, shared by every stage panel
// so the panels can be compared by eye.
export function scaleMax(pipeline, dimensionId) {
  const values = columns(pipeline).flatMap((c) =>
    Object.values(c.values).flatMap((set) => ofDimension(set, dimensionId)).filter(isUsable).map((r) => r.value));
  return niceMax(values);
}

// Round a maximum share up to the next 10 (or 20 above 70), at least 10.
export function niceMax(values) {
  const max = Math.max(0, ...values.filter((v) => typeof v === 'number'));
  const step = max > 70 ? 20 : 10;
  return Math.min(100, Math.max(step, Math.ceil((max * 1.05) / step) * step));
}

// Position of a share on a 0..max track, in percent of the track width.
export const trackPos = (value, max) => Math.min(100, Math.max(0, (value / max) * 100));
