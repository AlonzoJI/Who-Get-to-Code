// Build-time HTML for the outreach directory, rendered from the React
// components in directory-view.js. directory.js hydrates both.
//   <!-- @outreach-directory -->  filters, note, count and cards (loading state)
//   <!-- @outreach-funding -->    the funding chart (empty until the API answers)
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { OutreachDirectory, FundingChart } from './directory-view.js';

export const outreachDirectory = () =>
  `<div data-island="outreach-directory">${renderToString(createElement(OutreachDirectory))}</div>`;

// Rendered straight into <div id="od-funding">, which is the hydration root.
export const outreachFunding = () => renderToString(createElement(FundingChart));
