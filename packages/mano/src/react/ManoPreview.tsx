'use client';

import { useEffect, useRef, useState } from 'react';
import { applyFill, MAX_FORM_HEIGHT, MAX_HEIGHT, PREVIEW_FRAME, watchPreview } from '../preview';
import type { ManoFill, ManoSource } from '../types';
import styles from './Mano.module.css';

type Props = {
  source: ManoSource;
  /** Called when the visitor follows a link inside the previewed section. */
  onNavigate: (href: string) => void;
  /** Values to put into the form in this section. */
  fill?: ManoFill['fields'];
};

/** One section of the site, shown on its own. See ../preview.ts for how. */
export function ManoPreview({ source, onNavigate, fill }: Props) {
  const [ready, setReady] = useState<{ win: Window; unit: HTMLElement } | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const navigateRef = useRef(onNavigate);
  navigateRef.current = onNavigate;
  const [height, setHeight] = useState(0);
  const [failed, setFailed] = useState(false);
  const page = source.href.split('#')[0];
  const id = source.find?.id;
  const heading = source.find?.heading;

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    return watchPreview(
      frame,
      { id, heading },
      {
        onReady: (win, unit) => setReady({ win, unit }),
        onHeight: setHeight,
        onFail: () => setFailed(true),
        onNavigate: (href) => navigateRef.current(href),
      },
    );
  }, [page, id, heading]);

  useEffect(() => {
    if (ready && fill?.length) applyFill(ready.win, ready.unit, fill);
  }, [ready, fill]);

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
