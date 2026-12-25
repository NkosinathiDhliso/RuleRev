'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ManoProviderProps = {
  children: React.ReactNode;
  /** The URL of the endpoint made with createManoHandler. */
  endpoint?: string;
  /** The assistant's name, used in labels. */
  assistant?: string;
  /**
   * Called to open a page an answer cites. Pass your router's navigate
   * function for in-app navigation; the default is a normal page load.
   */
  navigate?: (href: string) => void;
  /** Where the on/off choice is remembered for the browser tab. */
  storageKey?: string;
};

/** The window name of the frame a section preview loads its page in. */
export const PREVIEW_FRAME = 'mano-preview';

type ManoContext = {
  on: boolean;
  setOn: (value: boolean) => void;
  toggle: () => void;
  endpoint: string;
  assistant: string;
  navigate: (href: string) => void;
};

const Ctx = createContext<ManoContext | null>(null);

export function useMano(): ManoContext {
  const value = useContext(Ctx);
  if (!value) throw new Error('Mano components must be rendered inside <ManoProvider>.');
  return value;
}

/** Holds whether Mano mode is on, and the settings the other components share. */
export function ManoProvider({
  children,
  endpoint = '/api/mano',
  assistant = 'Mano',
  navigate,
  storageKey = 'mano:mode',
}: ManoProviderProps) {
  const [on, setOnState] = useState(false);

  useEffect(() => {
    // A page loaded inside a section preview always shows its content.
    if (window.name === PREVIEW_FRAME) return;
    try {
      if (window.sessionStorage.getItem(storageKey) === 'on') setOnState(true);
    } catch {}
  }, [storageKey]);

  const setOn = useCallback(
    (value: boolean) => {
      setOnState(value);
      try {
        window.sessionStorage.setItem(storageKey, value ? 'on' : 'off');
      } catch {}
      if (!value) window.scrollTo(0, 0);
    },
    [storageKey],
  );

  const value = useMemo(
    () => ({
      on,
      setOn,
      toggle: () => setOn(!on),
      endpoint,
      assistant,
      navigate: navigate ?? ((href: string) => window.location.assign(href)),
    }),
    [on, setOn, endpoint, assistant, navigate],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/**
 * Wrap the site's own content in this. In Mano mode it is hidden, not
 * removed, so the content stays in the HTML for search engines and for the
 * indexer, and comes back instantly. `dockSpace` leaves room at the bottom
 * of the site for a docked field (`<Mano dock />`).
 */
export function ManoSite({ children, dockSpace = 0 }: { children: React.ReactNode; dockSpace?: number }) {
  const { on } = useMano();
  return (
    <div hidden={on} style={{ paddingBottom: on ? 0 : dockSpace }}>
      {children}
    </div>
  );
}
