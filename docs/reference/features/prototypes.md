# Prototypes and made-up worlds

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does Tinker make an exploration's prototype in the real app, with variants and states, how does the team compare and choose variants and go back to an earlier version, and what data does it run on?

## What it does

**Tinker**, Doodle's helper, builds an exploration's prototype in the real
app. Doodle starts it itself (`make_prototype`); there is no button.

- **One prototype per exploration**, on its branch `proto/X-<n>-<key>`, in
  its own copy of the code in `<project>-prototypes/`. A new prototype never
  takes a branch that is already there, here or on origin (one left by an
  earlier exploration of the same number, where explorations are not in
  git): it gets `-2`, `-3` … instead, and keeps that name.
- **Variants:** the options, four at most, each served outside the app at
  its own page address (`?variant=B`). Several only when there is a real choice
  with really different results; when a familiar, obvious way fits, the
  prototype has that one variant and the team can ask for another way. Each variant may show its **states**
  too (empty, loading, a problem, many items: `?state=<name>`).
- **Each variant is a card of its own** on the board while there are two
  or more to compare (`variant-node.tsx`, `variant-nodes.ts`): its letter
  and name, how it differs in a line, **its own screen** (that variant
  live, at its own address, while the prototype runs; its newest picture
  or a sketch until then), **Open** (that variant in a new tab), **On your
  phone** (that variant's own QR code) and **Choose this one**. Each card
  is dragged on its own and keeps where a person put it (`variantPlaces` on
  the board); until then the cards hang under the prototype's card, side by
  side, and the layout keeps room for them there. The arrow from the choice
  the variants answer leads into each variant's card. The **prototype's
  card** keeps what is the whole prototype's: its name, its current
  version and earlier versions, the made-up data shown on every variant's
  screen, how it runs, its last persona test. Nothing on the board
  switches between variants. Choosing keeps that variant as the
  prototype's baseline, as Doodle's `keep_variant` does: the other
  variants go from the board (their cards with them) and from the code, in
  one short Tinker run; the choice the variants answer is marked with it,
  and Doodle hears it with the team's next words. What was chosen over
  what stays as a note in the history. Choose is off while Tinker is on
  the prototype; chosen while a persona tests it, its code changes once
  the test is done. With one variant left the prototype's card shows its
  one screen again, and **Build this** comes back
  ([decision 0034](../../decisions/0034-variants-as-cards-of-their-own.md)).
- **Pictures of each version.** Once a version Tinker made runs, each of
  its variants is photographed in the background (Playwright, at a
  computer's width, as the usage log's pictures are), kept on this computer
  only in `kobble/explorations/<id>/looks/versions/` (not in git). A
  variant card shows its newest picture while the prototype is not
  running, a sketch with its letter until there is one; a teammate's computer, without the pictures, shows the
  sketch.
- Doodle asks for a change (`change_prototype`), another way
  (`another_way`) or, once the team picks one variant, new variants refining
  it (`dig_deeper`: as many as there are really different refinements, one
  is fine).
- **A short path.** Tinker reads the product's design system, keeps one
  conversation per prototype and adds the made-up data the change needs. A
  change is one run, and its size decides how long: a small one goes
  straight to the place and changes only what was asked, without clicking
  through or photographing it; a bigger one (a new screen or flow, several
  pages, data the prototype lacks) takes the time it needs, reads the code
  it needs and looks once at the result (`look_at_prototype`, one
  variant). Doodle hands it to Tinker in one line, with roughly how long:
  about 30 seconds for a small change, a few minutes for a new screen or
  flow. Time limits stay as they were.
  Once it is done, the factory checks that the prototype starts and its page
  answers, nothing more.
- **Tinker is a member of the exploration's chat.** It posts its own message
  when it starts, which stays live while it works (what it does now, a
  clock, the changes next in line) and turns into "Changed prototype B.
  It's on the board." with its last words and the time it took, or says
  plainly that it could not, or that it does not start. Doodle takes no
  turn for it: it hears what Tinker did with the team's next words, and
  what to change next is the team's call (`tinker-chat.ts`; the message
  and its job are kept in `conversation.md`).
- **The team keeps talking with Doodle while Tinker works.** A change
  asked meanwhile is next in line for that prototype: it starts by itself
  once Tinker is done, never as a second run on the same copy.
- The prototype runs while it is made and opens on the page the change is
  on. Once Tinker is done, a prototype that still runs and whose page
  answers is left as it is (its page reloaded as Tinker changed it); only
  one that stopped, crashed or does not answer is started again
  (`runsAt` in `looks.ts`), in the background, without anyone opening it.
- **The prototypes of open explorations stay ready**
  ([decision 0028](../../decisions/0028-prototypes-stay-ready.md),
  `keeper.ts`). One keeps running once it is made, changed or opened,
  while its exploration is open; opening one never stops another. It stops
  when the exploration is handed off, dropped or kept for later (its copy
  stays then), when nobody opened or changed it for a while (Settings ›
  Prototypes, "Stop an unused prototype after", 24 hours; 0 never), and
  with the factory. At most a few run at once (Settings › Prototypes,
  "Prototypes running at once", 3): when another starts, the one used
  longest ago stops, never one Tinker is at work on or a persona is
  testing. These settings are each computer's own
  (`settings/prototypes.env`). When the factory starts again, the open
  explorations' prototypes used most recently on this computer start again
  by themselves, within that number, in the background (when each was last
  used is kept beside its copy, `<copy>.used`). One that crashed after it
  had come up is started again by itself, once.
- **A start that fails says why.** The last 40 lines its start command
  printed are kept with the run, and the first line that says what went
  wrong (an error with its name, such as `PluginError: Failed to resolve
plugin …`, before the package manager's own lines) is its reason
  (`start-errors.ts`). The prototype's card says how it runs, plainly:
  **Starting…**, **Ready**, or **Doesn't start:** and the reason, with
  **Show more** (the lines it printed) and **Try again**; with the phone's
  QR code when there is a phone address. Doodle reads the prototypes that
  do not start, with their reason and last lines, at each turn, says what
  is wrong in plain words and offers to have Tinker fix it; Tinker, asked
  to change one that does not start, gets them too.
- Opening an exploration starts its prototype by itself (the agreed one,
  otherwise the newest) when none runs, only where the project names a
  prototype start command (`canRun` on the exploration's page); without one
  nothing is started by itself, and **Start** works as usual (below).
- **A project with no start command needs no setup.** While Tinker makes the
  first prototype it works out how to start the app, from its own reading of
  the project (its guide, `packages/skills/guides/prototype-start.md`), and
  the factory tries it in the prototype's copy: it must print
  `FACTORY_URL=…` and that address must answer. Only a start that came up is
  kept, straight away and for the whole team, in `factory.json` under
  `prototype.start`, marked `"by": "tinker"` (a start the team wrote has no
  mark and is never changed). A start that fails goes back to Tinker with
  what it printed, three tries in all. Logins, passwords and outside
  services are never the reason: Tinker makes them up. No person is asked
  for anything.
- Kobble's own start (`scripts/kobble-prototype.mjs`) clones the packages
  from the project's folder, then runs `npm install` in the copy whenever
  they were not installed from the copy's lock file yet: the project's
  checkout can be older than the prototype's copy, and the page would fail
  on a package only the copy needs.
- The prototype it was set up for carries one calm line, "Tinker set up how
  to start your app, for the whole team." (`startSetUp` on its board
  thing); later prototypes do not. When Tinker cannot get the app to start,
  the prototype shows a calm grey box with Tinker's reason in plain words
  and **Try again**, which runs the starting steps once more (Tinker works
  it out again). A kept start that stops coming up is noticed when the
  prototype starts, and Tinker works it out again, once.
- A version's copy starts from origin's base branch, or from this
  computer's own when the project has no origin yet (a new project, a demo
  copy).
- **A prototype starts on the newest main**: when the product's main moved
  on since its branch was cut, main is merged into the branch before the
  prototype starts or starts again, as the builder brings in main before
  its checks. It is a merge, never a rebase, so no version already shown
  changes its history; the merge is pushed like a version. While Tinker
  changes the prototype or a persona tests it, it waits in their line, on
  its own, and the prototype starts again on it once merged. A merge that
  clashes is given up: the prototype starts on its branch as it is, and
  Doodle hears in one line that main could not be brought in; that main is
  not tried again until it moves on. Both are in the usage log
  (`main-brought-in`, `main-not-brought-in`; `main-catch-up.ts`;
  [decision 0035](../../decisions/0035-prototypes-start-on-the-newest-main.md)).
- When a prototype cannot be made, Tinker's message says so in plain
  words, and Doodle hears why with the team's next words: it never says
  Tinker is still on it, and offers to make it again or hand off from the
  agreed picture.
- A restart of the factory while Tinker is at work does not lose the
  prototype: what Tinker was asked and its conversation are saved beside
  the copy as it starts, and when the factory starts again it picks Tinker
  up in the same copy and conversation, told to look at its uncommitted
  edits and carry on (`cut-off.ts`); what was asked of Tinker while a
  persona tested the prototype is kept on the board and made then too
  (`test-wait.ts`).
- **History.** Every version is kept with the prototype on the board (its
  `history`, oldest first, the newest 60): each Tinker run (a commit on its
  branch: when, what was asked, Tinker's own line), each choice of a variant
  over the others (a note, no commit), and each going back. A version keeps
  what the board said of the prototype then (its name, variants, page and
  states) and the version it was made on (`on`).
- **Versions on the board, left to right** (`version-trail.ts`,
  `version-boxes.tsx`): the prototype's card is its current version, the
  newest, on the right, the only one that runs. Each earlier version stands
  left of it as a small box: its picture, its number, when, what changed,
  the variants chosen just before it, **Explore from here** and **Go
  back**. An arrow leads into each version from the one it was made on:
  the one before it, or an earlier one the team explored from or went back
  to (over the boxes when it skips some). A change Tinker makes is a new
  version on the right; the one before turns into a box. Only the newest
  three earlier versions are boxes: the older ones fold into a stub
  ("4 earlier versions") that opens their list, with the same buttons.
- **Explore from here** picks an earlier version for the next change to
  start from (`startsFrom` on the board; the box is marked, and the card
  says so, with **Start from the current one** to undo it). The current
  version keeps running meanwhile. Once Tinker starts the next change
  (`change_prototype`), that version's files become the copy's again (a
  commit on top, as going back does, so nothing is lost), the board's
  record of the prototype is as it was then, and the change is made on it:
  a new version on the right, its arrow from the version it started from
  (`explore-from.ts`). Choosing a variant, another way or digging deeper
  work on the current version and drop the earlier one picked
  ([decision 0031](../../decisions/0031-versions-left-to-right-explore-from-here.md)).
- **Go back to this version** makes an earlier version the prototype
  again, as a new version on top: the old version's files become a new
  commit on the branch (`git read-tree` of its commit, then committed and
  pushed), so every later version stays and can be gone back to as well.
  The board's record of the prototype (its variants too) is as it was
  then, the version's pictures are the new one's, and a prototype that ran
  is started again on it. Going back waits like any work of Tinker's: while
  Tinker is on the prototype it is next in line, on its own (changes asked
  before it are made first, together; those after it, after); while a
  persona tests it, it waits for the test to end (`test-wait.ts`). It is
  never handed to Tinker (`history.ts`, `version-keeping.ts`,
  `going-back.ts`; [decision 0030](../../decisions/0030-variants-as-boxes-versions-go-back-on-top.md)).
- **Doodle and the Expert know the current version**: the board they read
  says, for each prototype, which version is current (and when the team went
  back to an earlier one), the earlier version the next change starts from
  when the team explores from one, and its history in short lines, each
  version made on another than the one before it saying which
  (`prototype-words.ts`).
- A variant chosen and a version gone back to are in the usage log
  (`variant-chosen`, `version-restored`).
- The branch is pushed to origin once committed, so a teammate's computer
  opens it too; when it cannot be, the board says it is only on this
  computer. **Open** runs it with the product's prototype command, beside
  the others kept running; **Test** sends a persona to try it on that branch (a test of one day, [Testing](testing.md)).

A kit gives the prototype mode and the starter for a brand-new app. The React
web app and Expo app starters have the prototype mode, the shared world's
hook and a check that no prototype code reaches the real app; the React web
app's also clicks through its built prototype with Playwright. The NestJS
backend's starter keeps the made-up world: a `prototype-world/` folder of
situations written as its tables, checked against its schema
(`npm run check:world`) and written into its test database by its
integration tests.

## Made-up worlds

A product may name a folder of situations as its `world` in `product.json`
(`<key>.json`: `name`, `about`, `clock`, `signed_in`, `tables`), and a
`checkWorld` command that checks them against its own schema
(`software-factory check` runs it).

Each exploration's prototypes share one world, kept as `world.json` beside
the exploration. It starts from the first situation, or from a persona's
when a test or a prototype opened for it starts it, with every time moved
to now. It is versioned: a change made on an older version is refused. The
prototypes' start command gets `FACTORY_WORLD_URL`, where they `GET` the
world and `POST` changes, so tabs and devices share it live. Doodle can look
at the world and change it (`look_at_world`, `world_rows`, `change_world`,
`use_situation`). The example company's Orders service has three situations.

## Rules that must hold

- No prototype code reaches the real app.
- A prototype is handed off only when agreed, with its variant
  ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).
  A prototype the team does not want built (a broken first version, say) is
  taken off the board by Doodle, on their word: never one that is agreed
  (it is marked a sketch first) or being made. Its branch stays. A board
  with a prototype nobody agreed on and nobody took off is not handed off.

## Where it lives

| Part       | Where                                                                                                                                                                                                                                                                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tinker     | `packages/server/src/extensions/explorations/`: `prototypes.ts`, `making.ts`, `cut-off.ts`, `maker-tools.ts`, `looks.ts`, `versions.ts`, `starting-up.ts`, `start-setup.ts`; kept ready: `keeper.ts`, `running-settings.ts`                                                                                                                                 |
| History    | `packages/server/src/extensions/explorations/`: `history.ts`, `version-keeping.ts`, `main-catch-up.ts`, `going-back.ts`, `version-pictures.ts`, `version-routes.ts`, `prototype-words.ts`, `variant-phones.ts`, `explore-from.ts`                                                                                                                           |
| The worlds | `packages/server/src/extensions/explorations/`: `worlds.ts`, `world-tools.ts`, `world-route.ts`; `packages/core/src/kobble/world.ts`, `packages/core/src/kobble/situations.ts`                                                                                                                                                                              |
| The copies | `packages/server/src/prototypes/` (a failed start's reason: `start-errors.ts`)                                                                                                                                                                                                                                                                              |
| The skill  | `packages/skills/skills/explore/SKILL.md`                                                                                                                                                                                                                                                                                                                   |
| The page   | `packages/dashboard/src/extensions/explorations/board/` (the prototype's card; how it runs: `prototype-run-state.tsx`; its variants' cards `variant-node.tsx` and where they go `variant-nodes.ts`, their screens `prototype-view.tsx`, its earlier versions `version-boxes.tsx`, their layout `version-trail.ts`, the folded list `prototype-history.tsx`) |

## Checked and not checked

Checked by tests: prototypes, their copies and states, versions, digging
deeper, worlds, picking up a maker after a restart; kept ready
(`prototype-keeper.test.ts`): started once made, kept running while open,
the most recently used within the number at once, stopped once handed off,
dropped or unused too long, started again after a restart and after a
crash, and a failed start's reason and last lines on the card and for
Doodle; the history, choosing a variant, going back (a new version with
the old code, waiting for Tinker and for a test) and the board text with
the current version (`prototype-history.test.ts`), each variant's phone
(`variant-phones.test.ts`), a variant's card moved (`variant-places.test.ts`), the variants' cards, their arrows and room under the prototype's card (`variant-nodes.test.ts`), a change explored from an earlier version
(`prototype-explore-from.test.ts`), the newest main merged in before a
start, waiting for Tinker, and a clash given up and said once
(`main-catch-up.test.ts`), the variant boxes and the history list
(`variant-cards.test.ts`), the versions left to right with their arrows
and the folded ones (`version-trail.test.ts`). Not checked by a test: how good a prototype looks; the
team tries it, and the build checks it later.
