import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { SITE } from '@/lib/site';
import { manoSystemPrompt, parseReply, MANO_NOT_COVERED, MANO_MAX_QUESTION, MANO_MAX_HISTORY } from '@/lib/mano';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/*
 * Best-effort abuse limits. They live in this server instance's memory, so on
 * serverless hosting each instance counts separately: they slow a casual
 * abuser, they are not a spending cap. Set a monthly limit on the API key in
 * the Anthropic Console as the real ceiling.
 */
const PER_MINUTE = 8;
const PER_DAY = 40;
const GLOBAL_PER_DAY = 1500;
const MINUTE = 60_000;
const DAY = 86_400_000;

const hitsByIp = new Map<string, number[]>();
let globalHits: number[] = [];

function allow(ip: string): boolean {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < DAY);
  const mine = (hitsByIp.get(ip) ?? []).filter((t) => now - t < DAY);
  const lastMinute = mine.filter((t) => now - t < MINUTE).length;
  if (globalHits.length >= GLOBAL_PER_DAY || mine.length >= PER_DAY || lastMinute >= PER_MINUTE) {
    hitsByIp.set(ip, mine);
    return false;
  }
  mine.push(now);
  globalHits.push(now);
  hitsByIp.set(ip, mine);
  if (hitsByIp.size > 5000) hitsByIp.clear();
  return true;
}

function clientIp(req: Request): string {
  return (
    req.headers.get('x-nf-client-connection-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

function fail(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status });
}

type Turn = { q: string; a: string };

function readBody(body: unknown): { question: string; history: Turn[] } | null {
  if (!body || typeof body !== 'object') return null;
  const { question, history } = body as { question?: unknown; history?: unknown };
  if (typeof question !== 'string') return null;
  const q = question.trim();
  if (!q || q.length > MANO_MAX_QUESTION) return null;
  const turns: Turn[] = [];
  if (Array.isArray(history)) {
    for (const t of history.slice(-MANO_MAX_HISTORY)) {
      if (t && typeof t.q === 'string' && typeof t.a === 'string') {
        turns.push({ q: t.q.slice(0, MANO_MAX_QUESTION), a: t.a.slice(0, 1200) });
      }
    }
  }
  return { question: q, history: turns };
}

export async function POST(req: Request) {
  let parsed: ReturnType<typeof readBody>;
  try {
    parsed = readBody(await req.json());
  } catch {
    parsed = null;
  }
  if (!parsed) {
    return fail(400, 'bad_request', `Ask a question of up to ${MANO_MAX_QUESTION} characters.`);
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return fail(503, 'not_configured', 'Mano is not switched on yet. Please use the Contact page.');
  }

  if (!allow(clientIp(req))) {
    return fail(429, 'rate_limited', 'Mano has had a lot of questions. Please try again in a minute.');
  }

  const messages: Anthropic.MessageParam[] = [];
  for (const t of parsed.history) {
    messages.push({ role: 'user', content: t.q }, { role: 'assistant', content: t.a });
  }
  messages.push({ role: 'user', content: parsed.question });

  try {
    const client = new Anthropic();
    // No thinking, effort or sampling settings: the model comes from
    // ANTHROPIC_MODEL, and those parameters are accepted by some models and
    // rejected by others. Each model's defaults are fine for short answers.
    const response = await client.messages.create({
      model: SITE.anthropicModel,
      max_tokens: 1500,
      system: [{ type: 'text', text: manoSystemPrompt(), cache_control: { type: 'ephemeral' } }],
      messages,
    });

    if (response.stop_reason === 'refusal') {
      return NextResponse.json(MANO_NOT_COVERED);
    }

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    const reply = parseReply(text);
    return NextResponse.json(reply.answer ? reply : MANO_NOT_COVERED);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return fail(429, 'rate_limited', 'Mano has had a lot of questions. Please try again in a minute.');
    }
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error('Mano: API credentials rejected');
      return fail(503, 'not_configured', 'Mano is not available right now. Please use the Contact page.');
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Mano: API error ${error.status}`);
    } else {
      console.error('Mano: unexpected error');
    }
    return fail(502, 'unavailable', 'Mano could not answer just now. Please try again, or use the Contact page.');
  }
}
