# The page's conventions

[Knowledge base](../../index.md) · [Reference](../index.md) · [Conventions](index.md)

**Type:** Reference · Answers: how is code written in Kobble's page, and where are its rules?

The page (`packages/dashboard/`) is a React web app. It follows the React web
app kit's rules like any product a factory makes
(`packages/kits/rules/react-web-app/`, or `npx software-factory rules dashboard`).
Its [blueprint](../../../packages/dashboard/BLUEPRINT.md) is the source for its
promises, folders, extra libraries and what still differs from the kit.

## Where code goes

| The code is…                                                    | It goes in…                                                    |
| --------------------------------------------------------------- | -------------------------------------------------------------- |
| one core area's screens and logic                               | `packages/dashboard/src/features/<area>/`                      |
| one extension's screens and logic, and its module (`index.tsx`) | `packages/dashboard/src/extensions/<id>/`                      |
| talking to the server                                           | `packages/dashboard/src/api/`                                  |
| a piece several areas share                                     | `packages/dashboard/src/components/`                           |
| shadcn's pieces, as generated                                   | `packages/dashboard/src/components/ui/`                        |
| the shell and its pieces (sidebar, page head, Sprocket's bar)   | `packages/dashboard/src/components/layout/`                    |
| a general hook, or logic without screens                        | `packages/dashboard/src/hooks/`, `packages/dashboard/src/lib/` |
| a word on a screen                                              | `packages/dashboard/src/i18n/locales/<language>/`              |
| putting the areas together: routes, the installed extensions    | `packages/dashboard/src/app/`                                  |

## Rules

- **One way:** shared folders → features and extensions → app. A feature
  never imports another; an extension never imports another extension or a
  core feature, and the core never imports an extension: each extension
  plugs in through its module (`src/lib/page-module.ts`), and only `app/`
  imports the extensions, mounting the installed ones. What two share moves
  to a shared folder. Checked by `npm run check:borders:dashboard`
  (`packages/dashboard/.dependency-cruiser.cjs`).
- **Every word in three languages**, through i18next (`useTranslation()`): see
  [languages](../languages.md).
- **A label that carries a number sets it apart by space and weight, never
  by a dot.** The chip reads "Refactor 4 min": the words in the chip's
  weight, the count lighter, a space between (`chip.parts`, `status-sign.tsx`).
  No "·" between words in a label or sentence; use a space, a lighter weight
  or a sentence. A test walks every sign state in every language for it
  (`sign-look.test.ts`; the Daniel's-words card is
  [638](../../../factory/runs/issue-638-building-card-shows-its-step.md)).
- **Data from the server:** read through TanStack Query (`src/api/query.ts`,
  `useRead(path, schema)`), each answer checked with its zod schema in
  `src/api/schemas/`, whose inferred type the page uses; each schema is
  bound to the server's own type (`satisfies z.ZodType<…>`), so drift fails
  the type check. The state's stream (`src/api/live.ts`) refreshes the
  reads when Kobble's files change, or only the ones a `kobble-changed`
  event's label names (`src/api/read-labels.ts`; no label, or one not in
  the table, reads all); a failed read shows as a problem, never as an
  empty list. A read whose address changes on each refresh (the Factory
  board's `?read=`) passes `{ keep: true }`: the last answer stays while the
  next comes in (`keepPreviousData`) and when it fails (`stale`, for a quiet
  note), and what did not change keeps its object, so a `memo`ized part
  does not draw again.
- **A line that changes often has a query of its own.** What a running
  card's builder is doing (its latest step and last steps) is not in the
  state's query: the stream sends it as an `activity` event, and it is kept
  under `["activity", number]` (`src/api/activity.ts`, `useActivity`). Only
  what shows those steps reads it, so the board and the other pages do not
  draw again for each line; the server sends the whole state only when
  something else changed (`packages/server/src/app/activity.ts`). A trace
  that is a rolling window keeps each row under a key of its own, so a new
  step adds a row at the end and nothing else moves (`src/lib/trace-rows.ts`).
- **Addresses:** each page has a normal address (`/explorations/X-1`), routed by
  React Router's browser history in `src/app/router.tsx`; typing, pasting,
  reload, back and forward all land on it. The server sends the page for any
  address that is not `/api` or a file (`sendFile` in `server/src/app/server.ts`),
  and the page decides whether it knows the address (`placeOf`, `placeShown`
  in `src/lib/routes.ts`). A link is a `<Link to="/<page>">` (a link in
  Markdown text that starts with `/` is one too), a move after something is
  done is `useNavigate()`; the address is never written by hand (lint fails on
  `location.hash =` and `href="#…"`). An address the server sends
  (`/explorations/X-1`) is used as it is. An address no page knows, the page of an
  extension that is removed, or a known page whose thing is gone (the server
  answers 404 with `NotFound`, `missing` in `useRead`) shows the no-page
  screen (`components/layout/no-page.tsx`) with Go to Home. An old address
  with a # (`/#/explore/X-1`) is not forwarded: the browser asks for `/` and
  Home opens.
- **The look:** the variables and pieces in [the design system](../design-system.md);
  every button has an icon; every state holds.
- **One library per job,** the one the kit's table or the blueprint names;
  `packages/kits/test/libraries.test.ts` fails on a package neither names.

## Chat replies

When a question takes an answer in the chat composer, keep the reply
instruction on the open message. Hide it once answered and keep the question
and answer readable after reopening. The
[Expert question](../features/expert-asks.md#the-journey) is the example to
copy.

## Tests

The page's logic is tested with node's test runner in
`packages/dashboard/test/`. Component tests and click-throughs are not there
yet; the blueprint lists it.

## Lessons

The React web app kit's lessons (`packages/kits/rules/react-web-app/lessons.md`),
and [lessons from working on the core](../lessons/working-on-the-core.md).
