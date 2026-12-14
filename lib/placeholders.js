// Pure helpers behind `corepack pnpm placeholders` (scripts/placeholders.mjs).
// Under the data rule of Dec 13, 2026 a placeholder is only:
//   - a record that is null, or unverified without an `estimate`
//   - a pending reading or reference, or an empty programs row
//   - a visible marked spot in a page (a "Placeholder" tag, empty From class pairing, stub page)
// The author's own writing spots are HTML comments that visitors never see:
//   <!-- AUTHOR-WRITING id="..." : what goes here -->
// They and hidden records get their own sections. Estimates and proxies are
// listed for information only (with --all) and are never counted as placeholders.
import { collectFigures } from './render.js';
import { figureKind } from './figure-kind.js';

// Every object in a data file that looks like a record and is hidden.
function hiddenRecords(dataFiles) {
  const out = [];
  for (const [file, data] of dataFiles) {
    const walk = (v) => {
      if (Array.isArray(v)) return v.forEach(walk);
      if (!v || typeof v !== 'object') return;
      if (v.hidden === true) {
        out.push({ file, id: v.id ?? null, figure: v.metric ?? v.title ?? v.id ?? 'Record', caption: v.caption ?? null });
        return;
      }
      Object.values(v).forEach(walk);
    };
    walk(data);
  }
  return out;
}

const pipelineStageLines = (pipeline) =>
  [pipeline.baseline, ...pipeline.stages].flatMap((s) => {
    const missing = [...new Set(Object.values(s.values).flat().filter((r) => figureKind(r) === 'placeholder').map((r) => r.group))];
    if (!missing.length) return [];
    const sets = s.datasets.map((d) => pipeline.datasets[d]?.name ?? d).join('; ');
    return [`- Stage ${s.n} ${s.short}: ${missing.join(', ')}. Needs a verified, proxy or estimate figure for the share of: ${s.population}. From: ${sets}.`];
  });

// Sections of data placeholders, hidden records and informational kinds.
// Returns { placeholders: [{title, lines}], hidden: [...lines], estimates: [...lines], proxies: [...lines], noSource: [...lines] }.
export function classifyData(dataFiles) {
  const rows = collectFigures(dataFiles);
  const placeholders = [];
  const byFile = new Map();
  for (const r of rows.filter((x) => x.kind === 'placeholder')) {
    if (!byFile.has(r.file)) byFile.set(r.file, []);
    byFile.get(r.file).push(r);
  }
  for (const [file, list] of byFile) {
    if (file === 'pipeline.json') {
      const pipeline = dataFiles.find(([f]) => f === file)[1];
      placeholders.push({ title: `data/${file}: pipeline stage shares`, lines: pipelineStageLines(pipeline) });
    } else {
      placeholders.push({
        title: `data/${file}`,
        lines: list.map((r) => `- ${r.figure}. Needs a verified value or an estimate${r.source ? ` (candidate: ${r.source})` : ''}.`),
      });
    }
  }

  for (const [file, data] of dataFiles) {
    if (data?.debate?.outcome?.verified === false) {
      placeholders.push({ title: `data/${file}: debate card`, lines: [`- Outcome side "${data.debate.outcome.label}". Needs verified records or cited sources.`] });
    }
    const empty = data?.programs?.rows?.filter((r) => !r.verified) ?? [];
    if (empty.length) {
      placeholders.push({ title: `data/${file}: ${data.programs.title}`, lines: [`- ${empty.length} empty rows. Needs: company, program, what changed, date and a source.`] });
    }
  }

  const readings = dataFiles.find(([f]) => f === 'readings.json')?.[1] ?? [];
  placeholders.push({
    title: 'data/readings.json: From class cards with a placeholder',
    lines: readings.filter((r) => r.placeholder).map((r) => `- ${r.id}: ${r.placeholder}`),
  });
  const bib = dataFiles.find(([f]) => f === 'bibliography.json')?.[1] ?? { entries: [] };
  placeholders.push({
    title: 'data/bibliography.json: references with pending details',
    lines: bib.entries.filter((e) => e.pending).map((e) => `- ${e.apa}`),
  });

  const hidden = hiddenRecords(dataFiles).map((r) => `- data/${r.file}: ${r.figure}${r.id ? ` (${r.id})` : ''}. Not shown on the site until the author supplies the number.`);
  const estimates = rows
    .filter((r) => r.kind === 'estimate')
    .map((r) => `- data/${r.file}: ${r.figure} = ${r.value ?? '—'}. ${r.estimate} (${(r.estimate_inputs ?? []).length} inputs)`);
  const proxies = rows.filter((r) => r.kind === 'proxy').map((r) => `- data/${r.file}: ${r.figure} = ${r.value ?? '—'}.`);
  const pipeline = dataFiles.find(([f]) => f === 'pipeline.json')?.[1];
  const noSource = (pipeline?.stages ?? []).flatMap((s) => (s.no_source ?? [])
    .map((e) => `- data/pipeline.json: stage ${s.n} ${e.dimension}${e.period ? ` (${e.period})` : ''}. ${e.text}`));

  return { placeholders: placeholders.filter((s) => s.lines.length), hidden, estimates, proxies, noSource };
}

const AUTHOR_SPOT = /<!--\s*AUTHOR-WRITING\s+id="([^"]+)"\s*:\s*([\s\S]*?)\s*-->/g;

// The author's hidden writing spots in page files, one line each.
export function authorWritingSpots(pages) {
  const lines = [];
  for (const [f, html] of pages) {
    for (const m of html.matchAll(AUTHOR_SPOT)) lines.push(`- ${f}: ${m[1]}: ${m[2].replace(/\s+/g, ' ')}`);
  }
  return lines;
}

// Visible marked spots in page files. `pages` is a list of [filename, html].
// styleguide.html shows sample placeholders on purpose, so it is skipped.
export function pagePlaceholders(pages, readings = []) {
  const lines = [];
  for (const [f, html] of pages) {
    if (f === 'styleguide.html') continue;
    for (const m of html.matchAll(/<span class="tag">([^<]*Placeholder[^<]*)<\/span>\s*<p>([\s\S]*?)<\/p>/g)) {
      lines.push(`- ${f}: ${m[1].replace(/\s+/g, ' ')}: ${m[2].replace(/\s+/g, ' ').trim()}`);
    }
    for (const m of html.matchAll(/<!-- @fromclass ([\w-]+) -->/g)) {
      if (!readings.some((r) => r.id === m[1])) lines.push(`- ${f}: From class card "${m[1]}" has no reading yet.`);
    }
    if (/class="stub"/.test(html)) lines.push(`- ${f}: stub page, content not built yet.`);
  }
  return lines;
}

// The full report as text. `all` adds the estimates and proxies for information.
export function placeholderReport(dataFiles, pages, { all = false } = {}) {
  const readings = dataFiles.find(([f]) => f === 'readings.json')?.[1] ?? [];
  const data = classifyData(dataFiles);
  const pageLines = pagePlaceholders(pages, readings);
  const section = (title, lines) => (lines.length ? `\n## ${title} (${lines.length})\n${lines.join('\n')}` : '');
  const placeholderCount = data.placeholders.reduce((n, s) => n + s.lines.length, 0) + pageLines.length;

  const info = all
    ? [
        '\n# For information only (not placeholders)',
        section('Estimates, each with an Estimate badge', data.estimates) || '\nNo estimates.',
        section('Proxies, each with a Proxy note', data.proxies) || '\nNo proxies.',
        section('Left off a stage because no source reports it', data.noSource) || '\nNo group is left off a stage.',
      ]
    : ['\nRun with --all to also list estimates and proxies.'];

  return [
    `# Placeholders visible on the site (${placeholderCount})`,
    placeholderCount ? '' : 'None.',
    ...data.placeholders.map((s) => section(s.title, s.lines)),
    section('Pages: visible marked spots', pageLines),
    '\n# Hidden from visitors',
    authorWritingSpots(pages).length || data.hidden.length ? '' : 'None.',
    section('Author writing spots (hidden from visitors)', authorWritingSpots(pages)),
    section('Hidden until the author supplies them', data.hidden),
    ...info,
    '',
  ].filter((x) => x !== '').join('\n') + '\n';
}
