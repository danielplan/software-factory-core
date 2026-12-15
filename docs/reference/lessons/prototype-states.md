# Lessons: the states of a prototype

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps came with giving every prototype its states from made-up data?

- **A state that shows the same as an earlier one is left out.** A first visit
  with everything growing is the same as empty, and a world with no rows has
  one state for empty, busy, long and old alike: a row of buttons that do
  nothing looks broken. `generalStates` compares each state's tables and flags
  with the ones before. Keep: a new general state goes in `DEFINITIONS`, and
  the dedupe covers it
  ([card 580](../../../factory/runs/issue-580-prototypes-show-states-with-data.md)).
- **A failing or slow state only shows if the screens start from loading.**
  The web starter refreshed with `invalidateQueries`, which keeps the data on
  screen while it loads again, so a slow state never showed its loading
  screen. Another state now calls `resetQueries`; a change inside one state
  only invalidates. Keep: the kit's refresh says which one it is.
- **A page of Doodle's guide has a word count a test holds.**
  `exploration-prototype.md` may not grow (`exploration-guide.test.ts`): put
  new words on `exploration-world.md`.
- **Installing a starter's packages leaves a folder a test refuses.** The
  starters carry no `node_modules` (`starters.test.ts`); delete it after
  running a starter's own tests.
- **A copied skill and its source drift apart.** `installSkills` also
  rewrote `resolve-conflicts` copies that main had not synced; restore what
  the card did not touch before committing.
