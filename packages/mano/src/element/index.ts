/*
 * Mano for sites that do not use React: two custom elements.
 *
 *   <mano-toggle></mano-toggle>   the switch; put it in the header
 *   <mano-mode></mano-mode>       the question field; put it where the
 *                                 site's content starts
 *
 * Built into one file (dist/mano.js) that a page loads with a script tag.
 * The styles are the React components' own stylesheets, placed inside each
 * element's shadow root so the site's CSS and Mano's cannot affect each other.
 * The --mano-* theme variables still reach in.
 */

import { applyFill, MAX_FORM_HEIGHT, MAX_HEIGHT, PREVIEW_FRAME, readValues, watchPreview } from '../preview';
import { ATTACH_NOTICE, ATTACH_QUESTION, AttachmentError, DOCUMENT_ACCEPT, prepareAttachment, toHistory } from '../attachment';
import {
  detailsFrom,
  DETAILS_ACCEPT,
  DETAILS_NOTICE,
  DETAILS_QUESTION,
  DETAILS_SAVED,
  fillFromDetails,
  isDetailsFile,
  loadForms,
  readDetails,
  sameSource,
  saveDetails,
  type Details,
} from '../details';
import { mergeFilled } from '../fill';
import { createSpeech, type ListenMode, type Speech } from '../speech';
import type { ManoAttachment, ManoFill, ManoListedForm, ManoReply, ManoSource } from '../types';
// The build loads these two files as text, not as class-name maps.
import manoStyles from '../react/Mano.module.css';
import toggleStyles from '../react/ManoToggle.module.css';

const MANO_CSS = manoStyles as unknown as string;
const TOGGLE_CSS = toggleStyles as unknown as string;
const HOST_CSS = ':host { display: block; } :host([hidden]), [hidden] { display: none !important; }';

const MAX_QUESTION = 500;
const DEFAULT_HIDE = 'main, footer';
const HIDDEN_ATTR = 'data-mano-off';

// `filled` is everything put into the cited form so far, not only this turn's values.
type Turn = ManoReply & { id: number; question: string; attachment?: string; said?: string; filled?: ManoFill['fields']; choices?: ManoListedForm[] };

/* ---- Shared on/off state: one per page, whatever number of elements. ---- */

const listeners = new Set<() => void>();
let on = false;
let storageKey = 'mano:mode';
let restored = false;

// A page loaded inside a section preview always shows its content.
const inPreview = () => window.name === PREVIEW_FRAME;

function setOn(value: boolean) {
  if (inPreview() || value === on) return;
  on = value;
  try {
    window.sessionStorage.setItem(storageKey, value ? 'on' : 'off');
  } catch {}
  if (!value) window.scrollTo(0, 0);
  listeners.forEach((fn) => fn());
}

function restore(key: string) {
  storageKey = key;
  if (restored || inPreview()) return;
  restored = true;
  try {
    if (window.sessionStorage.getItem(key) === 'on') {
      on = true;
      listeners.forEach((fn) => fn());
    }
  } catch {}
}

/* ---- Small DOM helpers. Answers are always set as text, never as HTML. ---- */

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

const svg = (paths: string) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const MIC = svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/>');
const WAVE = svg('<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>');
const CLIP = svg('<path d="M21 11.5l-8.8 8.8a5.5 5.5 0 0 1-7.8-7.8l8.8-8.8a3.7 3.7 0 0 1 5.2 5.2l-8.8 8.8a1.8 1.8 0 0 1-2.6-2.6l8.1-8.1"/>');
const SEND = svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>');

function iconButton(type: 'button' | 'submit', icon: string): HTMLButtonElement {
  const button = el('button', { type, class: 'icon' });
  button.innerHTML = icon;
  return button;
}

/* ---- <mano-toggle> ---- */

class ManoToggle extends HTMLElement {
  private button: HTMLButtonElement | null = null;
  private sync = () => this.render();

  connectedCallback() {
    if (!this.button) {
      const root = this.attachShadow({ mode: 'open' });
      this.button = el('button', { type: 'button', role: 'switch', class: 'toggle' });
      this.button.addEventListener('click', () => setOn(!on));
      root.append(el('style', {}, `:host { display: inline-flex; } ${TOGGLE_CSS}`), this.button);
    }
    listeners.add(this.sync);
    this.render();
  }

  disconnectedCallback() {
    listeners.delete(this.sync);
  }

  private render() {
    if (!this.button) return;
    const assistant = document.querySelector('mano-mode')?.getAttribute('assistant') || 'Mano';
    const text = this.getAttribute('label') || `${assistant} mode`;
    this.button.setAttribute('aria-checked', String(on));
    this.button.setAttribute('aria-label', text);
    const track = el('span', { class: on ? 'track track_on' : 'track', 'aria-hidden': 'true' }, el('span', { class: 'knob' }));
    if (on) this.button.replaceChildren(track);
    else this.button.replaceChildren(el('span', { class: 'label' }, text), track, el('span', { class: 'state' }, 'Off'));
  }
}

/* ---- <mano-mode> ---- */

class ManoMode extends HTMLElement {
  private turns: Turn[] = [];
  private busy = false;
  private error = '';
  private attachment: ManoAttachment | null = null;
  private reading = false;
  private noticeRead = false;
  private info = '';
  private details: Details = {};
  private keep: HTMLButtonElement | null = null;
  private speech: Speech | null = null;
  private preview: { key: string; stop: () => void; fill: () => void; section: () => HTMLElement | null } | null = null;
  private sync = () => this.modeChanged();

  // Built once, on first connection.
  private section!: HTMLElement;
  private input!: HTMLInputElement;
  private clip!: HTMLButtonElement;
  private file!: HTMLInputElement;
  private notice!: HTMLDivElement;
  private attached!: HTMLDivElement;
  private mic!: HTMLButtonElement;
  private send!: HTMLButtonElement;
  private voice!: HTMLButtonElement;
  private status!: HTMLParagraphElement;
  private thread!: HTMLDivElement;
  private newest!: HTMLDivElement;
  private previewSlot!: HTMLDivElement;
  private older!: HTMLDivElement;
  private footnote!: HTMLParagraphElement;

  private get endpoint() {
    return this.getAttribute('endpoint') || '/api/mano';
  }
  private get assistant() {
    return this.getAttribute('assistant') || 'Mano';
  }

  connectedCallback() {
    if (!this.shadowRoot) this.build();
    this.speech = createSpeech({
      onText: (text) => {
        this.input.value = text;
        this.update();
      },
      onDone: (text, mode) => {
        if (mode === 'voice' && text) void this.ask(text, true);
        else this.input.focus();
      },
      onError: (message) => {
        this.error = message;
        this.update();
      },
      onChange: () => this.update(),
    });
    listeners.add(this.sync);
    restore(this.getAttribute('storage-key') || 'mano:mode');
    this.modeChanged();
  }

  disconnectedCallback() {
    listeners.delete(this.sync);
    this.speech?.destroy();
    this.speech = null;
  }

  private build() {
    const root = this.attachShadow({ mode: 'open' });
    const label = `Ask ${this.assistant}`;

    this.input = el('input', {
      class: 'input',
      type: 'text',
      'aria-label': label,
      autocomplete: 'off',
      maxlength: String(MAX_QUESTION),
    });
    this.input.addEventListener('input', () => this.update());
    this.clip = iconButton('button', CLIP);
    const documents = this.hasAttribute('documents');
    const savedDetails = this.hasAttribute('saved-details');
    this.noticeRead = !documents;
    this.clip.setAttribute('aria-label', documents ? 'Attach a document to fill in a form' : 'Attach your Mano file');
    this.clip.addEventListener('click', () => {
      if (this.noticeRead) this.chooseFile();
      else this.showNotice(this.notice.hidden);
    });
    this.file = el('input', { type: 'file', hidden: '', accept: [documents && DOCUMENT_ACCEPT, savedDetails && DETAILS_ACCEPT].filter(Boolean).join(',') });
    this.file.addEventListener('change', () => {
      void this.attach(this.file.files?.[0]);
      // So the same file can be chosen again.
      this.file.value = '';
    });
    this.notice = el(
      'div',
      { class: 'notice', role: 'group', 'aria-label': 'Before you attach a document', hidden: '' },
      el('p', {}, savedDetails ? `${ATTACH_NOTICE} ${DETAILS_NOTICE}` : ATTACH_NOTICE),
      el(
        'div',
        { class: 'card_actions' },
        this.linkButton('Choose a file', () => this.chooseFile()),
        this.linkButton('Cancel', () => this.showNotice(false)),
      ),
    );
    this.attached = el('div', { class: 'attached', hidden: '' });
    this.mic = iconButton('button', MIC);
    this.mic.addEventListener('click', () => this.startListening('dictate'));
    this.send = iconButton('submit', SEND);
    this.send.setAttribute('aria-label', 'Send');
    this.voice = iconButton('button', WAVE);
    this.voice.addEventListener('click', () => this.startListening('voice'));

    const form = el('form', { class: 'field' }, this.input, this.clip, this.file, this.mic, this.send, this.voice);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!this.busy) void this.ask(this.input.value, false, this.attachment);
    });

    this.status = el('p', { class: 'status', role: 'status' });
    // The three parts are laid out as direct children of the thread.
    this.newest = el('div', { style: 'display: contents' });
    this.previewSlot = el('div', { style: 'display: contents' });
    this.older = el('div', { style: 'display: contents' });
    this.thread = el('div', { class: 'thread', 'aria-live': 'polite', hidden: '' }, this.newest, this.previewSlot, this.older);
    this.footnote = el('p', { class: 'footnote' });

    this.section = el(
      'section',
      { 'aria-label': label, class: 'root_on' },
      el('div', { class: 'inner' }, form, this.notice, this.attached, el('div', { class: 'below' }, this.status), this.thread),
      this.footnote,
    );
    root.append(el('style', {}, `${HOST_CSS} ${MANO_CSS}`), this.section);
  }

  /** Mano mode was switched: show or hide this element and the site's content. */
  private modeChanged() {
    this.hidden = !on;
    const selector = `${this.getAttribute('hide') || DEFAULT_HIDE}, [data-mano-site]`;
    if (on) {
      if (!document.getElementById('mano-site-style')) {
        document.head.append(el('style', { id: 'mano-site-style' }, `[${HIDDEN_ATTR}] { display: none !important; }`));
      }
      // The content is hidden, not removed, so it comes back instantly.
      document.querySelectorAll(selector).forEach((node) => {
        if (!node.querySelector('mano-mode, mano-toggle') && !node.closest('mano-mode')) node.setAttribute(HIDDEN_ATTR, '');
      });
    } else {
      document.querySelectorAll(`[${HIDDEN_ATTR}]`).forEach((node) => node.removeAttribute(HIDDEN_ATTR));
      // Leaving Mano mode stops anything that is still talking or listening.
      this.speech?.stopSpeaking();
      this.speech?.stopListening();
    }
    this.update();
    this.dispatchEvent(new CustomEvent('mano-change', { detail: { on }, bubbles: true }));
  }

  private showNotice(show: boolean) {
    this.notice.hidden = !show;
    this.clip.setAttribute('aria-expanded', String(show));
  }

  private chooseFile() {
    this.noticeRead = true;
    this.showNotice(false);
    this.file.click();
  }

  private async attach(file: File | undefined) {
    if (!file) return;
    this.error = '';
    this.info = '';
    if (this.hasAttribute('saved-details') && (isDetailsFile(file) || !this.hasAttribute('documents'))) return this.openDetails(file);
    try {
      this.setAttachment(await prepareAttachment(file));
      this.input.focus();
    } catch (e) {
      this.setAttachment(null);
      this.error = e instanceof AttachmentError ? e.message : 'That file could not be read.';
    }
    this.update();
  }

  private get last(): Turn | undefined {
    return this.turns[this.turns.length - 1];
  }

  /** Fill a form from the visitor's own details. Nothing in them leaves the page. */
  private fillForm(form: ManoListedForm, attachment?: string) {
    const open = sameSource(form.source, this.last?.source) ? this.preview?.section() : null;
    const current = open ? readValues(open, form.fields.map((f) => f.name)) : {};
    const { answer, fill } = fillFromDetails(form, this.details, current);
    const { source } = form;
    const filled = mergeFilled(this.turns, source, fill);
    this.turns.push({ id: Date.now(), question: '', said: DETAILS_QUESTION, attachment, answer, source, fill, filled });
    this.renderThread();
    this.update();
  }

  private async openDetails(file: File) {
    this.busy = true;
    this.reading = false;
    this.update();
    try {
      this.details = await readDetails(file);
      const forms = await loadForms(this.endpoint);
      if (!forms.length) throw new AttachmentError('There is no form on this site to fill in.');
      // The form on screen, or the only one there is; otherwise the visitor picks.
      const form = forms.find((f) => sameSource(f.source, this.last?.source)) ?? (forms.length === 1 ? forms[0] : null);
      if (form) this.fillForm(form, file.name);
      else {
        const answer = 'Which form should I fill in?';
        this.turns.push({ id: Date.now(), question: '', said: DETAILS_QUESTION, attachment: file.name, answer, source: null, choices: forms });
        this.renderThread();
      }
    } catch (e) {
      this.error = e instanceof AttachmentError ? e.message : 'That file could not be read.';
    } finally {
      this.busy = false;
      this.update();
    }
  }

  private async keepDetails() {
    this.error = '';
    this.info = '';
    try {
      const form = (await loadForms(this.endpoint)).find((f) => sameSource(f.source, this.last?.source));
      const section = this.preview?.section();
      const found = form && section ? detailsFrom(form, readValues(section, form.fields.map((f) => f.name))) : {};
      if (!Object.keys(found).length) throw new AttachmentError('There is nothing to save yet. Fill in your name or email first.');
      this.details = { ...this.details, ...found };
      saveDetails(this.details);
      this.info = DETAILS_SAVED;
    } catch (e) {
      this.error = e instanceof AttachmentError ? e.message : 'Your details could not be saved.';
    }
    this.update();
  }

  private setAttachment(attachment: ManoAttachment | null) {
    this.attachment = attachment;
    this.attached.hidden = !attachment;
    this.attached.replaceChildren();
    if (!attachment) return;
    const remove = this.linkButton('Remove', () => {
      if (this.busy) return;
      this.setAttachment(null);
      this.update();
    });
    this.attached.append(el('span', { class: 'attached_name' }, attachment.name), remove);
  }

  private startListening(mode: ListenMode) {
    const speech = this.speech;
    if (!speech) return;
    this.error = '';
    const current = speech.state().listening;
    if (current) {
      speech.stopListening();
      if (current === mode) return;
    }
    speech.listen(mode);
  }

  /**
   * Leave Mano mode and open a page of the site. A site with its own router
   * can listen for `mano-navigate` and call preventDefault() to handle it.
   */
  private goTo(href: string) {
    setOn(false);
    const event = new CustomEvent('mano-navigate', { detail: { href }, bubbles: true, cancelable: true });
    if (this.dispatchEvent(event)) window.location.assign(href);
  }

  private async ask(raw: string, readAloud: boolean, doc: ManoAttachment | null = null) {
    const question = raw.trim().slice(0, MAX_QUESTION);
    if (!question && !doc) return;
    const fallback = `${this.assistant} could not answer just now. Please try again.`;
    this.busy = true;
    this.reading = doc !== null;
    this.showNotice(false);
    this.error = '';
    this.info = '';
    this.input.value = '';
    this.update();
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question || ATTACH_QUESTION,
          history: toHistory(this.turns),
          ...(doc ? { document: { type: doc.type, data: doc.data } } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as (Partial<ManoReply> & { message?: string }) | null;
      if (!res.ok || !data?.answer) {
        this.error = data?.message ?? fallback;
        this.input.value = question;
        return;
      }
      const source = data.source ?? null;
      // Used once, then forgotten. After an error it stays, ready to try again.
      if (doc) this.setAttachment(null);
      const filled = mergeFilled(this.turns, source, data.fill);
      this.turns.push({ id: Date.now(), question, attachment: doc?.name, answer: data.answer, source, fill: data.fill, filled });
      this.renderThread();
      if (readAloud) this.speech?.speak(data.answer);
    } catch {
      this.error = fallback;
      this.input.value = question;
    } finally {
      this.busy = false;
      this.update();
    }
  }

  /** Bring the field, its buttons and the status line in step with the state. */
  private update() {
    if (!this.shadowRoot) return;
    const speech = this.speech?.state() ?? { canListen: false, canSpeak: false, listening: null, speaking: false };
    const { assistant } = this;
    const canSend = (this.input.value.trim().length > 0 || this.attachment !== null) && speech.listening !== 'voice';
    const showSend = canSend || !speech.canListen;

    this.section.className = this.turns.length ? 'root_on root_thread' : 'root_on';
    if (speech.listening) this.input.setAttribute('placeholder', 'Listening...');
    else this.input.removeAttribute('placeholder');

    const press = (button: HTMLButtonElement, active: boolean, label: string) => {
      button.className = active ? 'icon icon_active' : 'icon';
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', label);
      button.disabled = this.busy;
    };
    const dictating = speech.listening === 'dictate';
    const talking = speech.listening === 'voice';
    press(this.mic, dictating, dictating ? 'Stop dictating' : 'Dictate your question');
    press(this.voice, talking, talking ? 'Stop voice conversation' : `Talk with ${assistant}`);
    this.mic.hidden = !speech.canListen;
    this.voice.hidden = showSend;
    this.send.hidden = !showSend;
    this.send.disabled = this.busy || !canSend;
    this.clip.hidden = !this.hasAttribute('documents') && !this.hasAttribute('saved-details');
    this.clip.disabled = this.busy;

    const text = this.error
      ? this.error
      : dictating
        ? 'Listening. Your words appear in the field.'
        : talking
          ? `Listening. ${assistant} will answer out loud.`
          : this.busy
            ? this.reading
              ? `${assistant} is reading your document.`
              : `${assistant} is finding the answer.`
            : speech.speaking
              ? 'Reading the answer aloud.'
              : this.info;
    this.status.className = this.error ? 'status status_error' : 'status';
    // Left with no children when there is nothing to say, so it takes no space.
    this.status.replaceChildren(...(text ? [text] : []));
    if (speech.speaking && !this.error) {
      this.status.append(this.linkButton('Stop reading', () => this.speech?.stopSpeaking()));
    }

    this.footnote.textContent = this.getAttribute('footnote') || `${assistant} answers only from this site.`;
  }

  private linkButton(text: string, onClick: () => void): HTMLButtonElement {
    const button = el('button', { type: 'button', class: 'link' }, text);
    button.addEventListener('click', onClick);
    return button;
  }

  private card(turn: Turn): HTMLElement {
    const article = el(
      'article',
      { class: 'card' },
      el('p', { class: 'question' }, [turn.question, turn.attachment].filter(Boolean).join(' · ')),
      el('p', { class: 'answer' }, turn.answer),
    );
    if (turn.fill) {
      const labels = turn.fill.fields.map((f) => f.label.replace(/\s*\(required\)/i, '')).join(', ');
      article.append(el('p', { class: 'filled' }, `Filled in: ${labels}. Nothing is sent until you send it.`));
    }
    const actions = el('div', { class: 'card_actions' });
    const source = turn.source;
    if (turn === this.last) {
      for (const form of turn.choices ?? []) actions.append(this.linkButton(form.source.label, () => this.fillForm(form, turn.attachment)));
      // Shown once the section is on screen and turns out to hold a form.
      this.keep = this.linkButton('Save my details for next time', () => void this.keepDetails());
      this.keep.hidden = true;
      actions.append(this.keep);
    }
    if (source) actions.append(this.linkButton(`Source: ${source.label}`, () => this.goTo(source.href)));
    if (this.speech?.state().canSpeak) actions.append(this.linkButton('Read it aloud', () => this.speech?.speak(turn.answer)));
    article.append(actions);
    return el('div', { class: 'turn' }, article);
  }

  private renderThread() {
    const last = this.turns[this.turns.length - 1];
    this.thread.hidden = !last;
    if (!last) return;
    this.newest.replaceChildren(this.card(last));
    this.older.replaceChildren(...[...this.turns].reverse().slice(1).map((t) => this.card(t)));
    this.showPreview(last);
  }

  /**
   * Only the newest answer shows its section, so one page is loaded at a
   * time. The frame is kept while the section stays the same, so a form
   * keeps what has been put into it.
   */
  private showPreview(turn: Turn) {
    const source: ManoSource | null = turn.source;
    const find = source?.find;
    const key = source && find ? `${source.href}|${find.id ?? ''}|${find.heading ?? ''}` : '';
    if (this.preview?.key !== key) {
      this.preview?.stop();
      this.preview = null;
      this.previewSlot.replaceChildren();
      if (source && find) this.preview = this.mountPreview(key, source, find);
    }
    this.preview?.fill();
    this.showKeep();
  }

  private showKeep() {
    if (this.keep) this.keep.hidden = !this.hasAttribute('saved-details') || !this.preview?.section()?.querySelector('form');
  }

  private mountPreview(key: string, source: ManoSource, find: NonNullable<ManoSource['find']>) {
    const frame = el('iframe', { class: 'preview_frame', name: PREVIEW_FRAME, title: source.label, style: 'height: 0' });
    const wrap = el('div', { class: 'preview', 'aria-busy': 'true' }, frame);
    let height = 0;
    let ready: { win: Window; unit: HTMLElement } | null = null;

    let filledIn = false;
    const newestFill = () => this.last?.filled;
    const resize = () => {
      frame.style.height = `${Math.min(height, newestFill()?.length ? MAX_FORM_HEIGHT : MAX_HEIGHT)}px`;
    };
    const fill = () => {
      if (ready) {
        // A form just loaded gets everything. After that only new values go in,
        // so anything the visitor has corrected by hand stays corrected.
        const fields = filledIn ? this.last?.fill?.fields : newestFill();
        filledIn = true;
        if (fields?.length) applyFill(ready.win, ready.unit, fields);
      }
      resize();
    };

    // In the page before it loads: a frame with no layout cannot measure its content.
    this.previewSlot.append(wrap);
    const stop = watchPreview(frame, find, {
      onReady: (win, unit) => {
        ready = { win, unit };
        fill();
        this.showKeep();
      },
      onHeight: (value) => {
        height = value;
        wrap.setAttribute('aria-busy', String(value === 0));
        resize();
      },
      onFail: () => wrap.remove(),
      onNavigate: (href) => this.goTo(href),
    });
    frame.src = source.href.split('#')[0];
    return { key, stop, fill, section: () => ready?.unit ?? null };
  }
}

if (!customElements.get('mano-toggle')) customElements.define('mano-toggle', ManoToggle);
if (!customElements.get('mano-mode')) customElements.define('mano-mode', ManoMode);
