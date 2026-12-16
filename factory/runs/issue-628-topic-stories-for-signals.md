# Card #628: Topic stories for Signals

Card: https://github.com/danielplan/software-factory-core/issues/628

Prototype: `proto/X-36-a` (`topic-stories.tsx`, `sieve-view.tsx`, `source-chips.tsx`).

## Plan and checks

Built on today's Sieve (`sorter.ts`, `sort.ts`): a "signal" of the card is today's
sorted thing (`SortGroup`), its evidence is today's `KobbleSignal`s (words, source,
place never rewritten). Nothing new in the store besides three fields on a thing.

1. Core `sort-schemas.ts`: a thing gets `topic` (a name, none = "Not sorted yet"),
   `about` (short description) and `detail` (longer free text), all with defaults, so
   an older `.sorting.json` reads as before with every thing in "Not sorted yet"
   (this is the card's migration: nothing for a company to do by hand, so none in
   `upgrade/migrations.ts`).
2. Server filing (`sort.ts`, guide `sorter.md`): Sieve files each new quote into an
   existing thing (`joins`) or a new one, and a new thing into an existing topic or a
   new one (`topic`). The kind follows the type: only a bug is handed off.
3. Server describing (`describe.ts`, guide `describe-signal.md`): after filing, one
   Claude call per touched thing (new, or with new quotes) writes its title, short
   description, longer description and type from all its evidence. Untouched things
   are not rewritten. A call that fails keeps the words there were.
4. Dashboard: the page shows signals in folding topic groups (`topic-stories.tsx`),
   one row per signal: round type icon, title, short description, Explore, Hand off
   (bugs only), Dismiss; opened: the longer description then "What we heard" with
   each quote's source icon, kind (User words, Team note, Test finding, App event)
   and where. "Add interviews or notes" at the right end of the title line, and one
   grey "Hand off N bugs" left of it when two or more.
5. Removed: the two groups Ready to hand off / To explore, the card's ⋯ menu (moving a
   thing to another kind: the type decides) and the plan lines in an opened thing.

Checks: server `sort.test.ts` (filing, topics, derived kind, describing only touched
things, failing describe keeps words, older file reads in Not sorted yet); dashboard
unit tests for topic groups, voice kinds and the bug count; states of the page looked
at in the browser.

## Reach

- `.sorting.json` is read by the Signals page, the Home block (counts), hand-off and
  exploration (`actions.ts` uses `group.why`) — `why` stays.
- Words in en/it/de `signals.json`.
- Docs: `docs/reference/features/sieve.md`, `sieve-rows.md`, the guides.

## Decisions

- Kind follows type (`bug` = hand off), so the ⋯ menu and `group/move` are gone.
  Dismiss and Sieve's proposals (merge, split, rename) stay as they were.
- Bolt's plan for a bug is still made before it is shown (an existing cost, not a
  new service); a bug with no plan can still be handed off (the card has no plan).
- The card's "migration" is the schema's defaults: a thing from before reads in
  "Not sorted yet", nothing for a company to do, so no `migrations.ts` entry.

## Result

Built and looked at: topics, rows, opened rows, Hand off N bugs, phone width, long
values, a real Go through them on the demo's seven signals (a backlog idea and a
usage event joined into one signal; types, topics and words written by Claude),
Hand off 2 bugs (both leave). Screenshots: `issue-628-*.png`.
Not looked at: slow load, the Board gallery (no board card changed), a long
interview run.

## Refactor

Reviewed the diff against its callers: the server filing and describing path, the
dashboard rows and the hand-off button. Boundary checks: `check:borders:dashboard`
clean; `check:borders:server` shows 5 violations in `environment/open.ts` and
`check.ts`, files this card did not touch. Only the two header comments of `sort.ts`
and `sorter.ts` were out of date (they still told of the menu and of "what to do with
each thing"); fixed. No behaviour changed.

Later: `SortGroup.kind` and `moved` are now derived from `type` / only set by
proposals; removing them needs a read-compatible schema step of their own.
