'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/* The Web Speech recognition API is not in TypeScript's DOM types. */
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type ListenMode = 'dictate' | 'voice';

type ListenOptions = {
  /** Called as words arrive, with everything heard so far. */
  onText: (text: string) => void;
  /** Called once when listening stops, with the final transcript. */
  onDone: (text: string, mode: ListenMode) => void;
  onError: (message: string) => void;
};

/** Speech in (recognition) and speech out (read-aloud), using the browser's own engines. */
export function useSpeech({ onText, onDone, onError }: ListenOptions) {
  const [canListen, setCanListen] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState<ListenMode | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const handlers = useRef({ onText, onDone, onError });
  handlers.current = { onText, onDone, onError };

  useEffect(() => {
    setCanListen(recognitionCtor() !== null);
    setCanSpeak('speechSynthesis' in window);
    return () => {
      recognition.current?.abort();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-ZA';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopListening = useCallback(() => {
    recognition.current?.stop();
  }, []);

  const listen = useCallback(
    (mode: ListenMode) => {
      const Ctor = recognitionCtor();
      if (!Ctor) return;
      recognition.current?.abort();
      stopSpeaking();

      const rec = new Ctor();
      let heard = '';
      let failed = false;
      rec.lang = 'en-ZA';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (e) => {
        heard = Array.from(e.results)
          .map((r) => r[0].transcript)
          .join(' ')
          .trim();
        handlers.current.onText(heard);
      };
      rec.onerror = (e) => {
        if (e.error === 'aborted') return;
        failed = true;
        handlers.current.onError(
          e.error === 'not-allowed' || e.error === 'service-not-allowed'
            ? 'Microphone access is blocked. You can type your question instead.'
            : e.error === 'no-speech'
              ? 'I did not hear anything. Try again, or type your question.'
              : 'Voice input is not working right now. You can type your question instead.',
        );
      };
      rec.onend = () => {
        if (recognition.current === rec) recognition.current = null;
        setListening(null);
        if (!failed) handlers.current.onDone(heard, mode);
      };
      recognition.current = rec;
      setListening(mode);
      try {
        rec.start();
      } catch {
        recognition.current = null;
        setListening(null);
        handlers.current.onError('Voice input is not working right now. You can type your question instead.');
      }
    },
    [stopSpeaking],
  );

  return { canListen, canSpeak, listening, speaking, listen, stopListening, speak, stopSpeaking };
}
