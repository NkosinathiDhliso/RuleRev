'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ManoFill, ManoReply } from '../types';
import { MicIcon, SendIcon, WaveIcon } from './icons';
import { useMano } from './ManoProvider';
import { ManoPreview } from './ManoPreview';
import { useSpeech, type ListenMode } from './useSpeech';
import styles from './Mano.module.css';

// `filled` is everything put into the cited form so far, not only this turn's values.
type Turn = ManoReply & { id: number; question: string; filled?: ManoFill['fields'] };

const MAX_QUESTION = 500;

/**
 * The question field. With Mano mode on it is the only thing on the page.
 * With Mano mode off it is not shown, unless `dock` asks for it to float at
 * the bottom of the site.
 */
export function Mano({ footnote, dock = false }: { footnote?: string; dock?: boolean }) {
  const { on, setOn, endpoint, assistant, navigate } = useMano();
  const fallbackError = `${assistant} could not answer just now. Please try again.`;
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const turnsRef = useRef<Turn[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const speakRef = useRef<(text: string) => void>(() => {});
  turnsRef.current = turns;

  const ask = useCallback(
    async (raw: string, readAloud: boolean) => {
      const question = raw.trim().slice(0, MAX_QUESTION);
      if (!question) return;
      setBusy(true);
      setError('');
      setInput('');
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question,
            history: turnsRef.current.slice(-4).map((t) => ({ q: t.question, a: t.answer })),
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
      setTurns((prev) => {
        let filled: ManoFill['fields'] | undefined;
        if (source && data.fill?.fields?.length) {
          const earlier = [...prev].reverse().find((t) => t.filled && t.source?.href === source.href)?.filled ?? [];
          const names = new Set(data.fill.fields.map((f) => f.name));
          filled = [...earlier.filter((f) => !names.has(f.name)), ...data.fill.fields];
        }
        return [...prev, { id: Date.now(), question, answer, source, fill: data.fill, filled }];
      });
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

  const hasText = input.trim().length > 0 && speech.listening !== 'voice';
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
          ? `${assistant} is finding the answer.`
          : speech.speaking
            ? 'Reading the answer aloud.'
            : '';

  // Only the newest answer shows its section, so one page is loaded at a time.
  const renderTurn = (t: Turn) => (
    <div key={t.id} className={styles.turn}>
      <article className={styles.card}>
        <p className={styles.question}>{t.question}</p>
        <p className={styles.answer}>{t.answer}</p>
      {t.fill ? (
        <p className={styles.filled}>
          Filled in: {t.fill.fields.map((f) => f.label.replace(/\s*\(required\)/i, '')).join(', ')}. Nothing is sent until you send it.
        </p>
      ) : null}
        <div className={styles.card_actions}>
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
            if (!busy) void ask(input, false);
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
          {hasText || !speech.canListen ? (
            <button type="submit" className={styles.icon} aria-label="Send" disabled={busy || !hasText}>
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
