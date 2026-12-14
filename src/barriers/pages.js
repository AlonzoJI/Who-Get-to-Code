// Build time only (reads files). Maps each reading id to the page that shows its
// From class card, by finding <!-- @fromclass <id> --> in the root .html pages.
// A page other than the home page wins, so "Read more" leaves the barrier deck.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function fromClassPages(root) {
  const map = {};
  const files = readdirSync(root).filter((f) => f.endsWith('.html') && f !== 'styleguide.html').sort();
  for (const file of files) {
    const html = readFileSync(resolve(root, file), 'utf8');
    for (const [, id] of html.matchAll(/<!-- @fromclass ([\w-]+) -->/g)) {
      if (id === 'none') continue;
      if (!map[id] || (map[id] === 'index.html' && file !== 'index.html')) map[id] = file;
    }
  }
  return map;
}
