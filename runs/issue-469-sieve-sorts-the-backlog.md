# Sieve sorts the Backlog: open issues become signals (card #469)

## Request

[Card #469](https://github.com/danielplan/software-factory-core/issues/469),
agreed plan on the card. Open issues in the board's Backlog (and issues in no
column) become signals from a new source `backlog`, so Sieve sorts them with
the live app's signals, tests and the feedback board. Stuck cards and cards of
an unfinished hand-off are not signals. The Backlog list in Explorations goes.

## Plan and checks

- Core: signal source `backlog`, a signal's `issue` (number, title, address),
  Done kind `moved` ("Moved into #N"); the sorting schemas moved to
  `packages/core/src/kobble/sort-schemas.ts` (schemas.ts was past the size limit).
- Server (`extensions/signals/`): `backlog.ts` keeps the signals in step with
  the board (the `work` plug's `ideas()` and view): each issue once, a signal
  leaves when its issue leaves Backlog; Sieve's actions work on issues
  (Hand off moves the issue itself, several issues: the oldest is the card and
  the others are closed with "Moved into #N"; Add to #N; Explore links the
  issue; Dismiss closes with "Dismissed by Sieve: <why>").
- Explorations: `fromBoard` and its list go; `ideas.take` takes an `issue`.
- Dashboard: signal row "Backlog · #N" with the issue's title, text and link;
  Done rows; words in English, Italian and German.
- Docs: signals.md, factory.md, explorations.md, a decision record; Sieve's guide.
- Checks: unit tests in `packages/server/test/backlog-signals.test.ts` (and
  `sort.test.ts`): issues become signals once and leave when moved or closed;
  stuck cards are not; Hand off moves the same issue; several issues, oldest
  kept, others closed with "Moved into #N"; Dismiss closes with the line.
  On screen: Kobble's own factory (:4330) is not reachable from this copy; a
  made-up board is looked at instead.

## Decisions the plan did not settle

- A closed issue leaves as dismissed; an issue still open but no longer in
  Backlog leaves as fixed (`#N`). An issue the board no longer lists at all
  is left alone (a board read that failed must never wipe the signals).
- The issue's words are its title, then its text (HTML comments taken out,
  cut at 2000 letters); its type comes from its "type:" label (bug, else
  request for a feature or improvement, else idea).
- An issue an exploration is linked to (issue, work or part cards) is not a
  signal: it is explored already (as the Backlog list used to hide it).

## Handoff

Nothing built yet beyond the core records.
