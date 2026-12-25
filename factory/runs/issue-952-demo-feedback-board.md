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

## Feature check

### Journeys

1. **A wish from Send feedback** (demo). Send feedback, "I wish Kobble
   could…", a title, one answer, Send. The window showed "as @trial", then #1
   followed as "Sent"; its link is `#trial-board/1` and opens the demo itself.
   ![the wish](issue-952-check-wish-sent.png)
2. **A bug through Sprocket, real AI.** Ask a question, "send a bug … now".
   Sprocket answered "Sent: … as post #2". ![Sprocket](issue-952-check-sprocket.png)
3. **The builder's own report, real builder.** A made-up card (#913 in the
   demo) told to end with a Kobble problem; #48 and #49 moved to Backlog
   first. The card kept `"sent":"#trial-board/3"`; the made-up board holds #3.
   The builder was switched off again.
4. **Retrospectives:** not installed in the demo; `trial-board.test.ts`.
5. The real repository's issues afterwards, signed out: newest #996, a card of
   the team's; none of the three trial titles.

### Fixed while checking

- A prototype of a Kobble made before the made-up board still reached the real
  one. `kobble-prototype.mjs` now gives such a copy a `GH_TOKEN` that cannot
  work. Tested with a stand-in old copy (`trial-board.test.ts`); no real old
  copy was started, so that `gh` refuses with it rests on gh's documented
  order (`GH_TOKEN` before the stored sign-in).

### Later

- In Sprocket's window a followed post with a long title runs past the right
  edge (also before this card).
