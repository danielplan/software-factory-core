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
- **A switch that changes nothing on the page is worse than none.** Every
  prototype offered seven situations, but the world's states reach a page only
  when it reads the world (`FACTORY_WORLD_URL`) or `?state=`; Kobble's own
  pages did neither, and the buttons did nothing. The factory now notes a
  prototype's first read of the world, offers only the situations the page
  shows, and Doodle makes only the general states the change handles
  (`offer`), looks at each one against the everyday one, and drops a look-alike
  (`drop_state`). Keep: a new way a page can show a situation is added to
  `offered` in `situation-view.ts`, or the switch hides it
  ([decision 0095](../../decisions/0095-a-situation-is-offered-only-when-the-page-shows-it.md),
  [card 624](../../../factory/runs/issue-624-situation-switch-changes-the-page.md)).
- **The state row on a demo prototype shows once something has read the
  world.** In the demo, X-1 has two prototypes and none fetches the world, so
  the row is hidden. One `curl` of `/api/kobble/world/X-1` stands in for a
  running prototype: after a reload of `/explore/X-1` the row shows the
  situations, and a click moves the world (`current` and `switches` in
  `/api/kobble/exploration?id=X-1`). The page's dev server took a port of the
  copy's own with `vite --port <port>` although its config says 4301
  (`strictPort`), with `KOBBLE_API_PORT` set to the copy's server. Not tried
  this way: a page that reads `?state=`, since no demo prototype runs; say so
  in the run ([card 624](../../../factory/runs/issue-624-situation-switch-changes-the-page.md)).
