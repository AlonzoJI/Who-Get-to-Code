// STEM outreach directory: hydrates the React directory and funding chart
// (directory-view.js) and loads approved listings from /api/outreach once.
// Filtering happens in the browser; the filters live in the URL.
import '../styles/outreach.css';
import { createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { OutreachDirectory, FundingChart } from './directory-view.js';

const listMount = document.querySelector('[data-island="outreach-directory"]');
const fundingMount = document.getElementById('od-funding');
const loading = { status: 'loading', listings: [], funding: null };
const listRoot = listMount ? hydrateRoot(listMount, createElement(OutreachDirectory, { data: loading })) : null;
const fundingRoot = fundingMount ? hydrateRoot(fundingMount, createElement(FundingChart, { data: loading })) : null;

function show(data) {
  listRoot?.render(createElement(OutreachDirectory, { data }));
  fundingRoot?.render(createElement(FundingChart, { data }));
}

try {
  const res = await fetch('api/outreach', { headers: { Accept: 'application/json' } });
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  show({ status: 'ready', listings: body.data, funding: body.funding });
} catch (err) {
  console.warn('Outreach directory could not load:', err.message);
  show({ status: 'error', listings: [], funding: null });
}
