import type { Metadata } from 'next';
import { Section } from '@/components/Section';
import { FinalCTABand } from '@/components/FinalCTABand';
import { SplitWords } from '@/components/SplitWords';
import { BrandLogo } from '@/components/BrandLogo';
import { JsonLd, personLD } from '@/lib/jsonld';
import { CERTIFICATIONS as CREDENTIALS, PRINCIPLES, ABOUT_INTRO, ABOUT_FOUNDER } from '@/content/pages';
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
                {ABOUT_INTRO.map((p) => (
                  <p key={p}>{p}</p>
                ))}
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
            {ABOUT_FOUNDER.map((p) => (
                  <p key={p}>{p}</p>
                ))}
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
