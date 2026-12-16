// Build-time renderers that hold a slide deck (lib/slides.js, React). Kept out
// of lib/render.js so pages that use render.js in the browser (the Methods page
// figure table) never bundle react-dom/server.
import { esc, estimateNote, placeholderBadge, statusBadge, apaHtml, withYear } from './render.js';
import { isEstimate } from './figure-kind.js';
import { slideDeck } from './slides.js';
import { pageHref } from './urls.js';

// ── rollback timeline ───────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso) => {
  const [y, m] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};


function link(source, text) {
  return `<a href="${esc(source.url)}" rel="noopener" target="_blank">${esc(text ?? source.cite)}</a>`;
}

function eventCard(ev, arenaLabel, stageInfo) {
  const s = ev.supporters;
  const o = ev.outcome;
  const supporterBody = s.quote
    ? `<blockquote><p>${s.lead ? `${esc(s.lead)} ` : ''}“${esc(s.quote)}”</p></blockquote>`
    : '';
  return `
    <article class="ev-card" id="ev-${esc(ev.id)}" aria-labelledby="ev-${esc(ev.id)}-title" tabindex="-1">
      <header class="ev-head">
        <span class="eyebrow">${esc(ev.date_label)} · ${esc(arenaLabel)}${ev.kind === 'outcome' ? ' · Outcome' : ''}</span>
        <h2 id="ev-${esc(ev.id)}-title">${esc(ev.title)}</h2>
      </header>
      <div class="ev-grid">
        <section class="ev-sec">
          <h3 class="label">What happened</h3>
          ${ev.happened.map((p) => `<p>${esc(p)}</p>`).join('')}
        </section>
        <section class="ev-sec">
          <h3 class="label">Who it affects in the CS pipeline</h3>
          <ul class="ev-stages">${ev.stages
            .map((n) => stageInfo[n])
            .map((st) => `<li><a class="pill" href="${esc(pageHref(st.file))}">${esc(st.n)} ${esc(st.short)}</a></li>`)
            .join('')}</ul>
          <p>${esc(ev.affects)}</p>
        </section>
      </div>
      <div class="ev-debate">
        <section class="ev-side">
          <h3 class="label">What supporters of the change argue</h3>
          ${supporterBody}
          <p class="ev-who">${esc(s.who)}</p>
          ${s.extra ? `<p>${esc(s.extra)}</p>` : ''}
          <p class="chart-src"><span>Source: ${link(s.source)}${withYear(s.source)}</span></p>
        </section>
        <section class="ev-side">
          <h3 class="label">${esc(o.label ?? 'What the outcome data shows')}</h3>
          <p>${esc(o.text)}</p>
          ${estimateNote({ ...o, id: `${ev.id}-outcome` }, { badge: true })}
          <p class="chart-src"><span>${o.source
            ? `${o.more_sources?.length ? 'Sources' : 'Source'}: ${[o.source, ...(o.more_sources ?? [])].map((src) => `${link(src)}${withYear(src)}`).join('; ')}`
            : 'Source: pending'}</span>${
            isEstimate(o) ? '' : o.verified ? '' : ` ${placeholderBadge()}`
          }</p>
        </section>
      </div>
      <section class="ev-sources">
        <h3 class="label">Sources</h3>
        <ol>${ev.sources
          .map((src) => `<li>${link(src)}. ${esc(src.publisher)}${withYear(src)}.</li>`)
          .join('')}</ol>
      </section>
      ${ev.notes ? `<details class="more"><summary>The technical version</summary><div class="more-in"><p>${esc(ev.notes)}</p></div></details>` : ''}
    </article>`;
}

export function rollbackTimeline(data, pipeline) {
  const start = Date.parse(data.axis.start);
  const end = Date.parse(data.axis.end);
  const pct = (iso) => (((Date.parse(iso) - start) / (end - start)) * 100).toFixed(3);
  const arenaLabel = Object.fromEntries(data.arenas.map((a) => [a.id, a.label]));
  const stageInfo = Object.fromEntries(pipeline.stages.map((s) => [Number(s.n), s]));
  const events = [...data.events].sort((a, b) => a.date.localeCompare(b.date));
  const years = [];
  for (let y = new Date(start).getUTCFullYear(); y <= new Date(end).getUTCFullYear(); y++) years.push(y);
  const today = new Date().toISOString().slice(0, 10);
  const todayInRange = Date.parse(today) >= start && Date.parse(today) <= end;

  const dot = (ev) => `
          <button type="button" class="tl-dot ${ev.kind === 'outcome' ? 'is-outcome' : ''}" data-arena="${esc(ev.arena)}"
            data-event="${esc(ev.id)}" aria-controls="ev-${esc(ev.id)}" aria-pressed="false"
            style="left:${pct(ev.date)}%">
            <span class="tl-date">${esc(shortDate(ev.date))}</span><span class="visually-hidden">: ${esc(ev.title)} (${esc(ev.date_label)})</span>
          </button>`;

  return `
  <div class="tl" data-timeline>
    <div class="tl-key">
      ${data.arenas.map((a) => `<span><i data-arena="${esc(a.id)}"></i>${esc(a.label)}</span>`).join('')}
      <span><i class="is-outcome"></i>Outcome data</span>
    </div>
    <div class="tl-axis" role="group" aria-label="Timeline of events, ${years[0]} to ${years[years.length - 1]}">
      ${data.arenas
        .map(
          (a) => `
      <div class="tl-lane">
        <span class="tl-lane-label">${esc(a.label)}</span>
        <div class="tl-track">${events.filter((e) => e.arena === a.id).map(dot).join('')}
        </div>
      </div>`
        )
        .join('')}
      <div class="tl-years" aria-hidden="true">
        <span class="tl-lane-label"></span>
        <div class="tl-track">
          ${years.map((y) => `<span class="tl-year" style="left:${pct(`${y}-01-01`)}%">${y}</span>`).join('')}
          ${todayInRange ? `<span class="tl-today" style="left:${pct(today)}%">Today</span>` : ''}
        </div>
      </div>
    </div>
    <ol class="tl-list" aria-label="Events in order">
      ${events
        .map(
          (ev) => `<li><button type="button" class="tl-item" data-event="${esc(ev.id)}" aria-controls="ev-${esc(ev.id)}" aria-pressed="false">
        <i data-arena="${esc(ev.arena)}" class="${ev.kind === 'outcome' ? 'is-outcome' : ''}"></i>
        <span class="tl-item-date">${esc(ev.date_label)}</span><span class="tl-item-title">${esc(ev.title)}</span></button></li>`
        )
        .join('')}
    </ol>
    ${slideDeck({
      label: 'Events in date order',
      slides: events.map((ev) => eventCard(ev, arenaLabel[ev.arena], stageInfo)),
      className: 'tl-cards',
      labelPrefix: 'Event',
      fit: 'each',
      controls: 'top',
    })}
  </div>`;
}

export function studyDeck(data, pipeline, { label = 'Cards', labelPrefix = '' } = {}) {
  const stageInfo = Object.fromEntries(pipeline.stages.map((s) => [Number(s.n), s]));
  const slides = data.studies.map((s) => `
        <article class="study-slide" id="study-${esc(s.id)}" aria-labelledby="study-${esc(s.id)}-title">
          <span class="eyebrow">${labelPrefix ? `${esc(labelPrefix)} ` : ''}${esc(s.n)} of ${esc(String(data.studies.length).padStart(2, '0'))}</span>
          <h3 id="study-${esc(s.id)}-title" class="study-slide-title">${esc(s.title)}</h3>
          <p class="slide-big">${esc(s.finding)}</p>
          ${s.list ? `<ul class="card-list">${s.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${s.stages?.length ? `<ul class="stage-chips" aria-label="Pipeline stages">${s.stages
            .map((n) => stageInfo[n])
            .filter(Boolean)
            .map((st) => `<li><a class="pill" href="${esc(pageHref(st.file))}">${esc(st.n)} ${esc(st.short)}</a></li>`)
            .join('')}</ul>` : ''}
          <p class="apa">${apaHtml(s.apa)} <a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.url)}</a></p>
          ${statusBadge(s)}
        </article>`);
  return slideDeck({ label, slides, labelPrefix, className: 'study-deck' });
}

