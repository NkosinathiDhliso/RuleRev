'use client';

import { useState, type FormEvent } from 'react';
import { Button } from './Button';
import { SITE } from '@/lib/site';
import styles from './ContactForm.module.css';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const EMPLOYEE_BANDS = ['50–199', '200–499', '500–1,000', 'Other'];

/**
 * Contact form handled by Netlify Forms. Field names must match the detection
 * skeleton in public/__forms.html, which is also the POST target.
 */
export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      const res = await fetch('/__forms.html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div className={styles.done} role="status">
        <p className={styles.done_title}>Thank you. Your message has been sent.</p>
        <p>We will reply within one business day.</p>
      </div>
    );
  }

  return (
    <form name="contact" className={styles.form} onSubmit={onSubmit}>
      <input type="hidden" name="form-name" value="contact" />
      <p className={styles.honeypot} aria-hidden="true">
        <label>
          Leave this field empty <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>

      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>Full name <span className={styles.req}>(required)</span></span>
          <input name="name" required autoComplete="name" className={styles.input} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Work email <span className={styles.req}>(required)</span></span>
          <input name="email" type="email" required autoComplete="email" className={styles.input} />
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>Organisation <span className={styles.req}>(required)</span></span>
          <input name="organisation" required autoComplete="organization" className={styles.input} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Your role</span>
          <input name="role" autoComplete="organization-title" className={styles.input} />
        </label>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>Number of employees</span>
        <select name="employees" className={styles.input} defaultValue="">
          <option value="" disabled>
            Select
          </option>
          {EMPLOYEE_BANDS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>
          Which process would you like to improve? <span className={styles.req}>(required)</span>
        </span>
        <textarea name="process" required rows={5} className={styles.input} />
      </label>

      <div>
        <Button type="submit" variant="primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send message'}
        </Button>
      </div>

      {status === 'error' ? (
        <p className={styles.error} role="alert">
          Your message could not be sent. Please try again, or email us at{' '}
          <a href={`mailto:${SITE.founder.email}`}>{SITE.founder.email}</a>.
        </p>
      ) : null}

      <p className={styles.privacy}>
        We use the information you submit only to reply to your enquiry and, if you book an audit, to prepare for it. We
        do not sell or share it, or add you to a mailing list without your consent. We keep it only as long as needed for
        that purpose. If you use Mano, what you type or attach is sent to Anthropic, whose AI writes the answer; this site
        does not keep attachments. You can ask to see, correct or delete your information at any time by emailing{' '}
        <a href={`mailto:${SITE.founder.email}`}>{SITE.founder.email}</a>.
      </p>
    </form>
  );
}
