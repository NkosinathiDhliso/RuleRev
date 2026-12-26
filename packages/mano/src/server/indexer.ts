import { parse, type HTMLElement, type Node } from 'node-html-parser';
import { isSensitiveField, UNFILLABLE_TYPES } from '../fields';
import type { ManoField, ManoForm, ManoPage, ManoSection } from '../types';

/*
 * The indexer reads a site's finished HTML, not its source, so it works the
 * same whatever the site was built with. It fetches the pages listed in the
 * sitemap (or given explicitly) and splits each into sections by heading.
 */

export type IndexOptions = {
  /** The site to read, e.g. "https://example.com". */
  origin: string;
  /** Paths to read. When omitted, the sitemap decides. */
  paths?: string[];
  /** Sitemap location, relative to the origin. */
  sitemap?: string;
  /** Upper bound on pages read. */
  maxPages?: number;
  /** Upper bound on characters kept across all pages. */
  maxChars?: number;
  /** CSS selector for the part of each page that holds its content. */
  contentSelector?: string;
};

const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'nav', 'footer', 'iframe', 'button', 'select']);
const BLOCK = new Set([
  'p', 'div', 'section', 'article', 'li', 'ul', 'ol', 'br', 'tr', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'address', 'blockquote', 'dd', 'dt', 'dl', 'figure', 'figcaption', 'header', 'main', 'form', 'label',
]);
const HEADING = new Set(['h1', 'h2', 'h3']);

function tag(node: Node): string {
  return ((node as HTMLElement).rawTagName ?? '').toLowerCase();
}

function clean(text: string): string {
  return text
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/** The id that addresses this heading: its own, or that of the nearest enclosing section. */
function anchorFor(heading: HTMLElement): string | null {
  for (let el: HTMLElement | null = heading; el; el = el.parentNode as HTMLElement | null) {
    const id = el.getAttribute?.('id');
    // Ids like "S:1" belong to the streaming machinery, not to the page.
    if (id && id !== 'main' && !/^[A-Z]:/.test(id)) return id;
    if (tag(el) === 'main' || tag(el) === 'body') break;
  }
  return null;
}

const CONTROLS = new Set(['input', 'select', 'textarea', 'button', 'option']);

/** An element's text without the text of any form controls inside it. */
function ownText(el: HTMLElement): string {
  let text = '';
  for (const child of el.childNodes) {
    if (child.nodeType === 3) text += child.rawText;
    else if (child.nodeType === 1 && !CONTROLS.has(tag(child))) text += ` ${ownText(child as HTMLElement)} `;
  }
  return text;
}

function concealedWithin(el: HTMLElement, stop: HTMLElement): boolean {
  for (let node: HTMLElement | null = el; node && node !== stop; node = node.parentNode as HTMLElement | null) {
    if (node.getAttribute?.('hidden') !== undefined || node.getAttribute?.('aria-hidden') === 'true') return true;
  }
  return false;
}

/** The fields of a form a visitor could be helped to fill. Sensitive and hidden ones are left out. */
export function extractForm(form: HTMLElement): ManoForm | null {
  const fields: ManoField[] = [];
  const byName = new Map<string, ManoField>();
  for (const el of form.querySelectorAll('input, select, textarea')) {
    const kind = tag(el);
    const type = kind === 'input' ? (el.getAttribute('type') ?? 'text').toLowerCase() : kind;
    const name = el.getAttribute('name') ?? el.getAttribute('id');
    if (!name || UNFILLABLE_TYPES.has(type)) continue;
    // Off-screen and unfocusable inputs are spam traps, not questions.
    if (el.getAttribute('tabindex') === '-1' || concealedWithin(el, form)) continue;
    if (el.getAttribute('disabled') !== undefined || el.getAttribute('readonly') !== undefined) continue;

    const id = el.getAttribute('id');
    const labelEl = (id ? form.querySelector(`label[for="${id}"]`) : null) ?? el.closest('label');
    const label =
      clean(labelEl ? ownText(labelEl as HTMLElement) : '') ||
      el.getAttribute('aria-label') ||
      el.getAttribute('placeholder') ||
      name;
    if (isSensitiveField({ name, type, autocomplete: el.getAttribute('autocomplete'), label })) continue;
    const required = el.getAttribute('required') !== undefined || el.getAttribute('aria-required') === 'true';

    if (type === 'radio') {
      // A radio group is one question with several answers.
      const value = el.getAttribute('value') ?? 'on';
      const group = byName.get(name);
      if (group) {
        group.options!.push({ value, label });
        group.required ||= required;
        continue;
      }
      const legend = el.closest('fieldset')?.querySelector('legend');
      const field: ManoField = { name, label: clean(legend?.text ?? '') || name, type, required, options: [{ value, label }] };
      byName.set(name, field);
      fields.push(field);
      continue;
    }
    if (byName.has(name)) continue;
    const field: ManoField = { name, label, type, required };
    const autocomplete = el.getAttribute('autocomplete');
    if (autocomplete && !/^(on|off)$/i.test(autocomplete)) field.autocomplete = autocomplete.toLowerCase();
    if (type === 'select') {
      field.options = el
        .querySelectorAll('option')
        .filter((o) => o.getAttribute('disabled') === undefined)
        .map((o) => ({ value: o.getAttribute('value') ?? clean(o.text), label: clean(o.text) }))
        .filter((o) => o.value);
    }
    byName.set(name, field);
    fields.push(field);
  }
  if (fields.length === 0) return null;
  const submit = form.querySelector('button[type="submit"], button:not([type]), input[type="submit"]');
  const button = clean(submit?.text ?? '') || submit?.getAttribute('value') || undefined;
  return { fields, button };
}

export function extractSections(roots: HTMLElement | HTMLElement[]): ManoSection[] {
  const rootList = Array.isArray(roots) ? roots : [roots];
  const sections: ManoSection[] = [];
  let current: ManoSection = { id: null, heading: '', text: '' };
  const flush = () => {
    current.text = clean(current.text);
    if (current.heading || current.text || current.forms) sections.push(current);
  };
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      current.text += node.rawText;
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as HTMLElement;
    const name = tag(el);
    const concealed = el.getAttribute('hidden') !== undefined || el.getAttribute('aria-hidden') === 'true';
    if (SKIP.has(name) || (concealed && !rootList.includes(el))) return;
    if (HEADING.has(name)) {
      flush();
      current = { id: anchorFor(el), heading: clean(el.text), text: '' };
      return;
    }
    if (name === 'form') {
      const form = extractForm(el);
      if (form) (current.forms ??= []).push(form);
    }
    // Elements that sit side by side on screen often have no whitespace
    // between them in the markup, so separate every element's text.
    const gap = BLOCK.has(name) ? '\n' : ' ';
    current.text += gap;
    for (const child of el.childNodes) walk(child);
    current.text += gap;
  };
  for (const root of rootList) walk(root);
  flush();
  return sections;
}

export function extractPage(html: string, path: string, contentSelector = 'main'): ManoPage {
  const doc = parse(html, { blockTextElements: { script: false, style: false, noscript: false } });
  const root = doc.querySelector(contentSelector) ?? doc.querySelector('body') ?? doc;
  // Frameworks that stream HTML (React, Next.js) can send a placeholder first
  // and the real content afterwards in hidden <div id="S:0"> blocks that a
  // script swaps in. Read those too, or a streamed page looks empty.
  const streamed = doc.querySelectorAll('div[hidden]').filter((el) => /^S:/.test(el.getAttribute('id') ?? ''));
  const title = clean(doc.querySelector('title')?.text ?? '') || path;
  return { path, title, sections: extractSections([root, ...streamed]) };
}

async function getText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'mano-indexer' }, redirect: 'follow' });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

async function sitemapPaths(origin: string, sitemap: string): Promise<string[]> {
  const xml = await getText(new URL(sitemap, origin).href);
  if (!xml) return [];
  const paths = new Set<string>();
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    try {
      // The sitemap may name the production host while we are running
      // somewhere else (a preview, localhost): keep the path, drop the host.
      paths.add(new URL(m[1]).pathname || '/');
    } catch {}
  }
  return [...paths];
}

export async function indexSite(options: IndexOptions): Promise<ManoPage[]> {
  const { origin, sitemap = '/sitemap.xml', maxPages = 40, maxChars = 120_000, contentSelector } = options;
  let paths = options.paths ?? (await sitemapPaths(origin, sitemap));
  if (paths.length === 0) paths = ['/'];
  paths = paths.slice(0, maxPages);

  const fetched = await Promise.all(
    paths.map(async (path) => {
      const html = await getText(new URL(path, origin).href);
      return html ? extractPage(html, path, contentSelector) : null;
    }),
  );

  const pages: ManoPage[] = [];
  let budget = maxChars;
  for (const page of fetched) {
    if (!page || budget <= 0) continue;
    const sections: ManoSection[] = [];
    for (const s of page.sections) {
      if (budget <= 0) break;
      const text = s.text.slice(0, budget);
      budget -= text.length + s.heading.length;
      sections.push({ ...s, text });
    }
    if (sections.length) pages.push({ ...page, sections });
  }
  return pages;
}
