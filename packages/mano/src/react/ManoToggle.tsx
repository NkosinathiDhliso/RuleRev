'use client';

import { useMano } from './ManoProvider';
import styles from './ManoToggle.module.css';

/**
 * The switch that turns Mano mode on and off. Its text takes the colour of
 * whatever it sits in, so it can live in any header.
 */
export function ManoToggle({ className, label }: { className?: string; label?: string }) {
  const { on, toggle, assistant } = useMano();
  const text = label ?? `${assistant} mode`;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={text}
      className={`${styles.toggle} ${className ?? ''}`}
      onClick={toggle}
    >
      {on ? null : <span className={styles.label}>{text}</span>}
      <span className={`${styles.track} ${on ? styles.track_on : ''}`} aria-hidden="true">
        <span className={styles.knob} />
      </span>
      {on ? null : <span className={styles.state}>Off</span>}
    </button>
  );
}
