import type { Metadata } from 'next';
import Link from 'next/link';
import { Section, SectionHeading } from '@/components/Section';
import { Button } from '@/components/Button';
import { ServiceCardGrid } from '@/components/Cards';
import { FinalCTABand } from '@/components/FinalCTABand';
import { SERVICES } from '@/content/services';
import { SITE, HOME_TITLE, HOME_DESCRIPTION, bookCallHref } from '@/lib/site';
import { AUDIT_CTA_LABEL } from '@/lib/nav';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
};

const VALUES = [
  {
    title: 'Less time lost to handovers.',
    body: 'Forms, approvals and registers move through one tracked workflow instead of inboxes and printouts.',
  },
  {
    title: 'Compliance recorded as the work happens.',
    body: 'Employment equity data, POPIA records and audit trails are captured in the process, not rebuilt before an audit.',
  },
  {
    title: 'AI where it is ready to help.',
    body: 'Copilot and AI agents are added once the underlying process is clean and well governed, not before.',
  },
];

const STEPS = [
  {
    title: 'Workflow Leak Audit',
    body: 'A free 30-minute session. We map one process that is costing time or creating compliance risk, and show where automation would help.',
  },
  {
    title: 'Written scope',
    body: 'What we will build, how long it will take and what it will cost in rand. You decide with the detail in front of you.',
  },
  {
    title: 'Build and hand over',
    body: 'We build in your Microsoft 365 environment, test with the people who will use it, and hand over documentation so your team can run it.',
  },
];

const CERTIFICATIONS = [
  'Microsoft Certified: Azure Solutions Architect Expert (AZ-305)',
  'Microsoft Certified: DevOps Engineer Expert (AZ-400)',
  'Microsoft Certified: Azure Fundamentals (AZ-900)',
  'Google Project Management certificate',
];

const STANDING = [SITE.legalName, 'Registered Information Officer under POPIA'];

export default function HomePage() {
  return (
    <>
      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className="container-page">
          <div className={styles.hero_inner}>
            <h1 className={styles.h1}>
              Workflow automation for South African organisations that have outgrown paper, email and spreadsheets.
            </h1>
            <p className={styles.subhead}>
              We design and build SharePoint and Power Platform solutions for organisations of 50 to 1,000 people, so
              approvals, records and compliance reporting run on systems your staff already use.
            </p>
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
