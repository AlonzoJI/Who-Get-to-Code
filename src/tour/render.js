// Build-time HTML for the guided tour. vite.config.js swaps
//   <!-- @tour -->             every tour screen inside a <template>, then the closed
//                              tour dialog rendered from tour-dialog.js (React) for tour.js
//                              to hydrate (index.html)
//   <!-- @guided-path <n> -->  the "follow this stage" link on each stage page
// The screens sit in a <template>, so without JS nothing shows and no heading or id
// is added to the page. The React tour (tour-dialog.js) shows them in a modal dialog.
// Every number comes from /data through the existing renderers; none is typed here.
import { esc, statGrid, placeholderBadge } from '../../lib/render.js';
import { pageHref } from '../../lib/urls.js';
import { gapPanels } from '../walkthrough/gap-panels.js';
import { walkthroughMeaning } from '../walkthrough/render.js';
import { SCREENS, keyRollbackEvents } from './model.js';
import { barrierDeck } from '../barriers/render.js';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { TourDialog } from './tour-dialog.js';

const pad = (n) => String(n).padStart(2, '0');
const arrow = '<span class="arr" aria-hidden="true">→</span>';
const link = (source, text) =>
  `<a href="${esc(source.url)}" rel="noopener" target="_blank">${esc(text ?? source.cite)}</a>`;
const withYear = (source) => (String(source.cite).includes(String(source.year)) ? '' : `, ${esc(source.year)}`);

function screen(id, eyebrow, title, body) {
  return `
  <section class="tour-screen" data-screen="${esc(id)}" aria-labelledby="tour-h-${esc(id)}">
    <p class="eyebrow tour-eyebrow">${eyebrow}</p>
    <h2 class="tour-h" id="tour-h-${esc(id)}" tabindex="-1">${title}</h2>
    ${body}
  </section>`;
}

function welcome(homeStats) {
  const stats = Array.isArray(homeStats) ? homeStats : homeStats.stats;
  return screen(
    'welcome',
    'Guided tour',
    'Who gets to be a computer scientist?',
    `<p class="tour-lede">More high schools offer computer science than ever. The students who take it and stay
      with it still mostly look the same. This tour walks through six stages from a class on the schedule to a
      first job. Then it shows what you can do. You can skip it at any time.</p>
    <div class="tour-stats">${statGrid(stats, 'Key figures')}</div>`
  );
}

// Right after the opening question: the systemic barriers by race, gender and
// income (data/barriers.json), in the same slide card deck as the home page.
function barriersScreen(barriers, readingPages) {
  return screen(
    'barriers',
    'Why the gaps start',
    'What gets in the way, by race, gender and family income',
    `<p class="tour-lede">${esc(barriers?.intro ?? '')} Each card below is one group. Move through the cards, then
      go on to the six stages.</p>
    ${barrierDeck(barriers, { readingPages, label: 'Barriers by group, in the tour', className: 'tour-barriers' })}`
  );
}

function stageScreen(n, { pages, pipeline, walkthrough }) {
  const page = pages[n - 1];
  return screen(
    `stage-${n}`,
    `Stage ${pad(n)} of ${pad(pages.length)} · ${esc(page.title)}`,
    esc(page.question),
    `${gapPanels(pipeline, n, { idPrefix: `tour${n}` })}
    ${walkthroughMeaning(walkthrough, n)}
    <p class="tour-links"><a href="${esc(pageHref(page.file))}">Full stage page ${arrow}</a><a href="walkthrough#step-${n}">This stage in the step-by-step guide ${arrow}</a></p>`
  );
}

function rollbackCard(ev, arenaLabel) {
  const s = ev.supporters;
  const o = ev.outcome;
  const outcomeSources = o.source ? [o.source, ...(o.more_sources ?? [])] : [];
  return `
      <article class="tour-ev" aria-labelledby="tour-ev-${esc(ev.id)}">
        <p class="tour-ev-meta">${esc(ev.date_label)} · ${esc(arenaLabel)}</p>
        <h3 id="tour-ev-${esc(ev.id)}">${esc(ev.title)}</h3>
        <div class="tour-ev-sides">
          <div class="tour-ev-side">
            <p class="tour-ev-label">What supporters argue</p>
            <blockquote><p>${s.lead ? `${esc(s.lead)} ` : ''}“${esc(s.quote)}”</p></blockquote>
            <p class="tour-ev-who">${esc(s.who)}</p>
            <p class="chart-src"><span>Source: ${link(s.source)}${withYear(s.source)}</span></p>
          </div>
          <div class="tour-ev-side">
            <p class="tour-ev-label">${esc(o.label ?? 'What the outcome data shows')}</p>
            <p>${esc(o.text)}</p>
            <p class="chart-src"><span>${outcomeSources.length
              ? `Source${outcomeSources.length > 1 ? 's' : ''}: ${outcomeSources.map((src) => `${link(src)}${withYear(src)}`).join('; ')}`
              : 'Source: pending'}</span>${o.verified ? '' : ` ${placeholderBadge()}`}</p>
          </div>
        </div>
      </article>`;
}

function rollbackScreen(rollback) {
  const arenaLabel = Object.fromEntries(rollback.arenas.map((a) => [a.id, a.label]));
  const events = keyRollbackEvents(rollback);
  return screen(
    'rollback',
    'The rollback',
    'Since 2023 the programs built to widen the pipeline have been rolled back',
    `<p class="tour-lede">It happened in the courts, in federal agencies, in Ohio law and inside tech companies.
      Here is one event from each. Each shows what supporters of the change argue next to what the data shows.</p>
    <div class="tour-evs">${events.map((ev) => rollbackCard(ev, arenaLabel[ev.arena])).join('')}
    </div>
    <p class="tour-links"><a href="rollback">See the full timeline ${arrow}</a></p>`
  );
}

function actScreen({ pages, walkthrough }) {
  const options = walkthrough.roles
    .map((r) => `<label class="wt-role-opt"><input type="radio" name="tour-role" value="${esc(r.id)}"> ${esc(r.label)}</label>`)
    .join('');
  const lists = walkthrough.roles
    .map(
      (r) => `
      <div class="tour-role-list" data-role="${esc(r.id)}">
        <h3>${esc(r.heading)}</h3>
        <ol>${walkthrough.steps
          .map((step) => {
            const page = pages[step.stage - 1];
            return `<li><a href="walkthrough#step-${step.stage}"><span class="tour-n">${esc(page.n)}</span> ${esc(step.actions[r.id].title)}</a></li>`;
          })
          .join('')}</ol>
      </div>`
    )
    .join('');
  return screen(
    'act',
    'What you can do',
    'One thing to try at each stage',
    `<fieldset class="wt-roles tour-roles">
      <legend>Which describes you?</legend>
      <p class="wt-roles-hint">Your choice is saved for the step-by-step guide too. You can switch any time.</p>
      <div class="wt-role-options">${options}</div>
    </fieldset>
    <div class="tour-role-lists">${lists}
    </div>
    <p class="tour-links"><a href="walkthrough">Open the step-by-step guide ${arrow}</a></p>`
  );
}

function communityScreen() {
  const cards = [
    ['share', 'Share what you see', 'Tell us what has worked in your school and what has changed. Nothing is posted until it is reviewed. The form never asks for student names.'],
    ['from-the-classroom', 'Read what other educators see', 'A summary of what teachers and counselors have shared. Small counts are hidden so no school can be identified.'],
    ['outreach', 'Find or list a program', 'A directory of STEM outreach programs. Filter by state or list your own.'],
  ];
  return screen(
    'community',
    'Join in',
    'Add what you see in your own school',
    `<p class="tour-lede">The data on this site stops at what has been published. You can add what you see.</p>
    <ul class="tour-cards">${cards
      .map(([href, title, text]) => `<li><a href="${href}"><span class="tour-card-t">${title} ${arrow}</span><span class="tour-card-p">${text}</span></a></li>`)
      .join('')}</ul>`
  );
}

function openScreen() {
  return screen(
    'open',
    'End of the tour',
    'The site is open to explore',
    `<p class="tour-lede">Use the menu at the top to move around. Every chart lists its source and year
      under it. To see this tour again, use the link at the bottom of any page.</p>`
  );
}

export function tourTemplate({ pages, pipeline, walkthrough, rollback, homeStats, barriers = null, readingPages = {} }) {
  const html = {
    welcome: () => welcome(homeStats),
    barriers: () => barriersScreen(barriers, readingPages),
    rollback: () => rollbackScreen(rollback),
    act: () => actScreen({ pages, walkthrough }),
    community: communityScreen,
    open: openScreen,
  };
  const screens = SCREENS.map((id) => {
    const stage = /^stage-(\d)$/.exec(id);
    return stage ? stageScreen(Number(stage[1]), { pages, pipeline, walkthrough }) : html[id]();
  });
  return `<template id="tour-template">${screens.join('')}
</template>`;
}

// The closed tour dialog, ready to hydrate. A closed <dialog> is never shown.
export function tourIsland() {
  return `<div data-island="tour">${renderToString(createElement(TourDialog))}</div>`;
}

// A small link block near the top of each stage page.
export function guidedPathLink(pages, n) {
  const page = pages[n - 1];
  if (!page) throw new Error(`guided-path: no stage ${n} in data/pages.json`);
  return `<p class="guided-path"><a class="btn sm" href="walkthrough#step-${n}">Follow this stage in the guided path ${arrow}</a></p>`;
}
