/*
 * Speech in (recognition) and speech out (read-aloud), using the browser's
 * own engines. Framework-free: the React hook and the custom element both
 * use it.
 */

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

/** Speech follows the language the page declares, e.g. <html lang="en-ZA">. */
function pageLang(): string {
  return document.documentElement.lang || navigator.language || 'en';
}

export type ListenMode = 'dictate' | 'voice';

export type SpeechState = {
  canListen: boolean;
  canSpeak: boolean;
  listening: ListenMode | null;
  speaking: boolean;
};

export type SpeechHandlers = {
  /** Called as words arrive, with everything heard so far. */
  onText: (text: string) => void;
  /** Called once when listening stops, with the final transcript. */
  onDone: (text: string, mode: ListenMode) => void;
  onError: (message: string) => void;
  /** Called whenever the state changes. */
  onChange: (state: SpeechState) => void;
};

export type Speech = {
  state: () => SpeechState;
  listen: (mode: ListenMode) => void;
  stopListening: () => void;
  speak: (text: string) => void;
  stopSpeaking: () => void;
  /** Stop everything; call when the interface goes away. */
  destroy: () => void;
};

/** Must be called in the browser. */
export function createSpeech(handlers: SpeechHandlers): Speech {
  const canSpeak = 'speechSynthesis' in window;
  let state: SpeechState = { canListen: recognitionCtor() !== null, canSpeak, listening: null, speaking: false };
  let recognition: Recognition | null = null;

  const set = (patch: Partial<SpeechState>) => {
    state = { ...state, ...patch };
    handlers.onChange(state);
  };

  const stopSpeaking = () => {
    if (canSpeak) window.speechSynthesis.cancel();
    set({ speaking: false });
  };

  const speak = (text: string) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = pageLang();
    utterance.onend = () => set({ speaking: false });
    utterance.onerror = () => set({ speaking: false });
    set({ speaking: true });
    window.speechSynthesis.speak(utterance);
  };

  const listen = (mode: ListenMode) => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    recognition?.abort();
    stopSpeaking();

    const rec = new Ctor();
    let heard = '';
    let failed = false;
    rec.lang = pageLang();
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      heard = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();
      handlers.onText(heard);
    };
    rec.onerror = (e) => {
      if (e.error === 'aborted') return;
      failed = true;
      handlers.onError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'Microphone blocked.'
          : e.error === 'no-speech'
            ? 'Nothing heard.'
            : 'Voice unavailable.',
      );
    };
    rec.onend = () => {
      if (recognition === rec) recognition = null;
      set({ listening: null });
      if (!failed) handlers.onDone(heard, mode);
    };
    recognition = rec;
    set({ listening: mode });
    try {
      rec.start();
    } catch {
      recognition = null;
      set({ listening: null });
      handlers.onError('Voice unavailable.');
    }
  };

  return {
    state: () => state,
    listen,
    stopListening: () => recognition?.stop(),
    speak,
    stopSpeaking,
    destroy: () => {
      recognition?.abort();
      if (canSpeak) window.speechSynthesis.cancel();
    },
  };
}
