// Clean URLs. vercel.json sets cleanUrls, so /about serves about.html and
// /about.html redirects to /about. Data files name pages by their file
// (data/pages.json "file": "stage-1-offers.html"), and links use pageHref to
// drop the extension. Links stay relative, like the rest of the build (base './').
//
//   pageHref('stage-1-offers.html')   -> 'stage-1-offers'
//   pageHref('index.html#pipeline')   -> './#pipeline'
//   pageHref('https://example.org/a.html') is left as is
export function pageHref(href) {
  const m = /^([\w-]+)\.html((?:[?#].*)?)$/.exec(String(href ?? ''));
  if (!m) return href;
  return m[1] === 'index' ? `./${m[2]}` : `${m[1]}${m[2]}`;
}

// Every internal "<page>.html" link in built HTML, rewritten to the clean form.
// The build runs it last over each page as a safety net.
export function cleanPageLinks(html, pageNames) {
  const names = [...pageNames].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  if (!names) return html;
  const re = new RegExp(`(\\shref=")(${names})\\.html((?:[?#][^"]*)?)"`, 'g');
  return html.replace(re, (_, pre, name, rest) => `${pre}${name === 'index' ? './' : name}${rest}"`);
}
