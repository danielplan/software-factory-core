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
  prototype's first read of the world, and Doodle makes only the general states the change handles
  (`offer`), looks at each one against the everyday one, and drops a look-alike
  (`drop_state`). Since card 671 the frame offers a situation only when Doodle names it
  (`dataOffered` in `state-row.ts`), whatever the page reads
  ([decision 0095](../../decisions/0095-a-situation-is-offered-only-when-the-page-shows-it.md),
  [card 624](../../../factory/runs/issue-624-situation-switch-changes-the-page.md)).
- **The state row on a demo prototype shows once something has read the
  world.** In the demo, X-1 has two prototypes and none fetches the world, so
  the row is hidden. One `curl` of `/api/kobble/world/X-1` stands in for a
  running prototype: after a reload of `/explorations/X-1` the row shows the
  situations, and a click moves the world (`current` and `switches` in
  `/api/kobble/exploration?id=X-1`). The page's dev server took a port of the
  copy's own with `vite --port <port>` although its config says 4301
  (`strictPort`), with `KOBBLE_API_PORT` set to the copy's server. Not tried
  this way: a page that reads `?state=`, since no demo prototype runs; say so
  in the run ([card 624](../../../factory/runs/issue-624-situation-switch-changes-the-page.md)).
- **A state is a moment of the feature, not a set of data.** Three cards
  improved the switch between sets of made-up data and the team still saw the
  same page with other rows (a dark-mode button offered "Busy week"). The
  frame now lists moments Doodle names, each an address in the running
  prototype; sets of data show only when Doodle names them, also for a project
  with `prototype.situations`. Keep: a state that opens a screen goes in
  `moments`; never widen what `dataOffered` in `state-row.ts` offers without
  Doodle naming it
  ([decision 0102](../../decisions/0102-a-prototypes-states-are-the-moments-of-the-feature.md),
  [card 671](../../../factory/runs/issue-671-prototype-states-are-moments.md)).
- **A moment that shows a list carries its data.** A moment opened with
  whatever data the last pick had left: "Orders page" showed the idea's late
  orders at first and one plain order after "An everyday evening". A moment
  now holds `data` (the data set it was made with); the frame brings it back
  when picked and the factory's check opens each moment, and the first again,
  with its own. Keep: anything that opens a moment (the frame, the check, a
  new way in) goes through `dataBroughtBy` / `moment-data.ts`, so the same
  moment is the same moment after any pick in between.
- **The guide alone did not make Doodle list the states.** On 16 Dec the guide
  named X-21's six moments and Doodle still set two, and called the prototype
  ready after opening one state. What held it: the factory opens every state
  itself and sends Doodle back with what it found (`states-held.ts`), so a rule
  Doodle must keep is checked in code, not only written in a guide. A turn
  that makes a prototype now takes 6 to 8 minutes, the check inside it, and
  the frame shows "Doodle is changing it" until a reload. To try it in a copy,
  use a product that declares `realAi`: start two explorations (one idea with
  several screens, one that is not an example in the guide), wait for the
  turn to end, then click each entry
  ([card 671](../../../factory/runs/issue-671-prototype-states-are-moments.md)).
- **Trying the page on a made-up project from a copy.** Start the factory
  with `--headless` only: without it the hub lists the owner's projects. The
  dev page (`vite --port <copy's port>`, `KOBBLE_API_PORT` the server's)
  loops on `/api/projects` (404 headless) until the browser answers it with
  the project id the page asks for (`project=acme-2`); even then the board
  re-renders often, so look at a card the moment its opacity is 1. A project
  made under `factory/scratch` inside the repo makes prototype copies of the
  repo itself and branches `proto/X-…` in the shared repository: do not start
  a prototype there.
- **A switch moved into a shared function read the key too early.** Doodle's
  `situation` action and the frame's route now share `switchSituation`; it
  first asked for the prototype's key, which only a project's own demo needs,
  so a switch on the exploration's shared world was refused (409 "Say which
  key."). Only `situation-switch.test.ts` showed it, after main was brought
  in. Keep: the key is a function read in the own-demo branch only; when a
  branch-only argument moves into a shared function, pass it lazily and run
  the tests near the moved code
  ([card 671](../../../factory/runs/issue-671-prototype-states-are-moments.md)).
- **A dashboard module a test loads imports its neighbours with `.ts`**
  (`state-row.ts` → `situation-view.ts`), or node cannot find it.
