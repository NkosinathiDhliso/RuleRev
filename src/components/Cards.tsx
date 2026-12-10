import Link from 'next/link';
import type { Service } from '@/content/services';
import styles from './Cards.module.css';

export function ServiceCardGrid({ items }: { items: Service[] }) {
  return (
    <div className={styles.service_grid}>
      {items.map((s, i) => (
        <article key={s.slug} className={styles.service_card} data-animate="fade-up" data-glow="" style={{ '--i': i } as React.CSSProperties}>
          <h3 className={styles.service_card_title}>{s.name}</h3>
          <p className={styles.service_card_outcome}>{s.oneLine}</p>
          <Link href={`/services#${s.slug}`} className={styles.service_card_link}>
            What we cover →
          </Link>
        </article>
      ))}
    </div>
  );
}
