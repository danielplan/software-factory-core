# Doodle can drop an exploration when you say so

Card: [#878](https://github.com/danielplan/software-factory-core/issues/878)

## Plan and checks

As on the card: a `drop` tool for Doodle that runs the Drop button's code, only
on the team's own words; a failed drop leaves the exploration open; a copy
whose prototype is off the board is stopped and removed too.

Checks: `packages/server/test/doodle-drop.test.ts`, and one run with the real
Doodle on the demo.

## Reach

- `dropExploration`: the Drop route and Doodle's tool.
- `removeAll`: also the hand-off (and settling a hand-off made on the board).
- Taking a prototype off the board (Doodle, the Expert, a person) now stops it.
- The page closes when the status turns Dropped, by Doodle too (as before).
- Step words in three languages, step icon, `docs/reference/features/dropping.md`.

## Built

- Cause of the 409 and the running copy: `release` stops the run after the board
  is saved, and stopping looked the prototype up on the board. Prototype mode now
  remembers the copy it brought each version up in.
- `finishTurn` finishes nothing for a dropped exploration, so a turn that built
  and then dropped does not make the copy again.

## Tried

Real Doodle on the demo's X-1: asked, tapped "Drop this exploration". Dropped,
prototype B stopped, conversation kept (`issue-878-conversation.png`). Its copy
was kept: the demo leaves `shop/node_modules/` untracked, so it counts as
changes.

## Refactor

Small tidy-ups, no new behaviour: the builds of a dropped exploration are let go
of in a function of their own (`letGo` in `finishing.ts`), and
`removeIdeaCopies` lost a doubled condition. Type check, lint and the Doodle,
prototype and exploration tests pass.

## Later

- `prototypes/mode.ts` and `explorations/prototypes.ts` are close to the 400
  line limit; the next card that adds to them splits them.
