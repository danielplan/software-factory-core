# A card's run counts only the sessions that worked on that card

Card [#259](https://github.com/danielplan/software-factory-core/issues/259).

## Plan

A session counts for a run only if it began after the run began, on the
card's branch as written on its first branch-naming line; one naming no
branch goes by the time it began. See the card's agreed plan.

## Done

- `sessionsOf` (`packages/server/src/extensions/retrospectives/traces.ts`)
  goes by when a session began (first line's time, else the file's time),
  not when it was last saved, and no longer has room before the run's start.
  The branch is the first one a line names, not any.
- Test: the card before it, ending just before the run (one naming no
  branch, one that switched to this card's branch later) is not counted.
- Docs: `docs/reference/features/retrospectives.md`.

## Decisions

- No room before the run's start: the builder opens the run before it starts
  any session. The room after the end stays.
- No migration: nothing a company has to do.

## Refactor review

Reviewed `sessionsOf` against its one caller (`Retrospectives.digestOf`), the
doc page and the tests. The function is short and has one job; the only
caller passes the same arguments as before, so no change was needed in code.
Tests already sit in their own file. No worthwhile refactor; nothing changed.

## Later

- `packages/server/test/builder-lanes.test.ts:212` has a lint error
  (`no-unnecessary-condition`) from an earlier commit, not part of this card.
