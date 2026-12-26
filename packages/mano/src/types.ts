/** Where an answer came from: a page, or one section of a page. */
export type ManoSource = {
  label: string;
  href: string;
  /** How to locate the section on its page, so it can be shown on its own. */
  find?: { id?: string; heading?: string };
};

/** What the endpoint returns for a question. `source` is null when the site does not cover it. */
export type ManoReply = {
  answer: string;
  source: ManoSource | null;
  /** Values to put into the form in the cited section. Never submitted by Mano. */
  fill?: ManoFill;
};

/** One field of a form on the site, as the indexer found it. */
export type ManoField = {
  name: string;
  label: string;
  /** text, email, tel, textarea, select, radio, checkbox, date and so on. */
  type: string;
  required: boolean;
  /** The field's autocomplete hint, when it has one. */
  autocomplete?: string;
  options?: { value: string; label: string }[];
};

export type ManoForm = { fields: ManoField[]; button?: string };

/** A form and where it is, as the endpoint lists them for a GET request. */
export type ManoListedForm = ManoForm & { source: ManoSource };

export type ManoFill = { fields: { name: string; label: string; value: string }[] };

/** A document a visitor attached, ready to send. `name` stays in the browser. */
export type ManoAttachment = { name: string; type: string; data: string };

/** What the endpoint returns when it cannot answer. `message` is safe to show to the visitor. */
export type ManoError = { error: 'bad_request' | 'bad_document' | 'not_configured' | 'rate_limited' | 'unavailable'; message: string };

/** One addressable part of a page, as the indexer found it. */
export type ManoSection = { id: string | null; heading: string; text: string; forms?: ManoForm[] };

export type ManoPage = { path: string; title: string; sections: ManoSection[] };
