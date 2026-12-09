import Link from 'next/link';
import { Linkedin } from 'lucide-react';
import { SITE } from '@/lib/site';
import { FOOTER_PAGES } from '@/lib/nav';
import { emailLink } from '@/lib/whatsapp';
import { CookiePrefsButton } from './CookiePrefsButton';
import { BrandLogo } from './BrandLogo';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container-page">
        <div className={styles.grid}>
          <div>
            <Link href="/" className={styles.brand}>
              <BrandLogo size={32} />
              <span>{SITE.name}</span>
            </Link>
            <p className={styles.tagline}>{SITE.positioning}</p>
            <div className={styles.social}>
              <a href={SITE.founder.linkedin} target="_blank" rel="noopener" aria-label="LinkedIn">
                <Linkedin size={16} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <p className={styles.col_title}>Pages</p>
            <ul className={styles.list}>
              {FOOTER_PAGES.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className={styles.link}>
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={styles.col_title}>Contact</p>
            <ul className={styles.list}>
              <li>
                <a href={emailLink()} className={styles.link}>
                  {SITE.founder.email}
                </a>
              </li>
              <li>
                <address className={styles.address}>{SITE.founder.location}</address>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.bottom}>
          <p>
            &copy; {new Date().getFullYear()} {SITE.legalName}. Reg. no. {SITE.legal.cipcReg}. Information Officer:{' '}
            {SITE.legal.informationOfficer}.
          </p>
          <div className={styles.bottom_links}>
            <Link href="/sitemap.xml" title="XML Sitemap for search engines">Sitemap</Link>
            <CookiePrefsButton />
          </div>
        </div>
      </div>
    </footer>
  );
}
