# How a SvelteKit web app is built

The usual way for a web app made with SvelteKit, Svelte 5 and TypeScript. A
product may do something its own way: then its own rule, written in its
blueprint, wins over this one.

## The libraries

One library per job. Use the one named here. A job this table does not
have is never written by hand: take what the platform gives first, then a
widely used, maintained library, and add its row, with why, in the same
change: in this kit when other products would need it too, in the
product's blueprint (`## Libraries`, the same table) when only it does. Code
of your own is allowed only as a row that says why no library fits. Every
package in the product's `dependencies` is named in one of the two tables;
the core's checks refuse one that is not.

| Job                               | Library                                                                                             | Why                                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Screens, pages, data and forms    | **SvelteKit** with **Svelte 5** (runes) and **TypeScript**, on **Vite** (`@sveltejs/kit`, `svelte`) | its own routing, load functions and form actions                                       |
| Components and styling            | **shadcn-svelte** on **Tailwind** (`bits-ui`, `tailwind-variants`, `clsx`, `tailwind-merge`)        | accessible pieces, styled with the product's tokens                                    |
| Icons                             | **Lucide** (`@lucide/svelte`)                                                                       | shadcn-svelte's own icons                                                              |
| Checking data from outside        | **zod** (`zod`)                                                                                     | one schema is both the check and the type                                              |
| Larger forms                      | **Superforms** (`sveltekit-superforms`)                                                             | form actions with zod, errors at their fields                                          |
| Texts and languages               | **Paraglide** (`@inlang/paraglide-js`)                                                              | SvelteKit's own add-on (`sv add paraglide`): typed messages, only the ones a page uses |
| Dates, numbers, money and sorting | the browser's **Intl**                                                                              | the platform has it                                                                    |
| Tests                             | **Vitest**, **Testing Library**, **Playwright** (development only)                                  | see How we test                                                                        |

## The folder layout

SvelteKit's own: routes by folder, shared code in the library folder.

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

Decide where a file goes by what it is and who uses it: a page's own pieces
next to its route, what several pages share in the library folder, and what
must never reach the browser in its server folder.

## Svelte's MCP server

The factory adds Svelte's own MCP server to the project (`svelte` in the
project's MCP settings). Use it:

1. **list-sections** first, to find the parts of the Svelte and SvelteKit
   documentation that matter for the task;
2. **get-documentation** for each of them, before writing code that uses
   them;
3. **svelte-autofixer** on every Svelte component you write or change, again
   until it reports no issues and no suggestions.

## The rules and why

- **Data comes from load functions,** so every page renders on the server
  and loads once: in the page's load (or the server load, for secrets and
  the database), with the fetch SvelteKit gives it. Never fetch at the top
  of a component while the server renders it.
- **Changes go through form actions or endpoints,** with the enhance action
  so a form works before and after the script loads; the page's data is
  then loaded again by itself.
- **Secrets stay on the server:** private settings only from SvelteKit's
  private environment modules, used only in server files.
- **Runes for state:** $state for what changes, $derived for what follows
  from it, $props for what comes in; $effect only to talk to the world
  outside (a chart library, the browser's storage), never to compute a value.
- **One component per file;** presentation pieces hold no product rules.
- **Style with Tailwind classes on the element;** the theme file holds only
  fonts, tokens and global rules in the base layer.
- **No text written into a screen** when the app has translations: every word
  a person reads is a key in the translation files.
- **Translations in one file per area of the app and language**
  (`locales/en/orders.json`, `locales/en/settings.json`), loaded together:
  every card adds words, and one big file per language is where parallel
  cards collide.

## The checks

All in the product's verify command; tighten them freely, loosen one only
with the owner's agreement. Inline lint-disabling comments are refused.

| Check                           | What it stops                                      |
| ------------------------------- | -------------------------------------------------- |
| svelte-check, TypeScript strict | type errors in components and routes, unused names |
| ESLint with the Svelte plugin   | bug patterns, inaccessible markup, misused runes   |
| Prettier with the Svelte plugin | formatting arguments                               |
| coverage floor (Vitest)         | code that loses its tests                          |

## How we test

- **Vitest** for logic and load functions; **Testing Library** for Svelte
  components where a component holds behaviour.
- **Playwright** click-throughs against the running app for whole journeys,
  on a database of their own: what a person makes, changes or finds. How a
  page looks, its animations and pages that only show things are checked by
  eye in the run, not by a click-through, and no test takes screenshots.
- **Few click-throughs, and only the ones a change needs.** A click-through
  is for a core journey or for what only a browser shows (keyboard, focus,
  dragging, a layout that must not move); wording, formatting, rules and what
  the server keeps are unit or server tests. Once a product has more than a
  handful, `verify` runs the core journeys and the click-through files the
  change adds or edits since it left main, and the whole suite only when the
  change touches what every click-through stands on (the Playwright config,
  the package's dependencies, the shared setup and helpers) or when asked
  (one small script picks them from `git diff` against the merge base with
  main). Without this, a suite of a few hundred click-throughs costs every
  card a quarter of an hour.
- **One browser**: click-throughs run in Chromium only, in `verify` and
  everywhere the factory runs them. No other browser or device project is
  added to `verify`; a team that wants one runs it on purpose, by its own
  script, outside the factory's checks.
- A **`recheck` script** runs the checks of `verify` again with only the
  tests that failed last time (Playwright's `--last-failed`): the factory
  runs it after a red round instead of the whole suite. Keep it a plain
  `--last-failed` call: when the saved list is empty (an earlier run passed
  everything) the tool says "No tests found", and the factory then runs
  `verify` in full by itself, so the script needs no check of its own for it.
