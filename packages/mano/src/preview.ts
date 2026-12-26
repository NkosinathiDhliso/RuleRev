import { isSensitiveField, UNFILLABLE_TYPES } from './fields';
import type { ManoFill, ManoSource } from './types';

/*
 * Shows one section of the site on its own: the real component, with the
 * site's own styles and behaviour, not a copy. The page is loaded in a
 * same-origin frame and everything except the section is hidden, so this
 * needs nothing from the site beyond being allowed to frame itself.
 * Framework-free: the React component and the custom element both use it.
 */

/** The window name of the frame a section preview loads its page in. */
export const PREVIEW_FRAME = 'mano-preview';

export const MAX_HEIGHT = 640;
// A form is shown whole, so its send button is not hidden below a scroll.
export const MAX_FORM_HEIGHT = 1400;

const FRAME_CSS = `
html, body { min-height: 0 !important; height: auto !important; background: transparent !important; }
[data-mano-hidden] { display: none !important; }
[data-mano-path] { margin-top: 0 !important; margin-bottom: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; min-height: 0 !important; }
[data-mano-unit] { margin-top: 0 !important; margin-bottom: 0 !important; }
[data-mano-filled] { background-color: #e9eef5 !important; }
`;

type Find = NonNullable<ManoSource['find']>;

function norm(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** The element to show: the cited section, or the block around the cited heading. */
function findUnit(doc: Document, find: Find): HTMLElement | null {
  let el: HTMLElement | null = find.id ? doc.getElementById(find.id) : null;
  if (!el && find.heading) {
    const wanted = norm(find.heading);
    el = Array.from(doc.querySelectorAll<HTMLElement>('h1, h2, h3')).find((h) => norm(h.textContent) === wanted) ?? null;
  }
  // Streamed pages hold content in a hidden block before moving it into place.
  if (!el || el.closest('[hidden]')) return null;
  if (/^H[1-6]$/.test(el.tagName)) {
    el = el.closest<HTMLElement>('section, article, li, [data-mano-section]') ?? el.parentElement;
  }
  return el && el !== doc.body ? el : null;
}

function isolate(doc: Document, unit: HTMLElement) {
  // Safe to run again on the same document.
  for (const attr of ['data-mano-unit', 'data-mano-path', 'data-mano-hidden']) {
    doc.querySelectorAll(`[${attr}]`).forEach((el) => el.removeAttribute(attr));
  }
  if (!doc.getElementById('mano-preview-style')) {
    const style = doc.createElement('style');
    style.id = 'mano-preview-style';
    style.textContent = FRAME_CSS;
    doc.head.appendChild(style);
  }
  unit.setAttribute('data-mano-unit', '');
  for (let el: HTMLElement = unit; el !== doc.body && el.parentElement; el = el.parentElement) {
    if (el !== unit) el.setAttribute('data-mano-path', '');
    for (const sibling of Array.from(el.parentElement.children)) {
      if (sibling !== el && !/^(SCRIPT|STYLE|LINK)$/.test(sibling.tagName)) sibling.setAttribute('data-mano-hidden', '');
    }
  }
}

/** Set a control's value the way typing would, so the site's own code notices. */
function setValue(win: Window, el: HTMLElement, value: string) {
  const w = win as Window & typeof globalThis;
  const proto =
    el.tagName === 'SELECT'
      ? w.HTMLSelectElement.prototype
      : el.tagName === 'TEXTAREA'
        ? w.HTMLTextAreaElement.prototype
        : w.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value);
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
}

/**
 * Write values into the form inside the previewed section. It only fills:
 * it never submits, and it skips anything that looks like a password, a card
 * or bank number or an identity number, whatever it was asked to do.
 */
export function applyFill(win: Window, unit: HTMLElement, fields: ManoFill['fields']) {
  for (const { name, value } of fields) {
    const controls = Array.from(unit.querySelectorAll<HTMLInputElement>('input, select, textarea')).filter(
      (el) => (el.getAttribute('name') ?? el.id) === name,
    );
    for (const el of controls) {
      const type = el.tagName === 'INPUT' ? (el.getAttribute('type') ?? 'text').toLowerCase() : el.tagName.toLowerCase();
      if (UNFILLABLE_TYPES.has(type) || el.disabled || el.readOnly || el.tabIndex === -1) continue;
      if (isSensitiveField({ name, type, autocomplete: el.getAttribute('autocomplete') })) continue;
      if (type === 'radio') {
        if (el.value !== value) continue;
        if (!el.checked) el.click();
      } else if (type === 'checkbox') {
        if (el.checked !== (value === 'true')) el.click();
      } else {
        setValue(win, el, value);
      }
      el.setAttribute('data-mano-filled', '');
      break;
    }
  }
}

/** What the named controls hold now, including anything typed by hand. */
export function readValues(unit: HTMLElement, names: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const el of Array.from(unit.querySelectorAll<HTMLInputElement>('input, select, textarea'))) {
    const name = el.getAttribute('name') ?? el.id;
    if (!names.includes(name) || name in values || el.type === 'radio' || el.type === 'checkbox') continue;
    if (el.value.trim()) values[name] = el.value.trim();
  }
  return values;
}

export type PreviewHandlers = {
  /** The section was found and everything around it is hidden. */
  onReady: (win: Window, unit: HTMLElement) => void;
  /** The height the frame needs to show the section, whenever it changes. */
  onHeight: (height: number) => void;
  /** The section is not on the page. */
  onFail: () => void;
  /** The visitor followed a same-site link inside the section. */
  onNavigate: (href: string) => void;
};

/**
 * Wait for the frame's page, cut it down to the cited section and keep the
 * handlers informed. Returns a function that stops watching.
 */
export function watchPreview(frame: HTMLIFrameElement, find: Find, handlers: PreviewHandlers): () => void {
  let observer: ResizeObserver | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let tries = 0;
  let done = false;

  const prepare = () => {
    if (done) return;
    let doc: Document | null = null;
    try {
      doc = frame.contentDocument;
    } catch {}
    const win = frame.contentWindow;
    if (!doc?.body || !win || doc.location.href === 'about:blank' || doc.readyState !== 'complete') return;
    const unit = findUnit(doc, find);
    if (!unit) {
      // Content that arrives after the first paint gets a few more chances.
      if (++tries < 10) timer = setTimeout(prepare, 300);
      else handlers.onFail();
      return;
    }
    done = true;
    isolate(doc, unit);
    const measure = () => handlers.onHeight(Math.ceil(unit.getBoundingClientRect().bottom + win.scrollY));
    observer = new ResizeObserver(measure);
    observer.observe(unit);
    measure();
    handlers.onReady(win, unit);
    // Links inside the section open in the main window, not inside the frame.
    const marked = win as Window & { __manoPreviewLinks?: boolean };
    if (marked.__manoPreviewLinks) return;
    marked.__manoPreviewLinks = true;
    const base = doc.baseURI;
    win.addEventListener(
      'click',
      (event) => {
        const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
        if (!link) return;
        event.preventDefault();
        event.stopPropagation();
        const url = new URL(link.href, base);
        if (url.origin === window.location.origin) handlers.onNavigate(url.pathname + url.search + url.hash);
        else window.open(url.href, '_blank', 'noopener');
      },
      true,
    );
  };

  frame.addEventListener('load', prepare);
  prepare();
  return () => {
    frame.removeEventListener('load', prepare);
    clearTimeout(timer);
    observer?.disconnect();
  };
}
