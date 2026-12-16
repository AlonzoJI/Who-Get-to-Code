// Rollback timeline. The event cards are a slide deck (src/slides/slides.js):
// Back, Next, dots, arrow keys and swipe step through them in date order. The
// dots on the timeline and the list of events open a card too.
// Without JS every card stays visible, so the page still reads top to bottom.
import './styles/rollback.css';
import { hydrateDeck } from './slides/slides.js';

const root = document.querySelector('[data-timeline]');
const deckEl = root?.querySelector('[data-slides]');
const ready = deckEl ? hydrateDeck(deckEl) : null;
if (root && ready) ready.then((deck) => init(root, deck));

function init(root, deck) {
  const cards = deck.slides.map((slide) => slide.querySelector('.ev-card'));
  const order = cards.map((c) => c.id.replace(/^ev-/, ''));
  const triggers = [...root.querySelectorAll('[data-event]')];
  const dots = [...root.querySelectorAll('.tl-dot')].sort(
    (a, b) => parseFloat(a.style.left) - parseFloat(b.style.left)
  );
  root.classList.add('is-enhanced');

  const sync = () => {
    const id = order[deck.index];
    for (const t of triggers) t.setAttribute('aria-pressed', String(t.dataset.event === id));
    try { history.replaceState(null, '', `#${id}`); } catch (e) {}
  };
  deckEl.addEventListener('slides:change', sync);

  const select = (id, { focusCard = false } = {}) => {
    const i = order.indexOf(id);
    if (i < 0) return;
    deck.go(i, { focus: focusCard ? 'heading' : null });
    sync();
  };

  for (const t of triggers) {
    t.addEventListener('click', () => select(t.dataset.event, { focusCard: t.classList.contains('tl-item') }));
  }

  // Left/Right arrows step through the dots in date order.
  root.querySelector('.tl-axis')?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = dots.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = dots[(i + (e.key === 'ArrowRight' ? 1 : -1) + dots.length) % dots.length];
    next.focus();
    select(next.dataset.event);
  });

  const hashId = () => decodeURIComponent(location.hash.slice(1)).replace(/^ev-/, '');
  const fromHash = hashId();
  select(order.includes(fromHash) ? fromHash : order[deck.index]);

  // In-page links like #diversity-reports open that event's card.
  window.addEventListener('hashchange', () => {
    const id = hashId();
    if (order.includes(id)) select(id, { focusCard: true });
  });
}
