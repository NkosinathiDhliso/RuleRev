import type { Metadata } from 'next';
import { Section } from '@/components/Section';
import { Button } from '@/components/Button';
import { FinalCTABand } from '@/components/FinalCTABand';
import { SplitWords } from '@/components/SplitWords';
import { JsonLd, serviceLD } from '@/lib/jsonld';
import { SERVICES } from '@/content/services';
import { SITE, bookCallHref } from '@/lib/site';
import { AUDIT_CTA_LABEL } from '@/lib/nav';
import styles from './page.module.css';

const TITLE = 'Power Automate, SharePoint & POPIA Services | RuleRev';
const DESCRIPTION =
  'Compliance workflows, POPIA document management, SharePoint, Power Apps and Power Automate for South African organisations of 50 to 1,000 people.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/services' },
  openGraph: { title: TITLE, description: DESCRIPTION, images: ['/og'] },
};

export default function ServicesPage() {
  return (
    <>
      <section className={styles.intro}>
        <div className="container-page">
          <SplitWords as="h1" className={styles.intro_h1} text="Services" baseDelay={0} />
          <p className={styles.intro_lede} data-animate="fade-up-sm" style={{ ['--d' as string]: '650ms' }}>
            We help operations, finance and IT teams replace manual, paper-based and email-driven processes with
            workflows built on SharePoint and the Microsoft Power Platform. Every engagement starts with one process and a
            clear scope.
          </p>
        </div>
      </section>

      <JsonLd
        data={SERVICES.map((s) =>
          serviceLD({ name: s.name, url: `${SITE.url}/services#${s.slug}`, description: s.oneLine }),
        )}
      />

      {SERVICES.map((s) => (
        <section key={s.slug} id={s.slug} className={styles.offer} aria-labelledby={`${s.slug}-title`}>
          <div className="container-page">
            <div className={styles.offer_grid} data-animate="fade-up">
              <div className={styles.offer_left}>
                <h2 id={`${s.slug}-title`} className={styles.offer_title}>
                  {s.name}
                </h2>
              </div>
              <div>
                <p className={styles.offer_pitch}>{s.intro}</p>

                <span className={styles.included_title}>What we cover</span>
                <ul className={styles.included}>
                  {s.covered.map((item) => (
                    <li key={item.text}>
                      {item.label ? (
                        <>
                          <strong>{item.label}:</strong> {item.text}
                        </>
                      ) : (
                        item.text
                      )}
                    </li>
                  ))}
                </ul>

                <p className={styles.best_for}>
                  <strong>Suited to:</strong> {s.suitedTo}
                </p>

                <div className={styles.actions}>
                  <Button href={bookCallHref()} external variant="primary">
                    {AUDIT_CTA_LABEL}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}

      <Section>
        <FinalCTABand
          title="Not sure where to start?"
          lede="Start with the process that frustrates your team most. In a free 30-minute Workflow Leak Audit we map it with you and show where automation would help. If we are not the right fit, we will say so."
        />
      </Section>
    </>
  );
}
