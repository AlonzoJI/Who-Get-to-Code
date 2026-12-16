// Build-time HTML for walkthrough.html. vite.config.js swaps
//   <!-- @walkthrough toc -->        list of steps (links; JS turns it into the progress bar)
//   <!-- @walkthrough intro <n> -->  stage number, question and link to the stage page
//   <!-- @walkthrough step <n> -->   what it means, then one action per role
// Questions come from data/pages.json; step text from data/next-steps.json → walkthrough.
import { esc } from '../../lib/render.js';
import { pageHref } from '../../lib/urls.js';

const pad = (n) => String(n).padStart(2, '0');
const sourceLink = (s) => `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.cite)}</a>`;

export function walkthroughToc(pages) {
  return `<ol class="wt-toc" aria-label="Steps">${pages
    .map((p, i) => `<li><a href="#step-${i + 1}"><span class="wt-toc-n" aria-hidden="true">${esc(p.n)}</span> <span class="wt-toc-t">${esc(p.title)}</span></a></li>`)
    .join('')}</ol>`;
}

export function walkthroughIntro(pages, n) {
  const page = pages[n - 1];
  if (!page) throw new Error(`walkthrough: no stage ${n} in data/pages.json`);
  return `<p class="eyebrow wt-eyebrow">Stage ${pad(n)} of ${pad(pages.length)}</p>
        <h2 class="wt-q" id="step-${n}-title" tabindex="-1">${esc(page.question)}</h2>
        <p class="wt-stage-link"><a href="${esc(pageHref(page.file))}">Full stage page: ${esc(page.title)} <span aria-hidden="true">→</span></a></p>`;
}

function actionCard(n, role, action) {
  const id = `step-${n}-${role.id}-title`;
  return `
          <article class="wt-action" data-role="${esc(role.id)}" aria-labelledby="${id}">
            <p class="wt-role">${esc(role.heading)}</p>
            <h4 id="${id}">${esc(action.title)}</h4>
            <p>${esc(action.text)}</p>${
              action.link ? `\n            <p class="wt-link"><a href="${esc(action.link.href)}">${esc(action.link.text)} <span aria-hidden="true">→</span></a></p>` : ''
            }${action.source ? `\n            <p class="wt-src">Source: ${sourceLink(action.source)}</p>` : ''}
          </article>`;
}

export function findWalkthroughStep(walkthrough, n) {
  const step = walkthrough.steps.find((s) => s.stage === n);
  if (!step) throw new Error(`walkthrough: no step ${n} in data/next-steps.json`);
  return step;
}

// "What this means for a classroom" for one stage. Also used by the guided tour (src/tour/render.js).
export function walkthroughMeaning(walkthrough, n) {
  const step = findWalkthroughStep(walkthrough, n);
  const sources = step.sources.length
    ? `<p class="wt-src">Source${step.sources.length > 1 ? 's' : ''}: ${step.sources.map(sourceLink).join('; ')}</p>`
    : '';
  return `<div class="wt-meaning">
          <h3>What this means for a classroom</h3>
          ${step.meaning.map((p) => `<p>${esc(p)}</p>`).join('')}
          ${sources}
        </div>`;
}

export function walkthroughStep(walkthrough, n) {
  const step = findWalkthroughStep(walkthrough, n);
  return `${walkthroughMeaning(walkthrough, n)}
        <div class="wt-do">
          <h3>What you can do</h3>
          <div class="wt-actions">${walkthrough.roles.map((r) => actionCard(n, r, step.actions[r.id])).join('')}
          </div>
        </div>`;
}

export function walkthroughMarker(kind, n, { pages, walkthrough }) {
  if (kind === 'toc') return walkthroughToc(pages);
  if (kind === 'intro') return walkthroughIntro(pages, n);
  return walkthroughStep(walkthrough, n);
}
