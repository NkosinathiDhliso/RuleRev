import type { Metadata } from 'next';
import { Calendar } from 'lucide-react';
import { SplitWords } from '@/components/SplitWords';
import { ContactForm } from '@/components/ContactForm';
import { SITE, bookCallHref } from '@/lib/site';
import { AUDIT_CTA_LABEL } from '@/lib/nav';
import styles from './page.module.css';

const TITLE = 'Book a Free Workflow Leak Audit | RuleRev South Africa';
const DESCRIPTION =
  'Book a free 30-minute Workflow Leak Audit with RuleRev, or send us a message about SharePoint, Power Automate or POPIA document management.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/contact' },
  openGraph: { title: TITLE, description: DESCRIPTION, images: ['/og'] },
};

export default function ContactPage() {
  return (
    <section>
      <div className="container-page">
        <div className={styles.hero}>
          <SplitWords as="h1" className={styles.h1} text="Contact us" baseDelay={0} />
          <p className={styles.lede} data-animate="fade-up-sm" style={{ ['--d' as string]: '650ms' }}>
            The quickest way to start is a free Workflow Leak Audit. If you would rather write to us first, use the form
            below and we will reply within one business day.
          </p>
        </div>

        <div className={styles.audit} data-animate="fade-up-sm" style={{ ['--d' as string]: '800ms' }}>
          <a href={bookCallHref()} target="_blank" rel="noopener" className={styles.cta_card}>
            <span className={styles.cta_icon}>
              <Calendar size={18} aria-hidden="true" />
            </span>
            <span className={styles.cta_title}>{AUDIT_CTA_LABEL}</span>
            <span className={styles.cta_meta}>
              In a 30-minute online session we map one process that is costing time or creating compliance risk, and
              show where automation would help. Choose a time that suits you.
            </span>
          </a>
        </div>

        <div id="message" className={styles.form_block}>
          <h2 className={styles.h2}>Send us a message</h2>
          <ContactForm />
        </div>

        <div className={styles.meta_block} data-animate="fade-up">
          <div>
            <p className={styles.meta_h3}>Email</p>
            <p className={styles.meta_body}>
              <a href={`mailto:${SITE.founder.email}`}>{SITE.founder.email}</a>
            </p>
          </div>
          <div>
            <p className={styles.meta_h3}>Based in</p>
            <p className={styles.meta_body}>Midrand, Gauteng. We work with organisations across South Africa.</p>
          </div>
          <div>
            <p className={styles.meta_h3}>Hours</p>
            <p className={styles.meta_body}>Monday to Friday, 09:00&ndash;17:00 SAST</p>
          </div>
        </div>

        <p className={styles.compliance} data-animate="fade">
          {SITE.legalName} &middot; Reg. no. {SITE.legal.cipcReg} &middot; Information Officer:{' '}
          {SITE.legal.informationOfficer}
        </p>
      </div>
    </section>
  );
}
