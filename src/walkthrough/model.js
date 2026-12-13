// Pure helpers for the walkthrough (walkthrough.html). No DOM here, so the
// same logic runs in the browser and in tests/walkthrough.test.js.

export const ROLES = ['teach', 'counsel'];
export const ROLE_KEY = 'wgc-role';

// "#step-3" -> 3. Anything else, or a step outside 1..total, -> null.
export function parseStep(hash, total) {
  const match = /^#step-(\d+)$/.exec(hash ?? '');
  if (!match) return null;
  const n = Number(match[1]);
  return n >= 1 && n <= total ? n : null;
}

export const stepHash = (n) => `#step-${n}`;

// Only a known role id counts; a stale or edited localStorage value is ignored.
export const normalizeRole = (value) => (ROLES.includes(value) ? value : null);

// The chosen role's action comes first; with no choice, the data order stays.
export function orderRoles(roles, chosen) {
  const role = normalizeRole(chosen);
  if (!role) return [...roles];
  return [role, ...roles.filter((r) => r !== role)];
}

export const progressLabel = (n, total) => `Step ${n} of ${total}`;

// Next and Back targets for step n; null at either end.
export function neighbors(n, total) {
  return { back: n > 1 ? n - 1 : null, next: n < total ? n + 1 : null };
}
