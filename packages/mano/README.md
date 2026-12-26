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
4. **The section preview** shows, under the newest answer, the part of the site the answer came
   from: the real component with the site's own styles, forms included. It loads the page in a
   same-origin frame and hides everything except that section. Links inside it open in the main
   window.

5. **Form filling.** The indexer also reads the site's forms. When a visitor wants to do what a
   form is for, Mano asks for the details and puts them into the real form, shown under the
   answer. The visitor checks it and presses the form's own button. Mano never submits a form.
6. **Documents (optional).** A visitor can attach a PDF or photo, such as a company profile or CV.
   Mano fills in what it finds and asks only for what is missing.
7. **The Mano file (optional).** A visitor can save their everyday details from a form they have
   filled in, as a small file, and attach it later on any site with Mano. The form is filled on
   their own device: the details are not sent to the endpoint or the AI.

## Setting it up

### 1. The endpoint

`createManoHandler` takes a web-standard `Request` and returns a `Response`, so the same handler
works as a Next.js route, a Netlify or Vercel function, or a Cloudflare Worker.

```ts
// Next.js: src/app/api/mano/route.ts
import { createManoHandler } from '@rulerev/mano/server';

const handler = createManoHandler({
  site: {
    name: 'Example Co',
    about: 'a bakery in Cape Town',
    contactPath: '/contact',
    style: ['Speak as Example Co, using "we".'],
  },
  model: process.env.ANTHROPIC_MODEL!,
});

export { handler as GET, handler as POST };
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
- The field appears only in Mano mode. `<Mano dock />` with `<ManoSite dockSpace={96}>` also
  floats it at the bottom of the site when Mano mode is off.
- `ManoProvider` accepts `navigate` (your router's navigate function), `assistant` (a different
  name) and `storageKey`.

### 3. The interface (any other site)

For sites that do not use React: WordPress, plain HTML, Vue, anything. Build the file with
`npm run build:element -w @rulerev/mano`, put `packages/mano/dist/mano.js` on the site, then add
one script and two elements to every page:

```html
<script src="/mano.js" defer></script>

<header>
  <mano-toggle></mano-toggle>
</header>
<mano-mode endpoint="/api/mano"></mano-mode>
<main>...</main>
<footer>...</footer>
```

It has the same features as the React interface, except the docked field. The site still needs the
endpoint from step 1, on the same origin.

| `<mano-mode>` attribute | Default | Purpose |
| --- | --- | --- |
| `endpoint` | `/api/mano` | The URL of the endpoint |
| `hide` | `main, footer` | CSS selector for what disappears in Mano mode |
| `assistant` | `Mano` | A different name |
| `footnote` | "Mano answers only from this site." | The line at the bottom |
| `storage-key` | `mano:mode` | Where the on/off choice is remembered |

- `data-mano-site` on any other element hides it too. An element that contains the switch or the
  field is never hidden, so keep both outside `main`.
- `<mano-toggle label="...">` changes the switch's text.
- `<mano-mode>` sends two events. `mano-change` has `detail.on`. `mano-navigate` has
  `detail.href`; call `preventDefault()` on it to use your own router.
- Styles are kept inside the elements, so the site's CSS and Mano's do not affect each other. A
  content security policy must allow inline styles (`style-src 'unsafe-inline'`).

`example/` is a plain HTML site that uses it. It has no endpoint, so it shows the interface but
does not answer.

### 4. Documents

Off by default, because the document leaves the visitor's device. Turn it on in both places:

- the endpoint: `documents: true` in `createManoHandler`
- the interface: `<Mano documents />`, or `<mano-mode documents>`

To change the limits, pass an object instead of `true`:

| Option | Default | Purpose |
| --- | --- | --- |
| `maxBytes` | 4,000,000 | Largest document. Many serverless hosts refuse requests over about 6 MB |
| `maxTokens` | 50,000 | Longest document, counted before the AI reads it |
| `limits` | 3 a minute, 15 a day per visitor, 200 a day in total | Separate from the question limits |

The browser itself refuses anything over 4 MB, so a higher `maxBytes` has no effect there.

### 5. The Mano file

Turn it on with `<Mano savedDetails />`, or `<mano-mode saved-details>`. The endpoint must answer
`GET` as well as `POST`: `GET` lists the site's forms and needs no API key, so this part works even
before the AI is switched on.

The file is plain JSON and can hold only these details: name, first and last name, email, phone,
organisation, role, registration number, VAT number, website, address, city, province, postal code
and country. Sensitive fields are never saved.

Fields are matched by their `autocomplete` attribute first, then by an English label or field name.
On a site in another language, set `autocomplete` on your fields; it helps browsers and screen
readers too. Fields that already hold something are left alone.

### 6. Theme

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
- **Framing.** The section preview needs the site to allow framing itself. If you send
  `X-Frame-Options` it must be `SAMEORIGIN`, and a CSP `frame-ancestors` must include `'self'`.
  Without that the preview is left out and the source link still works.
- **Sections.** A section is found by its `id`, or by its heading text when it has none. Give
  important sections an `id` for stable links. Add `data-mano-section` to mark the block that
  should be shown when the nearest `section`, `article` or `li` is not the right one.
- **Form filling has hard limits.** Mano only fills; sending is always the visitor's own action.
  Password fields, card and bank numbers, identity numbers, hidden fields, file uploads and
  spam-trap fields are never shown to the AI and never written to, checked on the server and
  again in the browser. Every value the AI proposes is checked against the indexed form first.
- **What a visitor tells Mano for a form goes to Anthropic** as part of the conversation. Say so
  in your privacy notice, and get consent where your law requires it.
- **Documents go to Anthropic whole.** Mano shows a note saying so before the first upload, and asks
  people not to attach IDs or bank statements. Mano reads a document once and does not store it;
  Anthropic's own retention terms apply. Sensitive form fields are never filled, and card numbers
  and South African ID numbers are caught even in general fields, but if they are in the document
  the AI still receives them. Photos are redrawn first, which removes location data.
- **The Mano file is not encrypted.** Anyone who opens it can read it, and Mano says so when saving.
  Once a form is filled, the page can read what is in it, as with any form. Later questions tell
  the AI which fields were filled, by label, but not what is in them.
- **Microphone permission.** If the site sends a `Permissions-Policy` header, it must allow
  `microphone=(self)`.

## Not built yet

- A browser extension, so a Mano file could fill forms on sites that do not have Mano.
- A hosted copy of `mano.js`. For now each site builds and serves the file itself.
- Other AI providers.
- A shared store for rate limiting.
