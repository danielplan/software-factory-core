# The factory page stays still while cards build (card #450)

## Request

[Card #450](https://github.com/danielplan/software-factory-core/issues/450),
agreed plan on the card. While cards build, the stream (`/api/events`) sent the
whole factory state (about 117 KB) every 4 to 5 seconds, and every component
that reads the state drew again. Now only the running card's line changes.

## Plan and checks

- **Server.** `BoardWork.begin`'s line callback no longer calls `onChange()`;
  it calls `onActivity(addStep(running, line))` (`builder/running.ts`), which
  reaches the stream through `Host.activity` (`plugs/extension.ts`, `app/host.ts`,
  `app/assemble.ts`, `ConnectedWork`'s `onActivity`) and is written to the page's
  watchers as `event: activity` with `{ number, activity, steps }`
  (`app/activity.ts`, `activityTo`). `state()` still carries them.
- **State only on a real change.** `changed()` goes through `whenStateChanges`
  (`app/activity.ts`): it compares the state's text with the jobs' lines left
  out (`withoutActivity`) to the last one sent; the same sends nothing. The
  app API's stream (`AppEvents`) is unchanged: its card events do not depend on
  steps, and it is no longer looked at for a state that did not change.
- **Page.** `api/activity.ts`: `takeActivity` (an `activity` event into the
  query `["activity", number]`, checked with `schemas/activity.ts`),
  `seedActivity` (each state, from the stream or a read, sets the lines of the
  cards being built and empties the others, so the store is never older than
  the state), `useActivity`. `live.ts` listens for `activity`. `History` (the
  card panel) reads it, falling back to the board's trace.
- **Trace.** `lib/trace-rows.ts` keeps a key per row for a rolling window
  (`shiftOf`); `AgentTrace` shows a new step with `motion-safe:animate-rise`
  and fades the dropped one (a transition from `starting:opacity-100` to 0, as `index.css` may not
  grow; hidden at
  once under reduced motion).
- Checks: `builder-activity.test.ts` (a build's lines cause no `onChange`, and
  each is an activity of its card), `activity-stream.test.ts` (an `activity`
  event and an unchanged state sent once, over a real stream; states that differ
  only in the lines read the same), `activity.test.ts` (dashboard: an activity
  event reaches the card's reader and tells no reader of the state; seeding),
  `trace-rows.test.ts`.

## Decisions the plan did not settle

- **No render-count test.** The plan asked for Vitest and Testing Library "as
  the page's other tests", but the page's tests are plain `node:test` files with
  no DOM, and adding a DOM test setup is a new set of packages (a decision for
  the owner, and the libraries table). Instead `activity.test.ts` shows at the
  cache the page's components read from: an activity event notifies a reader of
  the card's line and no reader of the state's query, which is exactly what
  makes a component draw. How the page then draws is not measured.
- **Where the line is read.** The Building card on the board shows only a
  "Building" mark (the string of its line is used as a yes or no), so the
  readers of the steps are the card panel's History only; the board's cards
  take nothing new and are not told.
- **Setup mode and the coach's steps.** `activity` is sent for any job's
  card (the planning lane's too); the state's `coach.steps` is no longer
  re-sent for each line, and nothing in the page reads it.
- **The reconnect and the reload** (`onopen`, the `page` event) are out of
  scope as the card says.

## What a company has to do

Nothing: the page and the server come together in one release. No file a
company writes changed; no migration. For the release notes: the page no
longer flickers while cards build.

## Later

- Reading `/api/state` after a reconnect still invalidates and reloads
  Kobble's data (out of scope here).
- The factory page's board data (`/api/kobble/factory`) is read again only when
  the board is read, so its `trace` for a card is as old as that; the panel
  shows the live one from the stream.

## Knowledge base

New page `docs/reference/features/live-steps.md` (not added to `factory.md`,
which is over its size limit and may not grow); the convention is in
`docs/reference/conventions/page.md`; `app-api.md` says the app stream does not
carry the lines; the dashboard's `BLUEPRINT.md` names `activity.ts`.

## Result

Server and page are built as planned; the checks above pass, with `tsc`
(server and dashboard), eslint on the changed folders, the dependency
borders, knip and the docs check. The dashboard builds (`vite build`) with
the `starting:` utility in its css.

Not done: the by-hand minute with two builds running (`curl -N /api/events`
shows `activity` events and no `data:` messages), and a look at the fade and
the rise in a browser: no build runs in this copy. The numbers of the card
(13 state events a minute, 117 KB each) are not measured again here.

Suggestion for the core: none.

## Refactor review

Reviewed the whole diff against its callers: the line callback in
`BoardWork.begin` through `Host.activity` to the stream, the state's compare
(`whenStateChanges`) and what it skips (the app API's `look`, which compares
work itself), `seedActivity` on each state and read, `useActivity` in the
card panel, and `AgentTrace`'s rows. No defect found and no change made:
each piece has one job, the page's cache is the library the kit names for
live data (no home-made store), the small helpers (`quiet`, `activityOf`,
`addStep`) stay local, and no file grew past its limit (the pages and
`index.css` that could not grow were left alone). Not inspected: how the page
draws in a browser (no render test, see above).
