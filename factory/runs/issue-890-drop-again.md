# Doodle can drop an exploration when you say so (again)

Card: [#890](https://github.com/danielplan/software-factory-core/issues/890)

## Plan and checks

As on the card: bring back the work of
[card 878](issue-878-drop-an-exploration.md), taken back out because main
failed after it, so that main passes. Checks: its tests, the Expert's test
that failed on main, and one run with the real Doodle.

## Reach

As in card 878's run file.

## Built

- The revert `ee6a068e` reverted; two lesson pages clashed and keep both sides.
- Why main failed: the test asks `localhost`, and a stranger on `::1` with the
  same port number answered (406). Cards 852 and 939 made the tests try IPv4
  first, after that merge, so no code here changes for it. Tried with two small
  servers on one port: IPv6 first got 406, IPv4 first the right answer. What
  the stranger was on that run was not seen.

## Tried

Type check, lint and the docs checks pass. The Doodle, Expert, chat,
exploration, prototype and hand-off tests pass (4 Expert tests are skipped by
`ASKS_ABOUT_BUSINESS`). The full verify is the factory's.

Refactor: reviewed the callers of `removeAll` and `dropExploration`, and how
words sent by a tap (card 877, merged after card 878) reach `drop`: they are
the team's message with the picked label in it, so the tool accepts them (read
in the code, not tried live). Unused code, copy-paste, border and format checks
pass; no change. Later: `prototypes/mode.ts` (397 lines),
`explorations/prototypes.ts` (395) and `actions.ts` (391) are close to the
limit.

Real Doodle on the demo's X-2: dropped on the team's words, gone from "Being
explored" (`issue-890-after-drop.png`). Before the copy's server was restarted
it had no drop tool yet.
