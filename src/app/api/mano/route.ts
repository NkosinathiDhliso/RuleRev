import { getStore } from '@netlify/blobs';
import { createManoHandler, memoryStore, netlifyStore } from '@rulerev/mano/server';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/*
 * Mano reads this site's own published pages (via the sitemap) and answers
 * only from them. Spending is capped at MANO_MONTHLY_USD, counted in Netlify
 * Blobs so every copy of the site shares one total. If that store cannot be
 * reached, questions pause rather than run uncounted. Keep a spend limit on
 * the API key in the Anthropic Console as well.
 */
const monthlyUsd = Number(process.env.MANO_MONTHLY_USD ?? 80);
const { TURNSTILE_SITE_KEY: siteKey, TURNSTILE_SECRET_KEY: secret } = process.env;

const handler = createManoHandler({
  site: {
    name: SITE.name,
    about: 'a South African consultancy that builds SharePoint and Power Platform workflow automation',
    contactPath: '/contact',
    style: [
      `Speak as ${SITE.name}, using "we".`,
      'South African English. No em dashes.',
      'If the visitor wants to book or get in touch, tell them the Contact page has the booking link and message form, and give the email address if useful.',
    ],
  },
  model: SITE.anthropicModel,
  documents: true,
  budget: { monthlyUsd: Number.isFinite(monthlyUsd) ? monthlyUsd : 0 },
  store: process.env.NODE_ENV === 'development' ? memoryStore() : netlifyStore(() => getStore({ name: 'mano', consistency: 'strong' })),
  ...(siteKey && secret ? { botCheck: { siteKey, secret } } : {}),
});

export { handler as GET, handler as POST };
