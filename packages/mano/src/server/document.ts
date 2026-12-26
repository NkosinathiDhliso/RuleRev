import type Anthropic from '@anthropic-ai/sdk';

export type DocumentOptions = {
  /** Largest document accepted, before encoding. */
  maxBytes?: number;
  /** Longest document accepted, in tokens. A page is roughly 1,500 to 3,000. */
  maxTokens?: number;
  /** Uploads cost more than questions, so they have their own, lower limits. */
  limits?: { perMinute?: number; perDay?: number; globalPerDay?: number };
};

export const DOCUMENT_DEFAULTS = {
  maxBytes: 4_000_000,
  maxTokens: 50_000,
  limits: { perMinute: 3, perDay: 15, globalPerDay: 200 },
};

export type ManoDocument = { type: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp'; data: string };

/** What the file really is, from its first bytes. The type the browser claims is not trusted. */
function sniff(head: string): ManoDocument['type'] | null {
  if (head.startsWith('%PDF-')) return 'application/pdf';
  if (head.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (head.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Check an uploaded document. Returns the document, or why it was turned down. */
export function readDocument(raw: unknown, maxBytes: number): ManoDocument | 'unreadable' | 'too_large' {
  const data = (raw as { data?: unknown } | null)?.data;
  if (typeof data !== 'string' || !data) return 'unreadable';
  if (data.length * 0.75 > maxBytes + 3) return 'too_large';
  if (data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return 'unreadable';
  const type = sniff(atob(data.slice(0, 24)));
  return type ? { type, data } : 'unreadable';
}

/** The document as the first part of the visitor's message. */
export function documentBlock(doc: ManoDocument): Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam {
  return doc.type === 'application/pdf'
    ? { type: 'document', source: { type: 'base64', media_type: doc.type, data: doc.data } }
    : { type: 'image', source: { type: 'base64', media_type: doc.type, data: doc.data } };
}
