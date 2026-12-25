import type { Metadata } from 'next';
import Link from 'next/link';
import { Section, SectionHeading } from '@/components/Section';
import { Button } from '@/components/Button';
import { ServiceCardGrid } from '@/components/Cards';
import { FinalCTABand } from '@/components/FinalCTABand';
import { SERVICES } from '@/content/services';
import { SITE, HOME_TITLE, HOME_DESCRIPTION, bookCallHref } from '@/lib/site';
import { AUDIT_CTA_LABEL } from '@/lib/nav';
import { HOME_HERO, VALUES, STEPS, CERTIFICATIONS } from '@/content/pages';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
};

const STANDING = [SITE.legalName, 'Registered Information Officer under POPIA'];

export default function HomePage() {
  return (
    <>
      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className="container-page">
          <div className={styles.hero_inner}>
            <h1 className={styles.h1}>{HOME_HERO.title}</h1>
            <p className={styles.subhead}>{HOME_HERO.subhead}</p>
            <div className={styles.hero_actions}>
              <Button href={bookCallHref()} variant="primary" size="lg" external>
                {AUDIT_CTA_LABEL}
              </Button>
              <Button href="/services" variant="secondary" size="lg">
                See our services
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Value statement ──────────────────────────────────────────── */}
      <Section tight>
        <ul className={styles.values} data-animate="fade-up">
          {VALUES.map((v) => (
            <li key={v.title} className={styles.value}>
              <span className={styles.value_title}>{v.title}</span>
              <span className={styles.value_text}>{v.body}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* ─── Services ─────────────────────────────────────────────────── */}
      <Section>
        <div data-animate="fade-up">
          <SectionHeading
            title="What we do"
            lede="Five services, all built on Microsoft 365 tools you already license."
          />
        </div>
        <div>
          <ServiceCardGrid items={SERVICES} />
        </div>
        <p style={{ marginTop: 24 }}>
          <Link href="/services" className={styles.standing_link}>
            See all services &rarr;
          </Link>
        </p>
      </Section>

      {/* ─── How we work ──────────────────────────────────────────────── */}
      <Section>
        <div data-animate="fade-up">
          <SectionHeading title="How we work" />
        </div>
        <ol className={styles.steplist}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={styles.step_row}>
              <span className={`${styles.step_num} tnum`}>{i + 1}.</span>
              <span className={styles.step_body}>
                <span className={styles.step_title}>{s.title}</span>
                <span className={styles.step_text}>{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>

      {/* ─── Certified and accountable ────────────────────────────────── */}
      <Section surface tight>
        <h2 className={styles.standing_title}>Certified and accountable</h2>
        <div className={styles.standing2}>
          <div className={styles.standing_col}>
            <h3 className={styles.standing_h}>Certifications</h3>
            <ul className={styles.credlist}>
              {CERTIFICATIONS.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <div className={styles.standing_col}>
            <h3 className={styles.standing_h}>Company</h3>
            <ul className={styles.credlist}>
              {STANDING.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* "Recent work" and a client testimonial are approved as placeholders
          and stay hidden until verified, client-approved content exists. */}

      {/* ─── Final CTA ────────────────────────────────────────────────── */}
      <Section>
        <div data-animate="fade-up">
          <FinalCTABand />
        </div>
      </Section>
    </>
  );
}
