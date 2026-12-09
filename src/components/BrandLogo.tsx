import Image from 'next/image';
import styles from './BrandLogo.module.css';

export const LOGO_SRC = '/brand/rulerev-logo.png';

/** The official RuleRev mark (transparent PNG). Decorative next to the wordmark, which carries the name. */
export function BrandLogo({ size = 24, priority = false }: { size?: number; priority?: boolean }) {
  return (
    <Image
      src={LOGO_SRC}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      priority={priority}
      className={styles.mark}
    />
  );
}
