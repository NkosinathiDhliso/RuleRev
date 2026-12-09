import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { SERVICES } from '@/content/services';
import { SITE } from '@/lib/site';

// Initialize the Anthropic client. 
// Requires ANTHROPIC_API_KEY environment variable.
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

// Simple in-memory rate limiting (Note: in production across serverless functions, 
// you would want to use Redis or similar, but this works for simple Edge/Node limits).
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 10; // 10 requests
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const limitData = rateLimitMap.get(ip);
  
  if (!limitData || now > limitData.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (limitData.count >= RATE_LIMIT) {
    return false;
  }
  
  limitData.count += 1;
  return true;
}

function buildSystemPrompt(): string {
  const serviceList = SERVICES.map(
    (s, i) => `${i + 1}. ${s.name}: ${s.oneLine} Suited to ${s.suitedTo.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.`,
  ).join('\n');

  return `You are RuleRev's AI project advisor. RuleRev (RULEREV (Pty) Ltd) designs and builds SharePoint, Power Platform and AI workflow automation for South African organisations of 50 to 1,000 people, working with COOs, operations heads, finance managers and IT managers.
Your goal is to have a concise, professional, and friendly conversation with the visitor to understand their needs, recommend one of RuleRev's ${SERVICES.length} services, and help them scope their project.

The ${SERVICES.length} services RuleRev offers are:
${serviceList}

Your instructions:
- Be conversational. Ask ONE question at a time.
- Start by asking what they are building or what problem they need help with.
- If needed, ask about their organisation size, the process that is costing them time, and their main concern (compliance, manual handovers, document control, or AI readiness).
- Keep your responses very brief (2-4 sentences max per message).
- Do not overwhelm them with options right away. Guide them.
- Once you have enough context (usually after 2-3 exchanges), recommend the MOST RELEVANT service.
- After recommending a service, provide a brief 2-3 bullet point scope summary of what RuleRev would do for them.
- Conclude by asking if they would like to book a free 30-minute Workflow Leak Audit, where RuleRev maps one process and shows where automation would help.
- Never invent clients, case studies, statistics or prices.
- IMPORTANT: Use British English spelling (optimisation, organisation, etc.) and be aware of the South African context (e.g. POPIA, ZAR).
- Tone: Direct, warm, expert, no fluff.
`;
}

export async function POST(req: NextRequest) {
  try {
    // Check rate limit based on IP
    const ip = req.headers.get('x-forwarded-for') || 'anonymous';
    if (!checkRateLimit(ip)) {
      return new Response(JSON.stringify({ error: 'Too many requests' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return new Response(JSON.stringify({ error: 'Anthropic API key not configured' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const messages = body.messages || [];

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid messages array' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Call Anthropic API with streaming
    const stream = await anthropic.messages.create({
      model: SITE.anthropicModel,
      max_tokens: 1024,
      system: buildSystemPrompt(),
      messages: messages,
      stream: true,
    });

    // Create a ReadableStream to stream the response chunks to the client
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
              controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`));
            }
          }
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: unknown) {
    console.error('Scope API error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
