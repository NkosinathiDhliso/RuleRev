'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from './Button';
import { BrandLogo } from './BrandLogo';
import { NAV_LINKS, AUDIT_CTA_LABEL } from '@/lib/nav';
import { SITE, bookCallHref } from '@/lib/site';
import { track } from '@/lib/analytics';
import { useMano } from './mano/ManoProvider';
import styles from './Header.module.css';

export function Header() {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const mano = useMano();
  const [hidden, setHidden] = useState(false);

  // Slide the bar away while scrolling down; bring it back on any scroll up.
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(window.scrollY, 0);
      const delta = y - lastY;
      if (y < 80) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      else return;
      lastY = y;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setHidden(false);
  }, [pathname, mano.on]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      <header
        className={`${styles.header} ${hidden && !mano.on ? styles.header_hidden : ''}`}
        onFocus={() => setHidden(false)}
      >
        <nav className={styles.bar} aria-label="Primary">
          <Link href="/" className={styles.brand} aria-label={`${SITE.name} home`}>
            <BrandLogo size={24} priority />
            <span>{SITE.name}</span>
          </Link>

          {mano.on ? null : (
          <div className={styles.nav_desktop}>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.nav_link} ${isActive(link.href) ? styles.nav_link_active : ''}`}
                aria-current={isActive(link.href) ? 'page' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </div>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={mano.on}
            aria-label="Mano mode"
            className={styles.mano}
            onClick={mano.toggle}
          >
            {mano.on ? null : <span className={styles.mano_label}>Mano mode</span>}
            <span className={`${styles.mano_track} ${mano.on ? styles.mano_track_on : ''}`} aria-hidden="true">
              <span className={styles.mano_knob} />
            </span>
            {mano.on ? null : <span className={styles.mano_state}>Off</span>}
          </button>

          {mano.on ? null : (
          <>
          <div className={styles.cta_desktop}>
            <a
              href={bookCallHref()}
              target="_blank"
              rel="noopener"
              className={styles.cta_btn}
              onClick={() => track('cta_click', { cta_type: 'book_call', page: pathname, location: 'header' })}
            >
              Book a free audit
            </a>
          </div>

          <button
            type="button"
            className={styles.menu_button}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          </>
          )}
        </nav>
      </header>

      {open ? (
        <div className={styles.overlay} role="dialog" aria-modal="true" id="mobile-menu" aria-label="Menu">
          <div className={styles.overlay_top}>
            <Link href="/" className={styles.overlay_brand}>
              <BrandLogo size={28} />
              <span>{SITE.name}</span>
            </Link>
            <button
              type="button"
              className={styles.overlay_close}
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <nav className={styles.overlay_links} aria-label="Mobile primary">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.overlay_link} ${isActive(link.href) ? styles.overlay_link_active : ''}`}
                aria-current={isActive(link.href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className={styles.overlay_cta}>
            <Button
              href={bookCallHref()}
              variant="accent"
              external
              full
              onClick={() => track('cta_click', { cta_type: 'book_call', page: pathname, location: 'header' })}
            >
              {AUDIT_CTA_LABEL}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
