# Card #952: trying a feature in the demo filed real issues

Card: https://github.com/danielplan/software-factory-core/issues/952
(agreed plan on the card, by danielplan, 2026-12-25).

## Plan and checks

- A Kobble that runs only to be tried keeps its feedback board on this
  computer; a normal factory is unchanged.
- Checks: tests for the four ways of sending, the board unreadable or
  unwritable, the normal factory, and the demo and prototype starts; then a
  send from the running demo's page and one through Sprocket, and a read of
  the real repository's newest issues.

## Reach

- `kobbleHome` (`code-host.ts`) builds every feedback board: the routes (page
  and Sprocket), the builder's `toKobble`, retrospectives. Updates also use
  it, only to read releases: unchanged.
- Who starts a trial: `kobble-demo-server.mjs`, `kobble-prototype.mjs`; the
  copy settings of the builder, Try it and idea copies say it too, for a
  Kobble started there by hand.

## Built

- `feedback/trial-board.ts`: the made-up board
  (`factory/settings/trial-board.json`), switched on by `KOBBLE_TRIAL`.
- "Use the This computer board, if it fits": it did not. Its records are the
  demo's cards, so every post would become a card there (and a signal from
  the backlog), and cards have no 👍.
- The plan's "Feedback page" is Sprocket's window: there is no other page.

## Checked

- `trial-board.test.ts` and the tests of the files touched; type check, lint,
  format, borders, unused code, docs checks.
- In the running demo: a bug sent from Send feedback (#1, "as @trial") and one
  Sprocket sent with the real AI (#2); both in `GET /api/feedback`, links
  `#trial-board/<n>`.
- The real repository's newest issues afterwards: the newest was #992, made at
  13:47:59 UTC, before the first send (13:51:45 UTC).

## Later

- Connecting GitHub or Jira by hand inside a demo would still use real
  sign-ins.
