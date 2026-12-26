import type { ManoFill, ManoForm, ManoSource } from './types';

/*
 * What may go into a form, whoever proposes it. The endpoint runs this on what
 * the AI suggests; the browser runs it on a visitor's saved details.
 */

/**
 * Whether text holds a card number or a South African ID number. Both are long
 * numbers ending in a Luhn check digit, so they can be caught even when they
 * turn up in a general field such as "Notes".
 */
export function holdsSensitiveNumber(text: string): boolean {
  for (const run of text.match(/\d(?:[ -]?\d)+/g) ?? []) {
    const digits = run.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) continue;
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      let d = Number(digits[digits.length - 1 - i]);
      if (i % 2 === 1) d = d > 4 ? d * 2 - 9 : d * 2;
      sum += d;
    }
    if (sum % 10 === 0) return true;
  }
  return false;
}

/** Field types a browser only accepts in one exact form. */
export const VALUE_SHAPES: Record<string, { pattern: RegExp; hint: string }> = {
  date: { pattern: /^\d{4}-\d{2}-\d{2}$/, hint: 'date, written YYYY-MM-DD' },
  month: { pattern: /^\d{4}-\d{2}$/, hint: 'month, written YYYY-MM' },
  time: { pattern: /^\d{2}:\d{2}$/, hint: 'time, written HH:MM in 24 hours' },
  'datetime-local': { pattern: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, hint: 'date and time, written YYYY-MM-DDTHH:MM' },
  number: { pattern: /^-?\d+(\.\d+)?$/, hint: 'number, digits only' },
};

/** Keep only values for fields the form really has, in a shape those fields accept. */
export function checkFill(form: ManoForm, values: unknown): ManoFill | null {
  if (!values || typeof values !== 'object') return null;
  const fields: ManoFill['fields'] = [];
  for (const field of form.fields) {
    const raw = (values as Record<string, unknown>)[field.name];
    if (typeof raw !== 'string' && typeof raw !== 'number' && typeof raw !== 'boolean') continue;
    let value = String(raw).trim().slice(0, 2000);
    if (!value || holdsSensitiveNumber(value)) continue;
    if (field.options) {
      const wanted = value.toLowerCase();
      const option = field.options.find((o) => o.value.toLowerCase() === wanted || o.label.toLowerCase() === wanted);
      if (!option) continue;
      value = option.value;
    } else if (field.type === 'checkbox') {
      if (!/^(true|false)$/i.test(value)) continue;
      value = value.toLowerCase();
    } else if (VALUE_SHAPES[field.type] && !VALUE_SHAPES[field.type].pattern.test(value)) {
      // The browser would leave the field empty while the answer said it was filled.
      continue;
    }
    fields.push({ name: field.name, label: field.label, value });
  }
  return fields.length ? { fields } : null;
}

/** Everything put into a form so far: earlier turns' values, with the newest winning. */
export function mergeFilled(
  turns: { source: ManoSource | null; filled?: ManoFill['fields'] }[],
  source: ManoSource | null,
  fill: ManoFill | undefined,
): ManoFill['fields'] | undefined {
  if (!source || !fill?.fields.length) return undefined;
  const earlier = [...turns].reverse().find((t) => t.filled && t.source?.href === source.href)?.filled ?? [];
  const names = new Set(fill.fields.map((f) => f.name));
  return [...earlier.filter((f) => !names.has(f.name)), ...fill.fields];
}
