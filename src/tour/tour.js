// Guided tour on the home page. The screens are built at build time inside
// <template id="tour-template"> (src/tour/render.js), so the page without JS is the
// normal home page. This script shows them one at a time in a native modal <dialog>:
// showModal() makes the rest of the page inert (focus stays in the tour), Escape
// fires "cancel" (treated as Skip) and the dialog has aria-modal semantics built in.
import '../styles/pipeline.css';
import '../styles/walkthrough.css';
import '../styles/tour.css';
import { TOUR_KEY, normalizeTourState, shouldStartTour, showReplay, wantsRestart, progressLabel, tourNeighbors, clampScreen } from './model.js';
import { ROLE_KEY, normalizeRole } from '../walkthrough/model.js';

const template = document.getElementById('tour-template');
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

let dialog = null;
// Where focus goes when the tour closes: the control that opened it, or the h1
// when the tour opened on its own.
let opener = null;
const replayWrap = document.querySelector('[data-tour-replay-wrap]');
const replayButton = document.querySelector('[data-tour-replay]');
const syncReplay = () => {
  if (replayWrap) replayWrap.hidden = !showReplay(store.get(TOUR_KEY));
};

if (template && typeof HTMLDialogElement === 'function') {
  syncReplay();
  replayButton?.addEventListener('click', () => open(replayButton));
  if (shouldStartTour({ state: normalizeTourState(store.get(TOUR_KEY)), hash: location.hash, search: location.search })) open();
  // "Take the tour again" from the footer of the home page itself only changes the hash.
  window.addEventListener('hashchange', () => {
    if (location.hash === '#tour' && !dialog?.open) open();
  });
}

function build() {
  const el = document.createElement('dialog');
  el.className = 'tour';
  el.setAttribute('aria-label', 'Guided tour');
  el.innerHTML = `
    <div class="tour-in">
      <div class="tour-top">
        <p class="tour-progress" aria-live="polite"></p>
        <div class="tour-bar" aria-hidden="true"><span></span></div>
        <button type="button" class="btn sm" data-tour="skip">Skip tour</button>
      </div>
      <div class="tour-body"></div>
      <div class="tour-nav">
        <button type="button" class="btn" data-tour="back"><span aria-hidden="true">←</span> Back</button>
        <button type="button" class="btn primary" data-tour="next"></button>
      </div>
    </div>`;
  el.querySelector('.tour-body').append(template.content.cloneNode(true));
  document.body.append(el);
  return el;
}

function open(from = null) {
  opener = from;
  dialog ??= init(build());
  dialog.showTour(1);
}

function init(el) {
  const screens = [...el.querySelectorAll('.tour-screen')];
  const total = screens.length;
  const progress = el.querySelector('.tour-progress');
  const bar = el.querySelector('.tour-bar span');
  const back = el.querySelector('[data-tour="back"]');
  const next = el.querySelector('[data-tour="next"]');
  const body = el.querySelector('.tour-body');
  let current = 1;
  let outcome = null;

  function show(n) {
    current = clampScreen(n, total);
    screens.forEach((s, i) => { s.hidden = i + 1 !== current; });
    const { back: b, next: nx } = tourNeighbors(current, total);
    progress.textContent = progressLabel(current, total);
    bar.style.width = `${((current / total) * 100).toFixed(2)}%`;
    back.hidden = b === null;
    next.innerHTML = nx === null
      ? 'Explore the site <span aria-hidden="true">→</span>'
      : 'Next <span aria-hidden="true">→</span>';
    body.scrollTop = 0;
    screens[current - 1].querySelector('.tour-h')?.focus();
  }

  function finish(state) {
    outcome = state;
    el.close();
  }

  el.showTour = (n) => {
    outcome = null;
    document.documentElement.classList.add('tour-open');
    if (!el.open) el.showModal();
    show(n);
  };

  back.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => (current === total ? finish('finished') : show(current + 1)));
  el.querySelector('[data-tour="skip"]').addEventListener('click', () => finish('skipped'));
  // Escape: let the dialog close and count it as a skip.
  el.addEventListener('cancel', () => { outcome = 'skipped'; });
  // Leaving through a link in the tour also counts as seen, so the next visit opens the site.
  el.addEventListener('click', (e) => {
    if (e.target.closest('a[href]')) store.set(TOUR_KEY, 'skipped');
  });

  el.addEventListener('close', () => {
    store.set(TOUR_KEY, outcome ?? 'skipped');
    document.documentElement.classList.remove('tour-open');
    if (wantsRestart(location.hash, location.search)) {
      history.replaceState(null, '', location.pathname);
    }
    window.scrollTo(0, 0);
    syncReplay();
    if (opener?.isConnected && !opener.closest('[hidden]')) {
      opener.focus({ preventScroll: true });
      opener = null;
      return;
    }
    opener = null;
    const h1 = document.querySelector('main h1');
    if (h1) {
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  });

  initRoles(el);
  return el;
}

// Same key and model as walkthrough.html, so a choice here carries over there.
function initRoles(el) {
  const radios = [...el.querySelectorAll('input[name="tour-role"]')];
  const lists = [...el.querySelectorAll('.tour-role-list')];
  const apply = (role) => {
    for (const list of lists) list.hidden = role !== null && list.dataset.role !== role;
  };
  const saved = normalizeRole(store.get(ROLE_KEY));
  for (const r of radios) {
    r.checked = r.value === saved;
    r.addEventListener('change', () => {
      if (!r.checked) return;
      store.set(ROLE_KEY, r.value);
      apply(r.value);
    });
  }
  apply(saved);
}

