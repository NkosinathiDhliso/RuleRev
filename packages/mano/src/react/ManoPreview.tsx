'use client';

import { useEffect, useRef, useState } from 'react';
import { applyFill, MAX_FORM_HEIGHT, MAX_HEIGHT, PREVIEW_FRAME, watchPreview } from '../preview';
import type { ManoFill, ManoSource } from '../types';
import styles from './Mano.module.css';

type Props = {
  source: ManoSource;
  /** Called when the visitor follows a link inside the previewed section. */
  onNavigate: (href: string) => void;
  /** Everything put into the form in this section so far. */
  fill?: ManoFill['fields'];
  /** Only what the newest answer adds. */
  latest?: ManoFill['fields'];
  /** Called with the section once it is showing, and with null when it goes away. */
  onSection?: (section: HTMLElement | null) => void;
};

/** One section of the site, shown on its own. See ../preview.ts for how. */
export function ManoPreview({ source, onNavigate, fill, latest, onSection }: Props) {
  const [ready, setReady] = useState<{ win: Window; unit: HTMLElement } | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const navigateRef = useRef(onNavigate);
  navigateRef.current = onNavigate;
  const sectionRef = useRef(onSection);
  sectionRef.current = onSection;
  const filledIn = useRef<HTMLElement | null>(null);
  const [height, setHeight] = useState(0);
  const [failed, setFailed] = useState(false);
  const page = source.href.split('#')[0];
  const id = source.find?.id;
  const heading = source.find?.heading;

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const stop = watchPreview(
      frame,
      { id, heading },
      {
        onReady: (win, unit) => {
          setReady({ win, unit });
          sectionRef.current?.(unit);
        },
        onHeight: setHeight,
        onFail: () => setFailed(true),
        onNavigate: (href) => navigateRef.current(href),
      },
    );
    return () => {
      stop();
      sectionRef.current?.(null);
    };
  }, [page, id, heading]);

  useEffect(() => {
    if (!ready) return;
    // A form just loaded gets everything. After that only new values go in, so
    // anything the visitor has corrected by hand stays corrected.
    const values = filledIn.current === ready.unit ? latest : fill;
    filledIn.current = ready.unit;
    if (values?.length) applyFill(ready.win, ready.unit, values);
  }, [ready, fill, latest]);

  if (failed) return null;
  return (
    // Not hidden while loading: a frame with no layout cannot measure its content.
    <div className={styles.preview} aria-busy={height === 0}>
      <iframe
        ref={frameRef}
        className={styles.preview_frame}
        name={PREVIEW_FRAME}
        src={page}
        title={source.label}
        style={{ height: Math.min(height, fill?.length ? MAX_FORM_HEIGHT : MAX_HEIGHT) }}
      />
    </div>
  );
}
