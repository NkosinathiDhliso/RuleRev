import { createManoHandler } from '@rulerev/mano/server';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/*
 * Mano reads this site's own published pages (via the sitemap) and answers
 * only from them. Set a spend limit on the API key in the Anthropic Console:
 * the library's rate limit slows abuse but is not a cap.
 */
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
});

export { handler as GET, handler as POST };
