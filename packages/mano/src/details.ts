/*
 * The Mano file: a visitor's own everyday details, in a file they keep. They
 * save it from a form they have filled in and attach it on any site that has
 * Mano. Everything here runs in the browser: the file's contents are never
 * sent to the endpoint or the AI. Framework-free, like ./attachment.
 */

import { AttachmentError } from './attachment';
import { checkFill, holdsSensitiveNumber } from './fill';
import type { ManoField, ManoFill, ManoListedForm, ManoSource } from './types';

/**
 * The only details a Mano file can hold. A closed list, so a site cannot get
 * anything into the file, or out of it, beyond these.
 * `label` patterns match a whole label, so "Referee's email" is not "Email".
 */
const DETAILS = {
  name: { auto: ['name'], label: /^(your |full |contact |first and last )?names?( and surname)?$|^contact person$|^(your )?full name$/ },
  first_name: { auto: ['given-name'], label: /^(your )?(first|given) names?$/ },
  last_name: { auto: ['family-name'], label: /^(your )?(last|family) name$|^surname$/ },
  email: { auto: ['email'], label: /^(your |work |business |contact |company )?e ?mail( address)?$/ },
  phone: {
    auto: ['tel'],
    label: /^(your |work |business |contact |mobile |cell )?(tele)?phone( number| no)?$|^(mobile|cell|cellphone|tel)( number| no)?$|^contact (number|no)$/,
  },
  organisation: {
    auto: ['organization'],
    label: /^(your |registered )?(company|organi[sz]ation|business|employer)( name)?$/,
  },
  role: { auto: ['organization-title'], label: /^(your |their |contact |job )?(role|position)$|^(your )?job title$/ },
  registration_number: { auto: [], label: /^(company |business )?(registration|reg) (number|no)$/ },
  vat_number: { auto: [], label: /^vat( registration)?( number| no)?$/ },
  website: { auto: ['url'], label: /^(your |company )?(website|web address|site url)( address| url)?$/ },
  address: { auto: ['street-address', 'address-line1'], label: /^(your |street |postal |physical |business |delivery |company )?address( line 1)?$/ },
  city: { auto: ['address-level2'], label: /^city$|^town$|^(city|town) (or )?(town|city)$/ },
  province: { auto: ['address-level1'], label: /^province$|^state$|^(state|province) (or )?(province|state)$/ },
  postal_code: { auto: ['postal-code'], label: /^(postal|post|zip) ?code$|^zip$/ },
  country: { auto: ['country', 'country-name'], label: /^country$/ },
} as const;

export type DetailKey = keyof typeof DETAILS;
export type Details = Partial<Record<DetailKey, string>>;

const KEYS = Object.keys(DETAILS) as DetailKey[];
const MAX_VALUE = 300;
const MAX_FILE = 20_000;

export const DETAILS_FILE = 'mano-details.json';
export const DETAILS_ACCEPT = 'application/json,.json';
/** Stands in for the visitor's message when a Mano file was used. */
export const DETAILS_QUESTION = 'I filled in the form from my saved details.';
export const DETAILS_NOTICE = 'A Mano file stays on your device.';
export const DETAILS_SAVED = `Saved as ${DETAILS_FILE}. Attach it on any site with Mano. Anyone who opens the file can read it, so keep it private.`;

function plain(text: string): string {
  return text
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/\((required|optional)\)/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Which saved detail a field asks for, if any: by its autocomplete hint, its label, then its name. */
export function detailFor(field: Pick<ManoField, 'name' | 'label' | 'type' | 'autocomplete'>): DetailKey | null {
  if (field.type === 'checkbox' || field.type === 'radio') return null;
  const hints = (field.autocomplete ?? '').split(/\s+/).filter(Boolean);
  const hint = hints[hints.length - 1];
  if (hint) {
    const key = KEYS.find((k) => (DETAILS[k].auto as readonly string[]).includes(hint));
    if (key) return key;
  }
  for (const text of [plain(field.label), plain(field.name)]) {
    const key = text && KEYS.find((k) => DETAILS[k].label.test(text));
    if (key) return key;
  }
  return null;
}

export function isDetailsFile(file: File): boolean {
  return file.type === 'application/json' || /\.json$/i.test(file.name);
}

/** Keep only known details, as short plain text. A file may have been edited by anyone. */
function clean(raw: unknown): Details {
  const details: Details = {};
  if (!raw || typeof raw !== 'object') return details;
  for (const key of KEYS) {
    const value = Object.prototype.hasOwnProperty.call(raw, key) ? (raw as Record<string, unknown>)[key] : null;
    if (typeof value !== 'string') continue;
    const text = value.trim();
    if (text && text.length <= MAX_VALUE && !holdsSensitiveNumber(text)) details[key] = text;
  }
  return details;
}

export async function readDetails(file: File): Promise<Details> {
  const wrong = new AttachmentError('That is not a Mano file.');
  if (file.size > MAX_FILE) throw wrong;
  let data: { mano?: unknown; details?: unknown } | null;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw wrong;
  }
  if (data?.mano !== 1) throw wrong;
  const details = clean(data.details);
  if (!Object.keys(details).length) throw new AttachmentError('That Mano file has no details in it.');
  return details;
}

/** Hand the visitor their file, through the browser's own download. */
export function saveDetails(details: Details) {
  const blob = new Blob([JSON.stringify({ mano: 1, details: clean(details) }, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = DETAILS_FILE;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

let listed: { endpoint: string; forms: Promise<ManoListedForm[]> } | null = null;

/** The site's forms, from the endpoint. Nothing about the visitor is sent. */
export function loadForms(endpoint: string): Promise<ManoListedForm[]> {
  if (listed?.endpoint === endpoint) return listed.forms;
  const forms = fetch(endpoint)
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      return ((await res.json()) as { forms: ManoListedForm[] }).forms;
    })
    .catch(() => {
      listed = null;
      throw new AttachmentError('The form could not be opened just now. Please try again.');
    });
  listed = { endpoint, forms };
  return forms;
}

export function sameSource(a: ManoSource | null | undefined, b: ManoSource | null | undefined): boolean {
  return Boolean(a && b) && a!.href === b!.href && a!.find?.id === b!.find?.id && a!.find?.heading === b!.find?.heading;
}

const shown = (label: string) => label.replace(/\s*\((required|optional)\)/i, '').replace(/[\s?:.*]+$/, '');

/**
 * Match saved details to a form. Fields in `current` already hold something
 * and are left alone, and each detail is used once, so a second "Email" on the
 * form is left for the visitor.
 */
export function fillFromDetails(
  form: ManoListedForm,
  details: Details,
  current: Record<string, string> = {},
): { answer: string; fill?: ManoFill } {
  const have: Details = { ...details };
  if (!have.name && have.first_name && have.last_name) have.name = `${have.first_name} ${have.last_name}`;
  const used = new Set<DetailKey>();
  const values: Record<string, string> = {};
  for (const field of form.fields) {
    const key = detailFor(field);
    if (!key || used.has(key)) continue;
    used.add(key);
    if (have[key] && !current[field.name]) values[field.name] = have[key]!;
  }
  const fill = checkFill(form, values) ?? undefined;
  const done = new Set([...Object.keys(current), ...(fill?.fields.map((f) => f.name) ?? [])]);
  const missing = form.fields.filter((f) => f.required && !done.has(f.name)).map((f) => shown(f.label));
  const first = fill ? 'I filled in what your Mano file has.' : 'Your Mano file has nothing new for this form.';
  return { answer: missing.length ? `${first} Still needed: ${missing.join(', ')}.` : `${first} Please check it before you send it.`, fill };
}

/** The reusable details in a filled-in form. */
export function detailsFrom(form: ManoListedForm, values: Record<string, string>): Details {
  const details: Details = {};
  for (const field of form.fields) {
    const key = detailFor(field);
    if (!key || details[key] || !values[field.name]) continue;
    const option = field.options?.find((o) => o.value === values[field.name]);
    details[key] = option?.label ?? values[field.name];
  }
  return clean(details);
}
