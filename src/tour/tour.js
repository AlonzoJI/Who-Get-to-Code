// Guided tour on the home page. Hydrates the closed tour dialog the build
// rendered from tour-dialog.js (React). The screens are built at build time inside
// <template id="tour-template"> (src/tour/render.js), so the page without JS is
// the normal home page. tour-dialog.js opens the tour on a first visit, from the hero's
// "Replay the intro" button (data-tour-replay) or from #tour, and keeps the
// finished or skipped state in localStorage (TOUR_KEY) and the role in ROLE_KEY.
import '../styles/pipeline.css';
import '../styles/walkthrough.css';
import '../styles/tour.css';
import '../slides/slides.js';
import { createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { TourDialog } from './tour-dialog.js';

const mount = document.querySelector('[data-island="tour"]');
if (mount) hydrateRoot(mount, createElement(TourDialog));
