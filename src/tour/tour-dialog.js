// Guided tour as a React component. The build renders the closed <dialog> with
// react-dom/server (src/tour/render.js), and tour.js hydrates it. A closed dialog
// is never shown, so the page without JS is the normal home page. The screens
// themselves stay in <template id="tour-template">, so they add no headings or
// ids to the page until the tour opens; the component reads them from there.
//
// showModal() makes the rest of the page inert (focus stays in the tour), Escape
// fires "cancel" (treated as Skip) and the dialog has aria-modal semantics built in.
// Written with createElement, not JSX, so Node runs it as is in the build.
import { createElement as h, useEffect, useRef, useState } from 'react';
import { TOUR_KEY, normalizeTourState, shouldStartTour, showReplay, wantsRestart, progressLabel, tourNeighbors, clampScreen } from './model.js';
import { ROLE_KEY, normalizeRole } from '../walkthrough/model.js';

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

// Every screen in the template, as { id, labelledBy, html }.
export function readScreens(template) {
  if (!template) return [];
  return [...template.content.querySelectorAll('.tour-screen')].map((s) => ({
    id: s.dataset.screen,
    labelledBy: s.getAttribute('aria-labelledby'),
    html: s.innerHTML,
  }));
}

// Shows or hides the hero's "Replay the intro" button.
const syncReplay = () => {
  const wrap = document.querySelector('[data-tour-replay-wrap]');
  if (wrap) wrap.hidden = !showReplay(store.get(TOUR_KEY));
};

export function TourDialog({ templateId = 'tour-template' }) {
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);
  const [screens, setScreens] = useState(null); // read from the template on first open
  const [current, setCurrent] = useState(1);
  const [shown, setShown] = useState(0); // bumps on every open and move, to place focus
  const opener = useRef(null); // the control that opened the tour; focus returns there
  const outcome = useRef(null);
  const total = screens?.length ?? 0;

  const show = (n) => {
    setCurrent(clampScreen(n, total || 1));
    setShown((x) => x + 1);
  };

  const open = (from = null) => {
    opener.current = from;
    outcome.current = null;
    setScreens((s) => s ?? readScreens(document.getElementById(templateId)));
    setCurrent(1);
    setShown((x) => x + 1);
  };

  const finish = (state) => {
    outcome.current = state;
    dialogRef.current?.close();
  };

  // Start on a first visit, from the hero button, or from #tour.
  useEffect(() => {
    if (typeof HTMLDialogElement !== 'function' || !document.getElementById(templateId)) return undefined;
    syncReplay();
    const replay = document.querySelector('[data-tour-replay]');
    const onReplay = () => open(replay);
    replay?.addEventListener('click', onReplay);
    if (shouldStartTour({ state: normalizeTourState(store.get(TOUR_KEY)), hash: location.hash, search: location.search })) open();
    // "Take the tour again" from the footer of the home page itself only changes the hash.
    const onHash = () => {
      if (location.hash === '#tour' && !dialogRef.current?.open) open();
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      replay?.removeEventListener('click', onReplay);
      window.removeEventListener('hashchange', onHash);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Open the dialog and move focus to the screen heading.
  useEffect(() => {
    const el = dialogRef.current;
    if (!shown || !screens || !el) return;
    document.documentElement.classList.add('tour-open');
    if (!el.open) el.showModal();
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    el.querySelectorAll('.tour-screen')[current - 1]?.querySelector('.tour-h')?.focus();
  }, [shown, current, screens]);

  // Dialog events, link clicks and the role picker (inside the screens' HTML).
  useEffect(() => {
    const el = dialogRef.current;
    if (!el || !screens) return undefined;
    const onCancel = () => { outcome.current = 'skipped'; };
    // Leaving through a link in the tour also counts as seen, so the next visit opens the site.
    const onClick = (e) => {
      if (e.target.closest('a[href]')) store.set(TOUR_KEY, 'skipped');
    };
    const onClose = () => {
      store.set(TOUR_KEY, outcome.current ?? 'skipped');
      document.documentElement.classList.remove('tour-open');
      if (wantsRestart(location.hash, location.search)) history.replaceState(null, '', location.pathname);
      window.scrollTo(0, 0);
      syncReplay();
      setShown(0);
      const from = opener.current;
      opener.current = null;
      if (from?.isConnected && !from.closest('[hidden]')) {
        from.focus({ preventScroll: true });
        return;
      }
      const h1 = document.querySelector('main h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      }
    };

    // Same key and model as walkthrough.html, so a choice here carries over there.
    const radios = [...el.querySelectorAll('input[name="tour-role"]')];
    const lists = [...el.querySelectorAll('.tour-role-list')];
    const applyRole = (role) => {
      for (const list of lists) list.hidden = role !== null && list.dataset.role !== role;
    };
    const saved = normalizeRole(store.get(ROLE_KEY));
    for (const r of radios) r.checked = r.value === saved;
    applyRole(saved);
    const onRole = (e) => {
      if (e.target.name !== 'tour-role' || !e.target.checked) return;
      store.set(ROLE_KEY, e.target.value);
      applyRole(e.target.value);
    };

    el.addEventListener('cancel', onCancel);
    el.addEventListener('click', onClick);
    el.addEventListener('close', onClose);
    el.addEventListener('change', onRole);
    return () => {
      el.removeEventListener('cancel', onCancel);
      el.removeEventListener('click', onClick);
      el.removeEventListener('close', onClose);
      el.removeEventListener('change', onRole);
    };
  }, [screens]);

  const { back, next } = tourNeighbors(current, total);
  const last = total > 0 && next === null;
  return h('dialog', { ref: dialogRef, className: 'tour', 'aria-label': 'Guided tour' },
    h('div', { className: 'tour-in' },
      h('div', { className: 'tour-top' },
        h('p', { className: 'tour-progress', 'aria-live': 'polite' }, total ? progressLabel(current, total) : ''),
        h('div', { className: 'tour-bar', 'aria-hidden': 'true' },
          h('span', { style: total ? { width: `${((current / total) * 100).toFixed(2)}%` } : undefined })),
        h('button', { type: 'button', className: 'btn sm', 'data-tour': 'skip', onClick: () => finish('skipped') }, 'Skip tour')),
      h('div', { className: 'tour-body', ref: bodyRef },
        (screens ?? []).map((s, i) => h('section', {
          key: s.id,
          className: 'tour-screen',
          'data-screen': s.id,
          'aria-labelledby': s.labelledBy,
          hidden: i + 1 !== current,
          dangerouslySetInnerHTML: { __html: s.html },
        }))),
      h('div', { className: 'tour-nav' },
        h('button', { type: 'button', className: 'btn', 'data-tour': 'back', hidden: back === null, onClick: () => show(current - 1) },
          h('span', { 'aria-hidden': 'true' }, '←'), ' Back'),
        h('button', { type: 'button', className: 'btn primary', 'data-tour': 'next', onClick: () => (last ? finish('finished') : show(current + 1)) },
          last ? 'Explore the site ' : 'Next ', h('span', { 'aria-hidden': 'true' }, '→')))));
}
