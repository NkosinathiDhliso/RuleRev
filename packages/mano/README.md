# Mano

Mano mode is a switch that hides a website and leaves one field. The visitor types or speaks a
question and gets a short answer, drawn only from that site's own published pages, with a link to
the section it came from.

The aim is less cognitive load: people ask for what they need instead of hunting through pages.

**Status:** early. It runs on rulerev.com and lives in this repository. It is not published to npm
and no licence has been chosen yet.

## How it works

1. **The indexer** reads the site's finished HTML, starting from its sitemap, and splits each page
   into sections by heading. Because it reads HTML and not source code, it does not matter what the
   site was built with.
2. **The handler** is one endpoint. It gives the indexed pages to Claude with strict instructions
   to answer only from them, and returns the answer plus the section it cites.
3. **The interface** is the switch, the question field (typing, dictation, voice conversation) and
   the answer cards.

## Setting it up

### 1. The endpoint

`createManoHandler` takes a web-standard `Request` and returns a `Response`, so the same handler
works as a Next.js route, a Netlify or Vercel function, or a Cloudflare Worker.

```ts
// Next.js: src/app/api/mano/route.ts
import { createManoHandler } from '@rulerev/mano/server';

export const POST = createManoHandler({
  site: {
    name: 'Example Co',
    about: 'a bakery in Cape Town',
    contactPath: '/contact',
    style: ['Speak as Example Co, using "we".'],
  },
  model: process.env.ANTHROPIC_MODEL!,
});
```

Set `ANTHROPIC_API_KEY` in the server environment. Until it is set, the endpoint tells visitors
the assistant is not switched on.

By default the handler indexes the site it is running on, from `/sitemap.xml`, and refreshes every
10 minutes. Options under `content`:

| Option | Default | Purpose |
| --- | --- | --- |
| `origin` | the request's origin | Read a different site |
| `sitemap` | `/sitemap.xml` | Sitemap location |
| `paths` | from the sitemap | Read exactly these paths |
| `contentSelector` | `main` | The element that holds each page's content |
| `maxPages` | 40 | Upper bound on pages read |
| `maxChars` | 120000 | Upper bound on text kept |
| `pages` | none | Supply the content yourself and skip indexing |

### 2. The interface (React)

```tsx
import { ManoProvider, ManoSite, ManoToggle, Mano } from '@rulerev/mano/react';

<ManoProvider endpoint="/api/mano">
  <header>
    <ManoToggle />
  </header>
  <ManoSite>{/* your pages and footer */}</ManoSite>
  <Mano />
</ManoProvider>
```

- `ManoSite` wraps everything that should disappear in Mano mode. The content is hidden, not
  removed, so search engines and the indexer still see it.
- `ManoProvider` accepts `navigate` (your router's navigate function), `assistant` (a different
  name) and `storageKey`.

### 3. Theme

Set any of these CSS custom properties above the components:

`--mano-accent`, `--mano-ink`, `--mano-muted`, `--mano-quiet`, `--mano-field`, `--mano-card`,
`--mano-answer-font`, `--mano-switch-on`, `--mano-switch-off`.

## What site owners must know

- **Answers are statements by your organisation.** Mano is told to say when the site does not cover
  a question and never to invent prices, timelines or guarantees. Test it on your own content.
- **The rate limit is not a spending cap.** It is held in server memory, so on serverless hosting
  it only slows abuse. Set a spend limit on the API key.
- **Privacy.** Questions are sent to Anthropic. Voice input uses the browser's speech recognition,
  which in Chrome sends audio to Google. Say so in your privacy notice.
- **Voice support varies.** Browsers without speech recognition (Firefox) get typing only. Speech
  follows the page's `lang` attribute.
- **Microphone permission.** If the site sends a `Permissions-Policy` header, it must allow
  `microphone=(self)`.

## Not built yet

- A plain web component, so sites that do not use React can add Mano with one tag.
- Showing only the page section that holds the answer.
- Filling the site's forms through conversation.
- Other AI providers.
- A shared store for rate limiting.
