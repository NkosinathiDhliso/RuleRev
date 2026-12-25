import Anthropic from '@anthropic-ai/sdk';
import type { ManoError, ManoPage, ManoReply } from '../types';
import { indexSite, type IndexOptions } from './indexer';
import { buildSystemPrompt, checkFill, fillTool, formMap, parseReply, sourceMap, type SiteIdentity } from './prompt';
import { createLimiter, DEFAULT_LIMITS, type Limits } from './rateLimit';

export type ManoHandlerConfig = {
  site: SiteIdentity;
  /** Claude model ID. */
  model: string;
  /**
   * Where the content comes from. By default the handler reads the sitemap of
   * the site it is running on. Pass `pages` to supply content yourself.
   */
  content?: Partial<IndexOptions> & { pages?: ManoPage[] };
  /** How long an index is reused before the site is read again. */
  refreshMinutes?: number;
  limits?: Partial<Limits>;
  maxQuestionLength?: number;
};

type Turn = { q: string; a: string };

function json(body: ManoReply | ManoError, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function clientId(req: Request): string {
  return (
    req.headers.get('x-nf-client-connection-ip') ??
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-real-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

/**
 * Builds the endpoint that answers questions. It takes and returns the web
 * standard Request and Response, so the same handler runs as a Next.js route,
 * a Netlify or Vercel function, a Cloudflare Worker, or behind any Node server.
 */
export function createManoHandler(config: ManoHandlerConfig) {
  const assistant = config.site.assistant ?? 'Mano';
  const maxQuestion = config.maxQuestionLength ?? 500;
  const refreshMs = (config.refreshMinutes ?? 10) * 60_000;
  const allow = createLimiter({ ...DEFAULT_LIMITS, ...config.limits });
  const contact = config.site.contactPath ? ' Please use the contact page.' : '';

  let index: { pages: ManoPage[]; at: number } | null = null;
  let loading: Promise<ManoPage[]> | null = null;

  async function pagesFor(req: Request): Promise<ManoPage[]> {
    if (config.content?.pages) return config.content.pages;
    if (index && Date.now() - index.at < refreshMs) return index.pages;
    loading ??= indexSite({ ...config.content, origin: config.content?.origin ?? new URL(req.url).origin })
      .then((pages) => {
        // A failed read keeps the previous index rather than answering from nothing.
        if (pages.length || !index) index = { pages, at: Date.now() };
        return index!.pages;
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  }

  function readBody(body: unknown): { question: string; history: Turn[] } | null {
    if (!body || typeof body !== 'object') return null;
    const { question, history } = body as { question?: unknown; history?: unknown };
    if (typeof question !== 'string') return null;
    const q = question.trim();
    if (!q || q.length > maxQuestion) return null;
    const turns: Turn[] = [];
    if (Array.isArray(history)) {
      for (const t of history.slice(-4)) {
        if (t && typeof t.q === 'string' && typeof t.a === 'string') {
          turns.push({ q: t.q.slice(0, maxQuestion), a: t.a.slice(0, 1200) });
        }
      }
    }
    return { question: q, history: turns };
  }

  return async function handle(req: Request): Promise<Response> {
    let parsed: ReturnType<typeof readBody>;
    try {
      parsed = readBody(await req.json());
    } catch {
      parsed = null;
    }
    if (!parsed) {
      return json({ error: 'bad_request', message: `Ask a question of up to ${maxQuestion} characters.` }, 400);
    }
    if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
      return json({ error: 'not_configured', message: `${assistant} is not switched on yet.${contact}` }, 503);
    }
    if (!allow(clientId(req))) {
      return json({ error: 'rate_limited', message: `${assistant} has had a lot of questions. Please try again in a minute.` }, 429);
    }

    const pages = await pagesFor(req);
    if (pages.length === 0) {
      console.error('Mano: no pages could be read from the site');
      return json({ error: 'unavailable', message: `${assistant} could not read this site just now.${contact}` }, 502);
    }
    const sources = sourceMap(pages);
    const forms = formMap(pages, sources);
    const notCovered: ManoReply = {
      answer: `I can only answer from what is published on this site, and I could not answer that.${contact}`,
      source: config.site.contactPath ? (sources.get(config.site.contactPath) ?? null) : null,
    };

    const messages: Anthropic.MessageParam[] = [];
    for (const t of parsed.history) {
      messages.push({ role: 'user', content: t.q }, { role: 'assistant', content: t.a });
    }
    messages.push({ role: 'user', content: parsed.question });

    try {
      const client = new Anthropic();
      // No thinking, effort or sampling settings: the model is the site
      // owner's choice, and those parameters are accepted by some models and
      // rejected by others. Each model's defaults suit short answers.
      const response = await client.messages.create({
        model: config.model,
        max_tokens: 1500,
        system: [{ type: 'text', text: buildSystemPrompt(config.site, pages, forms), cache_control: { type: 'ephemeral' } }],
        ...(forms.size ? { tools: [fillTool(forms)] } : {}),
        messages,
      });
      if (response.stop_reason === 'refusal') return json(notCovered);

      const text = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('');
      const reply = parseReply(text, sources);

      // A fill request is checked against the indexed form before it is passed
      // on: unknown fields and values a field cannot take are dropped.
      const call = response.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use' && b.name === 'fill_form');
      const input = call?.input as { form?: unknown; values?: unknown } | undefined;
      const target = typeof input?.form === 'string' ? forms.get(input.form) : undefined;
      const fill = target ? checkFill(target.form, input?.values) : null;
      if (target && fill) {
        return json({
          answer: reply.answer || 'I have put your details into the form. Please check them and send it yourself.',
          source: target.source,
          fill,
        });
      }
      return json(reply.answer ? reply : notCovered);
    } catch (error) {
      if (error instanceof Anthropic.RateLimitError) {
        return json({ error: 'rate_limited', message: `${assistant} has had a lot of questions. Please try again in a minute.` }, 429);
      }
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
        console.error('Mano: API credentials rejected');
        return json({ error: 'not_configured', message: `${assistant} is not available right now.${contact}` }, 503);
      }
      console.error(error instanceof Anthropic.APIError ? `Mano: API error ${error.status}` : 'Mano: unexpected error');
      return json({ error: 'unavailable', message: `${assistant} could not answer just now. Please try again.` }, 502);
    }
  };
}
