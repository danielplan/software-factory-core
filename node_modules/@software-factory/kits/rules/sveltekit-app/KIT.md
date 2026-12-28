# How a SvelteKit web app is built

A web app made with SvelteKit, Svelte 5 and TypeScript.

## The libraries

Libraries first: one per job, the one named here. A job no table has gets what
the platform gives, then a widely used, maintained library, and its row, with
why, in the product's `BLUEPRINT.md` under `## Libraries` (the same columns).
Code of your own only as a row that says why no library fits. Another library
is fine when the plan or the blueprint names it and says why.

| Job                               | Library                                                                                             | Why                                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Screens, pages, data and forms    | **SvelteKit** with **Svelte 5** (runes) and **TypeScript**, on **Vite** (`@sveltejs/kit`, `svelte`) | its own routing, load functions and form actions                                       |
| Components and styling            | **shadcn-svelte** on **Tailwind** (`bits-ui`, `tailwind-variants`, `clsx`, `tailwind-merge`, `cn`)  | accessible pieces, styled with the product's tokens                                    |
| Icons                             | **Lucide** (`@lucide/svelte`)                                                                       | shadcn-svelte's own icons                                                              |
| Checking data from outside        | **zod** (`zod`)                                                                                     | one schema is both the check and the type                                              |
| Larger forms                      | **Superforms** (`sveltekit-superforms`)                                                             | form actions with zod, errors at their fields                                          |
| Texts and languages               | **Paraglide** (`@inlang/paraglide-js`)                                                              | SvelteKit's own add-on (`sv add paraglide`): typed messages, only the ones a page uses |
| Dates, numbers, money and sorting | the browser's **Intl**                                                                              | the platform has it                                                                    |
| Tests                             | **Vitest**, **Testing Library**, **Playwright** (development only)                                  | see How we test                                                                        |
| Logs                              | **pino** (`pino`)                                                                                   | one log with levels and fields, in the browser, in Node and on a phone                 |

## Logs

What the product does when nobody watches (a job, an email, a payment, a
sync), and every failure, leaves a line that says what and why, without
personal data: ids and error codes, never names, addresses, or what somebody
typed. Server code logs through it (`src/lib/server/log.ts`).

```ts
// src/lib/server/log.ts
import pino from "pino";
export const log = pino();

// where it happens
log.info({ order: order.id }, "sent the order email");
log.error({ order: order.id, why: error.code }, "the payment failed");
```

The lint refuses a bare `console.log` and an empty `catch`: a failure passed
over on purpose writes a line or says in a comment why not.

## Folders

```text
src/
├─ routes/             one folder per address: +page.svelte, +page.ts or
│                      +page.server.ts (its data), +layout, +server.ts (an endpoint)
├─ lib/
│  ├─ components/ui/   shadcn-svelte pieces, as generated
│  ├─ components/      the app's own components
│  ├─ server/          code that only runs on the server (secrets, the database)
│  └─ <area>/          the logic and components of one area of the app
├─ hooks.server.ts     what every request passes through (sign-in, logging)
└─ app.css             design tokens
```

A page's own pieces stand next to its route, what several pages share in
`lib/`, and what must never reach the browser in `lib/server/`.

- Data comes from load functions, so every page renders on the server and
  loads once; changes go through form actions or endpoints, enhanced, so a form
  works before the script loads.
- Translations are one file per area and language: every card adds words, and
  one big file is where parallel cards collide.
- The project's MCP settings hold Svelte's own server (`svelte`):
  `list-sections` and `get-documentation` before using a part of Svelte or
  SvelteKit, `svelte-autofixer` on every component written or changed.

## How we test

- **Vitest** for logic and load functions; **Testing Library** where a
  component holds behaviour.
- **Playwright** click-throughs against the running app, on a database of their
  own. Few of them: for a journey that must always work, or for what only a
  browser shows. How a page looks is checked by eye; no screenshot tests.
- **`verify` runs the click-throughs** of the journeys that must always work
  and those the card changed; the whole suite when a change touches what every
  click-through stands on (the Playwright config, the dependencies, the shared
  setup). While there are only a handful, that is all of them; after that, a
  small script picks them from `git diff` against the merge base with main.
  Chromium only.
- **Who may see what is a test:** every load function, action and endpoint
  that gives out or changes people's data is tried as a member who may not.
- **Where people's data goes is a test,** when the product has a security
  policy and a privacy text: every outside address the policy allows is named
  in the privacy text.

## What Kobble needs

- `product.json` names the commands: `start`, `verify` (every check) and, for
  a slow suite, `recheck`: `verify`'s checks with only the tests that failed
  last time, a plain `--last-failed` call.
