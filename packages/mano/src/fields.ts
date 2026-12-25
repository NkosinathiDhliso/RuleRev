/*
 * Which form fields Mano must never read out, ask for or fill. The same rule
 * runs on the server (so the AI is never told these fields exist) and in the
 * browser (so nothing is written into them even if it were).
 */
const SENSITIVE =
  /password|passcode|passwd|pwd|secret|token|\botp\b|\bpin\b|card|cvv|cvc|ccnum|iban|routing|account.?(no\b|num)|sort.?code|\bssn\b|social.?sec|national.?id|\bid.?(no\b|num)|identity|passport|licen[cs]e.?(no\b|num)|tax.?(id\b|no\b|num)/i;

export function isSensitiveField(field: { name: string; type: string; autocomplete?: string | null; label?: string }): boolean {
  if (field.type === 'password') return true;
  const autocomplete = (field.autocomplete ?? '').toLowerCase();
  if (/^cc-|password|one-time-code/.test(autocomplete)) return true;
  return SENSITIVE.test(field.name) || SENSITIVE.test(field.label ?? '');
}

/** Input types that are not something a visitor types an answer into. */
export const UNFILLABLE_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file', 'password']);
