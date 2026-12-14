// Lists every placeholder visible on the site (null or unverified figures
// without an estimate, pending readings and references, visible marked spots in
// the pages), then what is hidden from visitors: the author's writing spots
// (AUTHOR-WRITING comments) and hidden records. With --all it also lists
// estimates and proxies for information. The logic lives in lib/placeholders.js
// (tested). Run with: corepack pnpm placeholders [-- --all]
import { readFileSync, readdirSync } from 'node:fs';
import { placeholderReport } from '../lib/placeholders.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const dataFiles = readdirSync(new URL('data/', root))
  .filter((f) => f.endsWith('.json'))
  .map((f) => [f, JSON.parse(read(`data/${f}`))]);
const pages = readdirSync(root)
  .filter((f) => f.endsWith('.html'))
  .map((f) => [f, read(f)]);

process.stdout.write(placeholderReport(dataFiles, pages, { all: process.argv.includes('--all') }));
