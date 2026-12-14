// The deployed build reads /data directly, so it is the source of truth. The
// database is filled by a separate seed run and can lag behind a deploy. Live
// updates use the database only when it matches the build record for record;
// otherwise every chart keeps the build version, so old and new numbers never mix.
// Safe in the browser and in Node.

const key = (d) => `${d.sourceFile}|${d.recordId}`;
const fingerprint = (d) => `${d.value ?? ''}|${d.year ?? ''}|${d.verified === true}`;

// Expected fingerprints from buildDatapoints(/data), computed at build time.
export function expectedFingerprints(docs) {
  return Object.fromEntries(docs.map((d) => [key(d), fingerprint(d)]));
}

// True when any record the build knows has a different value, year or verified flag in the API.
export function isStaleSeed(apiDocs, expected) {
  if (!expected) return false;
  return apiDocs.some((d) => key(d) in expected && expected[key(d)] !== fingerprint(d));
}
