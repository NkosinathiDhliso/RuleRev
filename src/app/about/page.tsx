import type { Metadata } from 'next';
import { Section } from '@/components/Section';
import { FinalCTABand } from '@/components/FinalCTABand';
import { SplitWords } from '@/components/SplitWords';
import { BrandLogo } from '@/components/BrandLogo';
import { JsonLd, personLD } from '@/lib/jsonld';
import styles from './page.module.css';

const TITLE = 'About RuleRev | SharePoint & Power Platform, South Africa';
const DESCRIPTION =
  'RULEREV (Pty) Ltd designs SharePoint and Power Platform workflows for South African organisations. Founded by Nkosinathi Dhliso, Microsoft-certified architect.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/about' },
  openGraph: { title: TITLE, description: DESCRIPTION, images: ['/og'] },
};

const CREDENTIALS = [
  'Microsoft Certified: Azure Solutions Architect Expert (AZ-305)',
  'Microsoft Certified: DevOps Engineer Expert (AZ-400)',
  'Microsoft Certified: Azure Fundamentals (AZ-900)',
  'Google Project Management certificate',
];

const PRINCIPLES = [
  'We start with one process and agree what success looks like before we build.',
  'We build in your own Microsoft 365 environment, so you own what we deliver.',
  'We involve the people who will use the workflow, not only the people who sign off.',
  'We document everything we hand over.',
  'The person you meet is the person doing the work.',
];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={personLD()} />

      <section>
        <div className="container-page">
          <div className={styles.hero}>
            <div className={styles.hero_monogram} data-animate="fade-up-sm" style={{ ['--d' as string]: '0ms' }}>
              <BrandLogo size={160} priority />
            </div>
            <div>
              <SplitWords as="h1" className={styles.h1} text="About RuleRev" baseDelay={2} />
              <div className={styles.bio} data-animate="fade-up-sm" style={{ ['--d' as string]: '650ms' }}>
                <p>
                  RULEREV (Pty) Ltd designs and builds SharePoint, Power Platform and AI workflow automation for South
                  African organisations of 50 to 1,000 people. We work with COOs, operations heads, finance managers and
                  IT managers whose teams lose time to manual, paper-based or email-driven processes.
                </p>
                <p>
                  Our focus is practical: take one process, make it reliable and traceable, then move to the next.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container-page">
          <h2 className={styles.h2} data-animate="fade-up">
            Founder
          </h2>
          <div className={styles.bio} data-animate="fade-up">
            <p>RuleRev was founded by Nkosinathi Dhliso, who works directly on every engagement.</p>
            <p>
              Before RuleRev, Nkosinathi spent 9 years at a large retail group, including managing a $2M+ infrastructure
              programme across 96 sites in South Africa, Botswana and Namibia, with 98% on-time delivery and zero trading
              interruptions.
            </p>
            <p>
              That work shaped how we deliver today: plan carefully, change systems without disrupting the people who
              depend on them, and leave clear records behind.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container-page">
          <h2 className={styles.h2} data-animate="fade-up">
            Credentials
          </h2>
          <div className={styles.creds}>
            {CREDENTIALS.map((c, i) => (
              <div key={c} className={styles.cred} data-animate="fade-up" style={{ '--i': i } as React.CSSProperties}>
                <div className={styles.cred_title}>{c}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container-page">
          <h2 className={styles.h2} data-animate="fade-up">
            How we work with you
          </h2>
          <ul className={styles.no_list}>
            {PRINCIPLES.map((item, i) => (
              <li key={item} data-animate="fade-up" style={{ '--i': i } as React.CSSProperties}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section>
        <div data-animate="fade-up">
          <FinalCTABand
            title="Start with one process"
            lede="Book a free 30-minute Workflow Leak Audit and we will map a process that is costing your team time or creating compliance risk."
          />
        </div>
      </Section>
    </>
  );
}
