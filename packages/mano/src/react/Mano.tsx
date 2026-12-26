'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { readValues } from '../preview';
import type { ManoAttachment, ManoFill, ManoListedForm, ManoReply } from '../types';
import { ClipIcon, MicIcon, SendIcon, WaveIcon } from './icons';
import { useMano } from './ManoProvider';
import { ManoPreview } from './ManoPreview';
import { useSpeech, type ListenMode } from './useSpeech';
import styles from './Mano.module.css';

// `filled` is everything put into the cited form so far, not only this turn's values.
type Turn = ManoReply & { id: number; question: string; attachment?: string; said?: string; filled?: ManoFill['fields']; choices?: ManoListedForm[] };

const MAX_QUESTION = 500;

/**
 * The question field. With Mano mode on it is the only thing on the page.
 * With Mano mode off it is not shown, unless `dock` asks for it to float at
 * the bottom of the site. `documents` adds a button to attach a PDF or photo
 * that forms are filled from; the endpoint must allow documents too.
 * `savedDetails` lets visitors keep their everyday details in a file and fill
 * forms from it on their own device.
 */
export function Mano({
  footnote,
  dock = false,
  documents = false,
  savedDetails = false,
}: {
  footnote?: string;
  dock?: boolean;
  documents?: boolean;
  savedDetails?: boolean;
}) {
  const { on, setOn, endpoint, assistant, navigate } = useMano();
  const fallbackError = `${assistant} could not answer just now. Please try again.`;
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attachment, setAttachment] = useState<ManoAttachment | null>(null);
  const [notice, setNotice] = useState(false);
  const [reading, setReading] = useState(false);
  const [info, setInfo] = useState('');
  const [section, setSection] = useState<HTMLElement | null>(null);
  const detailsRef = useRef<Details>({});
  const noticeRead = useRef(!documents);
  const fileRef = useRef<HTMLInputElement>(null);
  const turnsRef = useRef<Turn[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const speakRef = useRef<(text: string) => void>(() => {});
  turnsRef.current = turns;

  const ask = useCallback(
    async (raw: string, readAloud: boolean, doc: ManoAttachment | null = null) => {
      const question = raw.trim().slice(0, MAX_QUESTION);
      if (!question && !doc) return;
      setBusy(true);
      setError('');
      setInfo('');
      setInput('');
      setNotice(false);
      setReading(doc !== null);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: question || ATTACH_QUESTION,
            history: toHistory(turnsRef.current),
            ...(doc ? { document: { type: doc.type, data: doc.data } } : {}),
          }),
        });
        const data = (await res.json().catch(() => null)) as (Partial<ManoReply> & { message?: string }) | null;
        if (!res.ok || !data?.answer) {
          setError(data?.message ?? fallbackError);
          setInput(question);
          return;
        }
        const answer = data.answer;
        const source = data.source ?? null;
        // Used once, then forgotten. After an error it stays, ready to try again.
        if (doc) setAttachment(null);
        const fill = data.fill;
        setTurns((prev) => [
          ...prev,
          { id: Date.now(), question, attachment: doc?.name, answer, source, fill, filled: mergeFilled(prev, source, fill) },
        ]);
        if (readAloud) speakRef.current(answer);
      } catch {
        setError(fallbackError);
        setInput(question);
      } finally {
        setBusy(false);
      }
    },
    [endpoint, fallbackError],
  );

  const speech = useSpeech({
    onText: setInput,
    onDone: (text: string, mode: ListenMode) => {
      if (mode === 'voice' && text) void ask(text, true);
      else inputRef.current?.focus();
    },
    onError: setError,
  });
  speakRef.current = speech.speak;

  // Leaving Mano mode stops anything that is still talking or listening.
  const { stopSpeaking, stopListening } = speech;
  useEffect(() => {
    if (!on) {
      stopSpeaking();
      stopListening();
    }
  }, [on, stopSpeaking, stopListening]);

  const canSend = (input.trim().length > 0 || attachment !== null) && speech.listening !== 'voice';
  const last = turns[turns.length - 1];

  const startListening = (mode: ListenMode) => {
    setError('');
    if (speech.listening) {
      const same = speech.listening === mode;
      speech.stopListening();
      if (same) return;
    }
    speech.listen(mode);
  };

  const chooseFile = () => {
    noticeRead.current = true;
    setNotice(false);
    fileRef.current?.click();
  };

  const attach = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setInfo('');
    if (savedDetails && (isDetailsFile(file) || !documents)) return openDetails(file);
    try {
      setAttachment(await prepareAttachment(file));
      inputRef.current?.focus();
    } catch (e) {
      setAttachment(null);
      setError(e instanceof AttachmentError ? e.message : 'That file could not be read.');
    }
  };

  /** Fill a form from the visitor's own details. Nothing in them leaves the page. */
  const fillForm = (form: ManoListedForm, attachedName?: string) => {
    const open = sameSource(form.source, turnsRef.current[turnsRef.current.length - 1]?.source) ? section : null;
    const current = open ? readValues(open, form.fields.map((f) => f.name)) : {};
    const { answer, fill } = fillFromDetails(form, detailsRef.current, current);
    const { source } = form;
    setTurns((prev) => [
      ...prev,
      { id: Date.now(), question: '', said: DETAILS_QUESTION, attachment: attachedName, answer, source, fill, filled: mergeFilled(prev, source, fill) },
    ]);
  };

  const openDetails = async (file: File) => {
    setBusy(true);
    try {
      detailsRef.current = await readDetails(file);
      const forms = await loadForms(endpoint);
      if (!forms.length) throw new AttachmentError('There is no form on this site to fill in.');
      // The form on screen, or the only one there is; otherwise the visitor picks.
      const form = forms.find((f) => sameSource(f.source, last?.source)) ?? (forms.length === 1 ? forms[0] : null);
      if (form) fillForm(form, file.name);
      else {
        setTurns((prev) => [
          ...prev,
          { id: Date.now(), question: '', said: DETAILS_QUESTION, attachment: file.name, answer: 'Which form should I fill in?', source: null, choices: forms },
        ]);
      }
    } catch (e) {
      setError(e instanceof AttachmentError ? e.message : 'That file could not be read.');
    } finally {
      setBusy(false);
    }
  };

  const keepDetails = async () => {
    setError('');
    setInfo('');
    try {
      const form = (await loadForms(endpoint)).find((f) => sameSource(f.source, last?.source));
      const found = form && section ? detailsFrom(form, readValues(section, form.fields.map((f) => f.name))) : {};
      if (!Object.keys(found).length) throw new AttachmentError('There is nothing to save yet. Fill in your name or email first.');
      detailsRef.current = { ...detailsRef.current, ...found };
      saveDetails(detailsRef.current);
      setInfo(DETAILS_SAVED);
    } catch (e) {
      setError(e instanceof AttachmentError ? e.message : 'Your details could not be saved.');
    }
  };

  const goTo = (href: string) => {
    setOn(false);
    navigate(href);
  };

  const status = error
    ? error
    : speech.listening === 'dictate'
      ? 'Listening. Your words appear in the field.'
      : speech.listening === 'voice'
        ? `Listening. ${assistant} will answer out loud.`
        : busy
          ? reading
            ? `${assistant} is reading your document.`
            : `${assistant} is finding the answer.`
          : speech.speaking
            ? 'Reading the answer aloud.'
            : info;

  // Only the newest answer shows its section, so one page is loaded at a time.
  const renderTurn = (t: Turn) => (
    <div key={t.id} className={styles.turn}>
      <article className={styles.card}>
        <p className={styles.question}>{[t.question, t.attachment].filter(Boolean).join(' · ')}</p>
        <p className={styles.answer}>{t.answer}</p>
      {t.fill ? (
        <p className={styles.filled}>
          Filled in: {t.fill.fields.map((f) => f.label.replace(/\s*\(required\)/i, '')).join(', ')}. Nothing is sent until you send it.
        </p>
      ) : null}
        <div className={styles.card_actions}>
          {t === last
            ? t.choices?.map((form) => (
                <button key={form.source.href + form.source.label} type="button" className={styles.link} onClick={() => fillForm(form, t.attachment)}>
                  {form.source.label}
                </button>
              ))
            : null}
          {savedDetails && on && t === last && section?.querySelector('form') ? (
            <button type="button" className={styles.link} onClick={() => void keepDetails()}>
              Save my details for next time
            </button>
          ) : null}
          {t.source ? (
            <button type="button" className={styles.link} onClick={() => goTo(t.source!.href)}>
              Source: {t.source.label}
            </button>
          ) : null}
          {speech.canSpeak ? (
            <button type="button" className={styles.link} onClick={() => speech.speak(t.answer)}>
              Read it aloud
            </button>
          ) : null}
          {!on ? (
            <button type="button" className={styles.link} onClick={() => setOn(true)}>
              Hide the site and keep talking
            </button>
          ) : null}
        </div>
      </article>
    </div>
  );

  if (!on && !dock) return null;

  return (
    <section
      aria-label={`Ask ${assistant}`}
      className={`${on ? styles.root_on : styles.root_docked} ${on && turns.length ? styles.root_thread : ''}`}
    >
      <div className={styles.inner}>
        {!on && last ? renderTurn(last) : null}

        <form
          className={styles.field}
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void ask(input, false, attachment);
          }}
        >
          <input
            ref={inputRef}
            className={styles.input}
            type="text"
            aria-label={`Ask ${assistant}`}
            placeholder={speech.listening ? 'Listening...' : undefined}
            autoComplete="off"
            maxLength={MAX_QUESTION}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          {documents || savedDetails ? (
            <>
              <button
                type="button"
                className={styles.icon}
                aria-label={documents ? 'Attach a document to fill in a form' : 'Attach your Mano file'}
                aria-expanded={notice}
                disabled={busy}
                onClick={() => (noticeRead.current ? chooseFile() : setNotice(!notice))}
              >
                <ClipIcon />
              </button>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept={[documents && DOCUMENT_ACCEPT, savedDetails && DETAILS_ACCEPT].filter(Boolean).join(',')}
                onChange={(e) => {
                  void attach(e.target.files?.[0]);
                  // So the same file can be chosen again.
                  e.target.value = '';
                }}
              />
            </>
          ) : null}
          {speech.canListen ? (
            <button
              type="button"
              className={`${styles.icon} ${speech.listening === 'dictate' ? styles.icon_active : ''}`}
              aria-pressed={speech.listening === 'dictate'}
              aria-label={speech.listening === 'dictate' ? 'Stop dictating' : 'Dictate your question'}
              disabled={busy}
              onClick={() => startListening('dictate')}
            >
              <MicIcon />
            </button>
          ) : null}
          {canSend || !speech.canListen ? (
            <button type="submit" className={styles.icon} aria-label="Send" disabled={busy || !canSend}>
              <SendIcon />
            </button>
          ) : (
            <button
              type="button"
              className={`${styles.icon} ${speech.listening === 'voice' ? styles.icon_active : ''}`}
              aria-pressed={speech.listening === 'voice'}
              aria-label={speech.listening === 'voice' ? 'Stop voice conversation' : `Talk with ${assistant}`}
              disabled={busy}
              onClick={() => startListening('voice')}
            >
              <WaveIcon />
            </button>
          )}
        </form>

        {notice ? (
          <div className={styles.notice} role="group" aria-label="Before you attach a document">
            <p>
              {ATTACH_NOTICE}
              {savedDetails ? ` ${DETAILS_NOTICE}` : ''}
            </p>
            <div className={styles.card_actions}>
              <button type="button" className={styles.link} onClick={chooseFile}>
                Choose a file
              </button>
              <button type="button" className={styles.link} onClick={() => setNotice(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}
        {attachment ? (
          <div className={styles.attached}>
            <span className={styles.attached_name}>{attachment.name}</span>
            <button type="button" className={styles.link} disabled={busy} onClick={() => setAttachment(null)}>
              Remove
            </button>
          </div>
        ) : null}

        <div className={styles.below}>
          <p className={`${styles.status} ${error ? styles.status_error : ''}`} role="status">
            {status}
            {speech.speaking && !error ? (
              <button type="button" className={styles.link} onClick={speech.stopSpeaking}>
                Stop reading
              </button>
            ) : null}
          </p>
        </div>

        {on && turns.length ? (
          <div className={styles.thread} aria-live="polite">
            {renderTurn(last)}
            {last.source?.find ? (
              <ManoPreview
                key={`${last.source.href}|${last.source.find.id ?? ''}|${last.source.find.heading ?? ''}`}
                source={last.source}
                onNavigate={goTo}
                fill={last.filled}
                latest={last.fill?.fields}
                onSection={setSection}
              />
            ) : null}
            {[...turns].reverse().slice(1).map(renderTurn)}
          </div>
        ) : null}
      </div>
      {on ? <p className={styles.footnote}>{footnote ?? `${assistant} answers only from this site.`}</p> : null}
    </section>
  );
}
