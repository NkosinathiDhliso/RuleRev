'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CalendarCheck,
  ClipboardCheck,
  FolderOpen,
  LayoutGrid,
  Mail,
  Menu,
  ShieldCheck,
  Users,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button } from './Button';
import { BrandLogo } from './BrandLogo';
import { NAV_LINKS, AUDIT_CTA_LABEL } from '@/lib/nav';
import { SITE, bookCallHref } from '@/lib/site';
import { SERVICES } from '@/content/services';
import { track } from '@/lib/analytics';
import { ManoToggle, useMano } from '@rulerev/mano/react';
import styles from './Header.module.css';

const SERVICE_ICONS: Record<string, LucideIcon> = {
  'compliance-workflow-automation': ShieldCheck,
  'sharepoint-document-management': FolderOpen,
  'power-platform-apps-and-flows': Workflow,
  'process-digitisation': ClipboardCheck,
  'ai-workflow-pilots': Bot,
};

const PAGE_ICONS: Record<string, LucideIcon> = {
  '/about': Users,
  '/contact': Mail,
};

/** What the site offers, as icons: each service first, then the other pages. */
const RAIL_ITEMS = [
  ...SERVICES.map((s) => ({
    href: `/services#${s.slug}`,
    label: s.name,
    Icon: SERVICE_ICONS[s.slug] ?? LayoutGrid,
    group: 'service' as const,
  })),
  ...NAV_LINKS.filter((l) => l.href !== '/services').map((l) => ({
    href: l.href,
    label: l.label,
    Icon: PAGE_ICONS[l.href] ?? LayoutGrid,
    group: 'page' as const,
  })),
];

export function Header() {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const mano = useMano();
  const [docked, setDocked] = useState(false);
  // Opened from the docked pill, the menu is a small pill of links under it.
  const [mini, setMini] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // Once the page is scrolled, the bar docks as a small pill in the top-right
  // corner and stays there until the page is back at the top.
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y > 80) setDocked(true);
      else if (y < 40) setDocked(false);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    setMini(false);
  }, [pathname]);

  // The small menu only exists while docked.
  useEffect(() => {
    if (!docked) setMini(false);
  }, [docked]);

  useEffect(() => {
    if (!mini) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMini(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMini(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [mini]);

  const showMini = mini && docked && !mano.on;

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      <header ref={headerRef} className={`${styles.header} ${docked && !mano.on ? styles.header_docked : ''}`}>
        <nav className={styles.bar} aria-label="Primary">
          <Link href="/" className={styles.brand} aria-label={`${SITE.name} home`}>
            <BrandLogo size={24} priority />
            <span className={styles.brand_text}>{SITE.name}</span>
          </Link>

          {mano.on ? null : (
          <div className={styles.nav_desktop}>
            {RAIL_ITEMS.map(({ href, label, Icon, group }, i) => {
              const active = group === 'page' && isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  className={`${styles.nav_link} ${styles.nav_icon} ${
                    group === 'page' && RAIL_ITEMS[i - 1]?.group === 'service' ? styles.nav_icon_gap : ''
                  } ${active ? styles.nav_link_active : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className={styles.nav_tip} aria-hidden="true">{label}</span>
                </Link>
              );
            })}
          </div>
          )}

          <span className={styles.mano_slot}>
            <ManoToggle />
          </span>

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
            aria-label={showMini ? 'Close menu' : 'Open menu'}
            aria-expanded={docked ? showMini : open}
            aria-controls={docked ? 'docked-menu' : 'mobile-menu'}
            onClick={() => {
              if (docked) setMini((v) => !v);
              else setOpen(true);
            }}
          >
            {showMini ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
          </>
          )}
        </nav>

        {showMini ? (
          <nav className={styles.mini} id="docked-menu" aria-label="Menu">
            {RAIL_ITEMS.map(({ href, label, Icon, group }, i) => (
              <Link
                key={href}
                href={href}
                aria-label={label}
                className={`${styles.mini_item} ${
                  group === 'page' && RAIL_ITEMS[i - 1]?.group === 'service' ? styles.mini_item_gap : ''
                } ${group === 'page' && isActive(href) ? styles.mini_item_active : ''}`}
                aria-current={group === 'page' && isActive(href) ? 'page' : undefined}
                onClick={() => setMini(false)}
              >
                <Icon size={18} aria-hidden="true" />
                <span className={styles.mini_tip} aria-hidden="true">{label}</span>
              </Link>
            ))}
            <a
              href={bookCallHref()}
              target="_blank"
              rel="noopener"
              aria-label="Book a free audit"
              className={`${styles.mini_item} ${styles.mini_item_gap} ${styles.mini_item_cta}`}
              onClick={() => track('cta_click', { cta_type: 'book_call', page: pathname, location: 'header' })}
            >
              <CalendarCheck size={18} aria-hidden="true" />
              <span className={styles.mini_tip} aria-hidden="true">Book a free audit</span>
            </a>
          </nav>
        ) : null}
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
