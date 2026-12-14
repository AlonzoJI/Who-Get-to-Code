// Guided path on walkthrough.html. The page is complete without this script
// (every step on one long page). This adds one-step-at-a-time navigation driven
// by the URL hash (#step-3), and remembers "I teach" or "I counsel" in localStorage.
import '../styles/pipeline.css';
import '../styles/walkthrough.css';
import '../slides/slides.js';
import { ROLE_KEY, normalizeRole, orderRoles, parseStep, stepHash, progressLabel, neighbors } from './model.js';

const root = document.querySelector('[data-walkthrough]');
if (root) init(root);

function init(root) {
  const steps = [...root.querySelectorAll('.wt-step')];
  const total = steps.length;
  const tocLinks = [...root.querySelectorAll('.wt-toc a')];
  const label = root.querySelector('.wt-progress-label');
  const titleOf = (n) => steps[n - 1].querySelector('.wt-q')?.textContent.trim() ?? `Step ${n}`;
  let oneAtATime = true;
  let current = parseStep(location.hash, total) ?? 1;

  // ── role ──
  const radios = [...root.querySelectorAll('input[name="wt-role"]')];
  const roleIds = radios.map((r) => r.value);
  const applyRole = (role) => {
    for (const box of root.querySelectorAll('.wt-actions')) {
      const cards = Object.fromEntries([...box.children].map((c) => [c.dataset.role, c]));
      for (const id of orderRoles(roleIds, role)) if (cards[id]) box.append(cards[id]);
      for (const [id, card] of Object.entries(cards)) card.classList.toggle('is-mine', id === role);
    }
  };
  let saved = null;
  try { saved = normalizeRole(localStorage.getItem(ROLE_KEY)); } catch (e) {}
  for (const r of radios) {
    r.checked = r.value === saved;
    r.addEventListener('change', () => {
      if (!r.checked) return;
      try { localStorage.setItem(ROLE_KEY, r.value); } catch (e) {}
      applyRole(r.value);
    });
  }
  applyRole(saved);

  // ── Next and Back on every step ──
  steps.forEach((step, i) => {
    const n = i + 1;
    const nav = step.querySelector('.wt-nav');
    if (!nav) return;
    const { back, next } = neighbors(n, total);
    nav.innerHTML = `${back ? `<a class="btn" href="${stepHash(back)}"><span aria-hidden="true">←</span> Back</a>` : ''}
      <p class="wt-nav-count">${progressLabel(n, total)}</p>
      ${next
        ? `<a class="btn primary" href="${stepHash(next)}">Next<span class="visually-hidden">: ${escapeText(titleOf(next))}</span> <span aria-hidden="true">→</span></a>`
        : `<a class="btn primary" href="for-schools.html">More resources for schools <span aria-hidden="true">→</span></a>`}`;
  });

  // ── one step at a time or the whole page ──
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'btn text sm wt-all';
  root.querySelector('.wt-toc-wrap')?.append(toggle);
  toggle.addEventListener('click', () => {
    oneAtATime = !oneAtATime;
    render();
    if (oneAtATime) focusStep(current);
  });

  function render() {
    root.classList.toggle('wt-js', oneAtATime);
    toggle.textContent = oneAtATime ? 'Show all steps on one page' : 'Show one step at a time';
    steps.forEach((step, i) => {
      step.hidden = oneAtATime && i + 1 !== current;
      const nav = step.querySelector('.wt-nav');
      if (nav) nav.hidden = !oneAtATime;
    });
    tocLinks.forEach((a, i) => {
      if (oneAtATime && i + 1 === current) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
      a.classList.toggle('done', oneAtATime && i + 1 < current);
    });
    if (label) label.textContent = oneAtATime ? progressLabel(current, total) : '';
  }

  // Focus the heading so screen readers announce the new step; it scrolls into view too.
  function focusStep(n) {
    const heading = steps[n - 1].querySelector('.wt-q');
    if (!heading) return;
    // Start the step at the eyebrow above the heading, below the sticky nav.
    (heading.previousElementSibling ?? heading).scrollIntoView({ block: 'start' });
    heading.focus({ preventScroll: true });
  }

  window.addEventListener('hashchange', () => {
    const n = parseStep(location.hash, total);
    if (n == null) return; // the skip link and other anchors are left alone
    current = n;
    render();
    focusStep(n);
  });

  render();
  if (parseStep(location.hash, total) != null) focusStep(current);
}

function escapeText(text) {
  const span = document.createElement('span');
  span.textContent = text;
  return span.innerHTML;
}
