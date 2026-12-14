// The kind of figure a record is, under the data rule of Dec 13, 2026.
//   verified     a published number confirmed at its url
//   proxy        a verified number that measures something close (`proxy` sentence)
//   estimate     a number calculated from published inputs (`estimate` sentence,
//                `estimate_inputs`, `verified: false`); never shown as verified
//   placeholder  null or unverified without an estimate (should no longer occur)
//   author       the author's own chapter records (`author_record: true`, `verified: false`),
//                only for the ColorStack chapter tiles; never counted as verified
//   hidden       `hidden: true`, not rendered at all
// Works on /data records and on MongoDB datapoints (same field names), and runs
// in the build, the browser and node --test.

export const hasNumber = (r) => typeof r?.value === 'number' && Number.isFinite(r.value);
export const isHidden = (r) => r?.hidden === true;
export const isProxy = (r) => typeof r?.proxy === 'string' && r.proxy.trim() !== '';
export const isAuthorRecord = (r) => (r?.author_record === true || r?.authorRecord === true) && hasNumber(r);
export const isEstimate = (r) => typeof r?.estimate === 'string' && r.estimate.trim() !== '';

// Records with no `value` key at all (text findings) are verified by their flag alone.
export const isVerified = (r) =>
  r != null && r.verified === true && !isEstimate(r) && (hasNumber(r) || !('value' in r));

// A number the site can show: verified, proxy or estimate.
export const isShownNumber = (r) => r != null && hasNumber(r) && (r.verified === true || isEstimate(r));

export function figureKind(r) {
  if (r == null) return 'placeholder';
  if (isHidden(r)) return 'hidden';
  if (isAuthorRecord(r)) return 'author';
  if (isEstimate(r)) return hasNumber(r) || !('value' in r) ? 'estimate' : 'placeholder';
  if (isVerified(r)) return isProxy(r) ? 'proxy' : 'verified';
  return 'placeholder';
}

export const KIND_LABELS = { verified: 'Verified', proxy: 'Proxy', estimate: 'Estimate', placeholder: 'Placeholder', hidden: 'Hidden', author: 'Chapter records' };
