'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Calendar } from 'lucide-react';
import { Button } from './Button';
import { bookCallHref } from '@/lib/site';
import { AUDIT_CTA_LABEL } from '@/lib/nav';
import { track } from '@/lib/analytics';
import type { CTALocation } from '@/lib/analytics';
import type { WhatsAppContext } from '@/lib/whatsapp';
import styles from './FinalCTABand.module.css';

type Props = {
  title?: string;
  lede?: string;
  /** Retained for call-site compatibility; WhatsApp is no longer offered. */
  whatsappContext?: WhatsAppContext;
  location?: CTALocation;
};

export function FinalCTABand({
  title = 'Find out where your processes leak time',
  lede = 'In 30 minutes we map one process that is costing your team time or creating compliance risk, and show you where automation would help. There is no charge and no obligation.',
  location = 'final_band',
}: Props) {
  const pathname = usePathname() ?? '/';
  return (
    <div className={styles.band}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.lede}>{lede}</p>
      <div className={styles.actions}>
        <Button
          href={bookCallHref()}
          variant="accent"
          external
          onClick={() => track('cta_click', { cta_type: 'book_call', page: pathname, location })}
        >
          <Calendar size={16} aria-hidden="true" />
          {AUDIT_CTA_LABEL}
        </Button>
        <Link
          href="/contact#message"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(255,255,255,0.32)',
            color: '#fff',
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          Or send us a message &rarr;
        </Link>
      </div>
    </div>
  );
}
