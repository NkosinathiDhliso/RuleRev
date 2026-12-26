'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createSpeech, type ListenMode, type Speech, type SpeechState } from '../speech';

export type { ListenMode } from '../speech';

type ListenOptions = {
  /** Called as words arrive, with everything heard so far. */
  onText: (text: string) => void;
  /** Called once when listening stops, with the final transcript. */
  onDone: (text: string, mode: ListenMode) => void;
  onError: (message: string) => void;
};

/** Speech in (recognition) and speech out (read-aloud), as React state. */
export function useSpeech({ onText, onDone, onError }: ListenOptions) {
  const [state, setState] = useState<SpeechState>({ canListen: false, canSpeak: false, listening: null, speaking: false });
  const speech = useRef<Speech | null>(null);
  const handlers = useRef({ onText, onDone, onError });
  handlers.current = { onText, onDone, onError };

  useEffect(() => {
    const created = createSpeech({
      onText: (text) => handlers.current.onText(text),
      onDone: (text, mode) => handlers.current.onDone(text, mode),
      onError: (message) => handlers.current.onError(message),
      onChange: setState,
    });
    speech.current = created;
    setState(created.state());
    return () => {
      created.destroy();
      speech.current = null;
    };
  }, []);

  const listen = useCallback((mode: ListenMode) => speech.current?.listen(mode), []);
  const stopListening = useCallback(() => speech.current?.stopListening(), []);
  const speak = useCallback((text: string) => speech.current?.speak(text), []);
  const stopSpeaking = useCallback(() => speech.current?.stopSpeaking(), []);

  return { ...state, listen, stopListening, speak, stopSpeaking };
}
