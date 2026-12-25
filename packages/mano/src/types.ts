/** Where an answer came from: a page, or one section of a page. */
export type ManoSource = {
  label: string;
  href: string;
  /** How to locate the section on its page, so it can be shown on its own. */
  find?: { id?: string; heading?: string };
};

/** What the endpoint returns for a question. `source` is null when the site does not cover it. */
export type ManoReply = { answer: string; source: ManoSource | null };

/** What the endpoint returns when it cannot answer. `message` is safe to show to the visitor. */
export type ManoError = { error: 'bad_request' | 'not_configured' | 'rate_limited' | 'unavailable'; message: string };

/** One addressable part of a page, as the indexer found it. */
export type ManoSection = { id: string | null; heading: string; text: string };

export type ManoPage = { path: string; title: string; sections: ManoSection[] };
