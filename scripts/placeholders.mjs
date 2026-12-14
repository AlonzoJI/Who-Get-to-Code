// Lists every placeholder still on the site: null or unverified figures without
// an estimate, pending readings and references, and marked writing spots in the
// pages. Hidden records get their own section. Estimates and proxies are listed
// for information only. The logic lives in lib/placeholders.js (tested).
// Run with: corepack pnpm placeholders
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

process.stdout.write(placeholderReport(dataFiles, pages));
