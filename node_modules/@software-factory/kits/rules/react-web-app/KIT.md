# How a React web app is built

A web app made with React, TypeScript and Vite.

## The libraries

Libraries first: one per job, the one named here. A job no table has gets what
the platform gives, then a widely used, maintained library, and its row, with
why, in the product's `BLUEPRINT.md` under `## Libraries` (the same columns).
Code of your own only as a row that says why no library fits. Another library
is fine when the plan or the blueprint names it and says why.

| Job                                   | Library                                                                                                                                                                                       | Why                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Screens                               | **React** with **TypeScript** on **Vite** (`react`, `react-dom`)                                                                                                                              | the most widely known way to build screens                             |
| Components and styling                | **shadcn/ui** on **Tailwind** (`radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`)                                                                                              | accessible pieces, styled with the product's tokens                    |
| Icons                                 | **Lucide** (`lucide-react`)                                                                                                                                                                   | shadcn's own icons                                                     |
| Logos of other products               | **Simple Icons** (`simple-icons`)                                                                                                                                                             | brand logos, kept up to date by others                                 |
| Fonts                                 | **Fontsource** (`@fontsource/*`, `@fontsource-variable/*`)                                                                                                                                    | bundled with the app, no request to a font server                      |
| Pages and addresses                   | **React Router** (`react-router`, `react-router-dom`)                                                                                                                                         | addresses people can share, the back button, links                     |
| Data from the server                  | **TanStack Query** (`@tanstack/react-query`)                                                                                                                                                  | caching, refreshing, loading and error states                          |
| Live updates from the server          | the browser's **EventSource**, refreshing TanStack Query                                                                                                                                      | the platform has it                                                    |
| Checking data from outside            | **zod** (`zod`)                                                                                                                                                                               | one schema is both the check and the type                              |
| Forms                                 | **react-hook-form** with zod (`react-hook-form`, `@hookform/resolvers`)                                                                                                                       | fields, errors and sending without hand-kept state                     |
| Tables                                | **TanStack Table** (`@tanstack/react-table`)                                                                                                                                                  | sorting, filtering and paging                                          |
| Charts                                | **Recharts**, through shadcn's charts (`recharts`)                                                                                                                                            | shadcn's own charts                                                    |
| Texts and languages                   | **i18next** (`i18next`, `react-i18next`)                                                                                                                                                      | keys, plurals and languages, checked by eslint-plugin-i18next          |
| Dates, numbers, money and sorting     | the browser's **Intl**                                                                                                                                                                        | the platform has it                                                    |
| Markdown                              | **react-markdown** with **remark-gfm** (`react-markdown`, `remark-gfm`)                                                                                                                       | Markdown as React elements, never as raw HTML                          |
| Chats with an AI (a kobold, an agent) | **shadcn AI Elements** patterns (Chat, Message, Prompt Input, Task, Suggestion, Confirmation) copied as source into `components/ai-elements/`, on shadcn's Message Scroller (`@shadcn/react`) | shadcn's own patterns for agent chats, without the Vercel AI SDK       |
| Diagrams written as text              | **Mermaid** (`mermaid`)                                                                                                                                                                       | flowcharts and sequences from text                                     |
| Boxes and arrows people move          | **React Flow**, laid out by **ELK** (`@xyflow/react`, `elkjs`)                                                                                                                                | panning, zoom and dragging; a layout without overlaps                  |
| Pretend backend                       | **MSW** (development only)                                                                                                                                                                    | the same pretend server for tests and prototypes                       |
| Tests                                 | **Vitest**, **Testing Library**, **Playwright** (development only)                                                                                                                            | see How we test                                                        |
| Logs                                  | **pino** (`pino`)                                                                                                                                                                             | one log with levels and fields, in the browser, in Node and on a phone |

## What many products need later

Suggestions for when a plan needs them.

| Need       | Tool                                                                      | Why                                                       |
| ---------- | ------------------------------------------------------------------------- | --------------------------------------------------------- |
| Sign-in    | **Better Auth** (`better-auth`, `@better-auth/*`)                         | keeps accounts and sessions in the product's own database |
| Long lists | paging and filtering of TanStack Table, TanStack Query's infinite queries | already here                                              |
| Going live | a container the project's own workflow on GitHub rolls out                | runs anywhere, deployed by a push                         |

## Logs

Every failure, and what runs unwatched, leaves a line with what and why: ids
and codes, no personal data.

```ts
import pino from "pino"; // src/lib/log.ts
export const log = pino();

log.error({ order: order.id, why: error.code }, "the payment failed");
```

The lint refuses a bare `console.log` and an empty `catch`.

## Folders

```text
src/
├─ app/                start-up, routes, providers
├─ api/                everything that talks to the server: schemas, requests, query hooks
├─ components/
│  ├─ ui/              shadcn pieces, as generated
│  ├─ ai-elements/     shadcn's AI Elements patterns, for chats with an AI
│  └─ layout/          the shell: navigation, page heading, loading and error states
├─ hooks/              general hooks
├─ lib/                general logic without screens
├─ features/<area>/    one folder per area: its components/, hooks/ and helpers
└─ theme.css           design tokens
```

Code flows one way, shared folders → features → app: the shared folders never
import a feature or `app/`, a feature never imports another feature, only the
entry file imports `app/`. No barrel (index) files. dependency-cruiser checks
it.

- The server is reached at `/api/...` on the app's own address: in development
  Vite sends it on to `BACKEND_URL` unchanged, and a NestJS kit backend
  answers under `/api`.
- One zod schema per kind of record checks what the server answers; a failed
  refresh shows as an error, never as an empty list.
- The server refuses with a code; the app shows its translation, and a form
  shows its errors at their inputs.
- Translations are one file per area and language
  (`locales/en/orders.json`): every card adds words, and one big file is where
  parallel cards collide.
- A new text size in the theme goes into `cn`'s list too, or tailwind-merge
  takes it for a colour.

## How we test

- **Vitest** with **Testing Library** for components, the server pretended by
  **MSW**.
- **Playwright** click-throughs in `e2e/` (`npm run test:e2e`): the real build,
  every `/api` request answered by the pretend backend in the browser. Few of
  them: for a journey that must always work, or for what only a browser shows
  (keyboard, focus, dragging, a layout that must not move). Wording, rules and
  what the server keeps are unit or server tests.
- **`verify` runs the click-throughs** of the journeys that must always work
  and those the card changed; the whole suite when a change touches what every
  click-through stands on (the Playwright config, the dependencies, the shared
  setup). While there are only a handful, that is all of them; after that, a
  small script picks them from `git diff` against the merge base with main.
  Chromium only.
- **Where people's data goes is a test,** when the product has a security
  policy and a privacy text: every outside address the policy allows is named
  in the privacy text.

## What Kobble needs

- `product.json` names the commands: `start`, `verify` (every
  check) and, for a slow suite, `recheck`: `verify`'s checks with only the
  tests that failed last time, a plain `--last-failed` call.
- **Prototype mode:** the real app in the browser against a pretend backend
  (`prototype/`, served by MSW's service worker), with made-up data from
  `prototype/situations.ts`, or from the factory's shared world when
  `FACTORY_WORLD_URL` is set. `npm run prototype` builds it (`--base`,
  `--out`), `npm run prototype:live` runs it (`--port`). `src/` reaches
  `prototype/` only through the one dynamic `import()` in `main.tsx`, so the
  real build drops it (`check:prototypes`). The same pretend backend answers
  the tests and the click-throughs. What a browser cannot do is faked in the
  prototype, never in the real app. What a
  prototype makes up in the product's own code says `prototype-only` beside
  it.
