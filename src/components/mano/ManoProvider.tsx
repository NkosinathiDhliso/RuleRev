'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type ManoContext = { on: boolean; setOn: (value: boolean) => void; toggle: () => void };

const Ctx = createContext<ManoContext>({ on: false, setOn: () => {}, toggle: () => {} });
const STORAGE_KEY = 'rulerev:mano';

export function useMano(): ManoContext {
  return useContext(Ctx);
}

/** Holds whether Mano mode is on. The choice lasts for the browser tab. */
export function ManoProvider({ children }: { children: React.ReactNode }) {
  const [on, setOnState] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === 'on') setOnState(true);
    } catch {}
  }, []);

  const setOn = useCallback((value: boolean) => {
    setOnState(value);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
    } catch {}
    if (!value) window.scrollTo(0, 0);
  }, []);

  const value = useMemo(() => ({ on, setOn, toggle: () => setOn(!on) }), [on, setOn]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/**
 * Wraps the pages and footer. In Mano mode they are hidden, not removed, so
 * the content stays in the HTML for search engines and comes back instantly.
 */
export function ManoSite({ children }: { children: React.ReactNode }) {
  const { on } = useMano();
  return (
    <div hidden={on} style={{ paddingBottom: on ? 0 : 96 }}>
      {children}
    </div>
  );
}
