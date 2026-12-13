# Prototypes and made-up worlds

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does Doodle build an exploration's prototype in the real app, with variants and states, how does the team compare and choose variants and go back to an earlier version, and what data does it run on?

## What it does

**Doodle** builds an exploration's prototype itself, in the real app and in
the same chat, as soon as the team wants to try it: its `prototype` tool
(`start`, `variant`, `keep`) makes the copy and Doodle builds in it, in its
own turn ([decision 0078](../../decisions/0078-doodle-builds-the-prototype-itself.md)).
There is no button.

- **One prototype per exploration**, on its branch `proto/X-<n>-<key>`, in
  its own copy of the code in `<project>-prototypes/`. A new prototype never
  takes a branch that is already there, here or on origin (one left by an
  earlier exploration of the same number, where explorations are not in
  git): it gets `-2`, `-3` … instead, and keeps that name.
- **Variants:** the options, four at most, each served outside the app at
  its own page address (`?variant=B`). Several only when there is a real choice
  with really different results; when a familiar, obvious way fits, the
  prototype is that one way, made without a choice on the board (Doodle's
  `prototype` `start` with `way`, [decision 0064](../../decisions/0064-a-prototype-without-a-choice.md)),
  and the team can ask for another way, a variant beside it. Each variant may show its **states**
  too (empty, loading, a problem, many items: `?state=<name>`). The variant
  and the state stay in the address as the app moves, so a reload comes back
  on the same ones; never in sessionStorage, which the board's frames share.
  The card shows a **Sample data** row (normal, then each state) only when
  Doodle named real states: `States: none` is no state.
- **The board shows ideas, not every change** (`ideas.ts`, `lane.ts`,
  `lane-size.ts`, `idea-boxes.tsx`, `lane-boxes.tsx`, `prototype-node.tsx`):
  a prototype is one lane, a light frame titled with its name, moved as
  one and kept where a person put it. A **small change** (a fix, a tweak,
  an Expert Do it, wording, a colour, a threshold) makes no new
  box: it changes the idea the team is on. The live idea shows only the
  running app, with no line above it (its name, its changes, what was kept
  over what); an idea the team went on from shows a quiet "3 changes",
  opening a list, newest first, each with **Go back to this**. A
  **new idea**, a different answer to compare, is made beside the one the
  team is on: two ideas, both running live, each a card of its own titled
  with its name, the cards together in one group (the prototype's topic, or
  its name), the first card carrying the path the team came from; each has
  **Choose this one** (these are the prototype's variants), in one row with
  Open and the phone as icons whose words show on hover. The prototype is
  still one thing: moving a card moves it
  ([decision 0043](../../decisions/0043-ideas-compared-are-cards-of-their-own.md)). A variant the team worked on alone (every change asked
  since the variants were made named it, Doodle's `variant` on
  `prototype` `start`) is kept by itself after 15 quiet minutes, the others
  going as below; Doodle hears why (`worked-variants.ts`,
  [decision 0065](../../decisions/0065-the-variant-worked-on-is-kept.md)). Keeping one keeps it as the baseline, as Doodle's
  `prototype` `keep` does: the others go, with their code, in the same turn; the choice they answer is marked with it (when they answer one), and what was picked over
  what sits on the idea kept once the team goes on from it. When the idea kept is the new one, the idea
  it was compared with stays left of it on the path. **Go back to this
  idea** on an older idea is undo: every idea after it goes from the board
  (its code comes back as a commit on top, so git keeps everything). So
  the board only ever shows the path the team is on and the ideas compared
  now. Only the live ideas run (**Open**, **On your phone**, **Bigger**:
  the prototype over the board's part of the page, a computer's page
  zoomed in a little (125%, less on a narrow panel so it still lays out
  1024 px wide), "Prototype" and its
  name on top, closed by its X or Escape, with the chat beside it still in
  view and in use, `prototype-stage.tsx`); the ones
  before are small pictures. Past four ideas on the path, the oldest fold
  into a stub ("3 earlier ideas") that lists their versions. The arrow from
  the choice the ideas answer meets the first idea's card. Under the lane a
  slim footer: the made-up data shown on every screen, how it runs, its
  last persona test. With one idea, the lane is its one live screen,
  lightly framed. Keep is off while Doodle builds it; kept while
  a persona tests it, its code changes once the test is done. Old histories, where every version
  was a box, read the same way: consecutive versions with the same
  variants are one idea
  ([decision 0037](../../decisions/0037-the-board-shows-ideas.md)).
- **A phone app on a phone's screen.** A prototype is seen on the screen of
  the product its version changes: for a product on a phone kit (an Expo
  app; a kit's `screen`, or the product's own `screen` in `product.json`)
  the live screen, the sketch, Doodle at work and the pictures are a phone
  (390 × 844 at half size in a phone-shaped frame), the app in its own
  mobile layout, and the lane's boxes are narrow and tall, the ideas compared side by side in one row (the line into each past the first goes over the top of the ones before it); a web product
  keeps a computer's screen (1280 × 800 shrunk to the card). Which product
  is read from what the prototype's branch changed against the base branch;
  with none changed, a phone only when every product with a screen is a
  phone app. Before anything changed, the product Doodle starts in (named
  where it starts or in the change, by a path, else the one product with a
  screen whose name the exploration, the prototype or the change say, as
  "Shop" for app-shop) says it, so a new phone prototype shows
  on a phone's screen while it is made. The screen is kept on the prototype
  (`screen`) once a version is made, and when a prototype made before is
  opened ([decision 0038](../../decisions/0038-phone-apps-on-a-phone-screen.md)).
- **The phone follows the board.** When the factory lets its devices in,
  a running prototype's phone address carries its phone link (after `/--/`
  for Expo Go: `?variant=B&factory=<link>`, `variant-phones.ts`,
  `phone-links.ts`). Scanned once, the phone asks the link which variant to
  show (`phone-route.ts`, a question held open until the board changes it).
  The variant on the phone has a green phone button and says so under its
  row ("On Anna's iPhone"); another variant's phone button switches the
  phone there at once ("Show on your phone"). The Expo kit's prototype
  follows the link (`prototype/board-link.ts`) and gives the variant to
  the screens (`useShownVariant()`). The link is not stored: after the
  factory starts again, the phone scans again ([decision 0048](../../decisions/0048-the-phone-follows-the-board.md)).
- **Pictures of each version.** Once a version Doodle made runs, each of
  its variants is photographed in the background (Playwright, at a
  computer's width, or a phone's for a phone app, as the usage log's
  pictures are), kept on this computer
  only in `kobble/explorations/<id>/looks/versions/` (not in git). A
  version in the lane shows its picture of the variant it showed; a live
  tip shows its newest picture while the prototype is not running, a
  sketch with its letter until there is one; a teammate's computer, without the pictures, shows the
  sketch.
- Doodle builds a change in place (`prototype` `start` on the prototype
  again, with what the team asked), a new idea beside it (`variant`: Doodle
  decides by whether the team would ever want to compare it with what is
  there, and says so in one line) or, once the team keeps one idea (`keep`),
  new ones refining it with `variant` again.
- **A short path.** Doodle reads the product's design system, builds in one
  place from the product's own pieces and adds the made-up data the change
  needs. A small change goes straight to the place and changes only what was
  asked; a bigger one (`bigger`: a new screen or flow, several pages, data
  the prototype lacks) takes the time it needs. Once Doodle's turn is over,
  the factory commits and pushes what it made, then checks that the
  prototype starts and its page answers, nothing more: no code checks, tests
  or hooks on a prototype
  ([decision 0040](../../decisions/0040-a-prototype-is-checked-by-opening-it.md)).
- **Doodle builds only in the prototype's copy.** Its turn may Edit and
  Write only inside the copy (`editFolder`, `turn-prompt.ts`). Claude Code
  cannot limit Bash to a folder, so Bash is limited by a deny list instead
  (`.env` files and the product's main checkout) and by Doodle's guide, which
  has it run every command from the copy. The start command is told the
  product's folder in `FACTORY_PRODUCT`. Doodle builds on the model and
  effort of the "making prototypes" setting (Settings › AI models).
- **The build is in Doodle's own message, in the chat.** Its steps (files
  changed, commands run, the `prototype` tool) show open while it works, and
  it says what the team can now see and where, in one or two plain
  sentences; the files and libraries go on a `For the build:` line kept with
  the version, never shown in the chat. Conversations from before may hold
  messages of `tinker`, Doodle's former helper: they stay readable.
- **The team keeps talking while Doodle builds.** The box stays open: what is
  sent joins the running turn within seconds (the path of
  `coach/talk.ts`, `claude.tell`), so "make the button green" changes the
  prototype now. **Stop** ends the run and keeps what was made: it is
  committed and checked like any turn's.
- The prototype runs while it is made and opens on the page the change is
  on. Once Doodle's turn is done, a prototype that still runs and whose page
  answers is left as it is (its page reloaded as Doodle changed it); only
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
  longest ago stops, never one Doodle is at work on or a persona is
  testing. These settings are each computer's own
  (`settings/prototypes.env`). When the factory starts again, the open
  explorations' prototypes used most recently on this computer start again
  by themselves, within that number, in the background (when each was last
  used is kept beside its copy, `<copy>.used`). One that crashed after it
  had come up is started again by itself, once.
- **Copies nobody needs any more are taken away**
  ([decision 0054](../../decisions/0054-unused-prototype-copies-are-taken-away.md),
  `packages/server/src/prototypes/upkeep.ts`). Each copy is a gigabyte or
  more with its installed packages. The factory looks when it starts and
  before a prototype is made or opened, at most once an hour (every five
  minutes while the disk has less than 10 GB free). A handed-off or
  dropped exploration's copies all go, as Hand off and Drop take them. Any
  other copy (an open exploration's, or a card's from
  `software-factory prototype #7`) goes once nobody used it for a while
  (Settings › Prototypes, "Take away an unused prototype's copy after", 14
  days; 0 keeps them), or after an hour unused while the disk is nearly
  full. A copy goes only with no changes in it (no new files either), no
  program running in it, the factory not making or running it, and not
  locked; its branch stays, so opening it again makes the copy again
  (with a fresh install), and its other files beside it stay but
  `<copy>.used`. A card's copy also goes with the builder's sweep once its
  pull request is merged. Each copy taken away, and what was freed, is a
  line on the server's log.
- **A start that fails says why.** The last 40 lines its start command
  printed are kept with the run, and the first line that says what went
  wrong (an error with its name, such as `PluginError: Failed to resolve
plugin …`, before the package manager's own lines) is its reason
  (`start-errors.ts`). The prototype's card says how it runs, plainly:
  **Starting…** or **Doesn't start:** and the reason (nothing once it
  runs: its live screen shows it), with
  **Show more** (the lines it printed) and **Try again**; with the phone's
  QR code when there is a phone address. Doodle reads the prototypes that
  do not start, with their reason and last lines, at each turn, says what
  is wrong in plain words and offers to fix it.
- Opening an exploration starts its prototype by itself (the agreed one,
  otherwise the newest) when none runs, only where the project names a
  prototype start command (`canRun` on the exploration's page); without one
  nothing is started by itself, and **Start** works as usual (below).
- **A project with no start command needs no setup.** While the first prototype
  is made, the factory's helper (not a kobold of the team) works out how to start the app, from its own reading of
  the project (its guide, `packages/skills/guides/prototype-start.md`), and
  the factory tries it in the prototype's copy: it must print
  `FACTORY_URL=…` and that address must answer. Only a start that came up is
  kept, straight away and for the whole team, in `factory.json` under
  `prototype.start`, marked `"by": "tinker"` (the mark's name stays as it was; a start the team
  wrote has no mark: the helper does not rewrite it, the builder keeps it,
  below). A start that fails goes back to the helper with what it printed,
  three tries in all. Logins, passwords and outside services are never the
  reason: it makes them up. No person is asked
  for anything.
- **The board shows the page the change is on, so the start command signs
  the prototype in and lets it be framed.** The board opens a version on its
  `Opens at:` page, with no cookies of its own, in a frame of another
  address. Before photographing a version, the factory asks that page
  (`inTheWay` in `prototypes/in-the-way.ts`): when it sends to a sign-in page, or
  says it may not be framed (`X-Frame-Options`, a `frame-ancestors` naming
  no other address), the prototype carries one line saying so, for whoever
  keeps the start command.
- **A new copy comes with the project's installed packages.** When the
  factory makes a prototype's copy, it clones every `node_modules` folder of
  the project's checkout (the root's and each package's) into it,
  copy-on-write (`cp -c` on a Mac, `--reflink=always` on Linux): seconds,
  and no room on the disk until a file changes
  (`prototypes/packages.ts`). Each clone is made under a passing name and
  renamed when whole; a start or a build waits for one under way. Where the
  disk cannot clone, nothing is copied and the start installs as before. A
  start then only brings them up to the copy's own lock file (the guide
  says so), never installs everything from nothing, which took minutes per
  prototype. Kobble's own start (`scripts/kobble-prototype.mjs`) runs
  `npm install` whenever the packages were not installed from the copy's
  lock file yet: the project's checkout can be older than the copy.
- When the app cannot be got to start, the prototype shows a calm grey box
  with the reason in plain words and **Try again**, which runs the starting
  steps once more. A kept start that stops coming up is noticed when the
  prototype starts, and worked out again, once.
- A version's copy starts from origin's base branch, or from this
  computer's own when the project has no origin yet (a new project, a demo
  copy).
- **The demo every prototype starts from** is named in `factory.json` as
  `prototype.demo`, a place in the project (`examples/acme` for Kobble's
  own factory): its parts set up, made-up data, a made-up person signed
  in. Doodle is told where it is: what a change needs that the demo lacks
  goes there, in the prototype's copy, so the build carries it and the next
  prototype starts with it (decision 0055).
- **The factory keeps the prototype setup** (decision 0055). Once the
  factory runs, a project with a product people see but no
  `prototype.start` or no `prototype.demo` gets one card for the builder,
  **Keep the prototype setup working**, in To do, saying what the setup must
  do (start, demo, signed in on every page, shown in the board). A start the
  team wrote that stops coming up gets the same card, with what it printed.
  One at a time: while one is open, nothing more is filed
  (`extensions/explorations/prototype-upkeep.ts`).
  Kobble's own prototype runs its server on a demo project that has no
  board, so asking for the board here must fail quietly: a server that
  throws at start never answers, and the start command gives up.
- **A prototype starts on the newest main**: when the product's main moved
  on since its branch was cut, main is merged into the branch before the
  prototype starts or starts again, as the builder brings in main before
  its checks. It is a merge, never a rebase, so no version already shown
  changes its history; the merge is pushed like a version. It happens at
  the next start, never while Doodle builds or a persona tests the
  prototype (it is left for the next start, `main-catch-up.ts`). A merge
  that clashes is given up: the prototype starts on its branch as it is,
  and Doodle hears in one line that main could not be brought in; that main
  is not tried again until it moves on. Both are in the usage log
  (`main-brought-in`, `main-not-brought-in`;
  [decision 0035](../../decisions/0035-prototypes-start-on-the-newest-main.md)).
- When a prototype cannot be made, Doodle's own message says so in plain
  words (the factory's check adds why, if it did not come up), and it never
  says it is still on it: it offers to make it again or hand off from the
  agreed picture.
- A restart of the factory while Doodle builds does not lose the prototype:
  the copy is marked as being built, and when the factory starts again what
  was made so far is kept as when a turn is stopped: committed, pushed and
  checked (`pickUpCutOff` in `finishing.ts`). The team asks for the rest.
- **History.** Every version is kept with the prototype on the board (its
  `history`, oldest first, the newest 60): each build (a commit on its
  branch: when, what was asked, Doodle's own line), each choice of a variant
  over the others (a note, no commit), and each going back. A version keeps
  what the board said of the prototype then (its name, variants, page and
  states) and the version it was made on (`on`).
- **Go back** makes an earlier version (an older idea, or one of an
  idea's changes) the prototype
  again, as a new version on top: the old version's files become a new
  commit on the branch (`git read-tree` of its commit, then committed and
  pushed), so every later version stays and can be gone back to as well.
  The board's record of the prototype (its variants too) is as it was
  then, the version's pictures are the new one's, and a prototype that ran
  is started again on it. Going back waits for what is under way: the
  next turn of Doodle's starts after the last build's check is over, and
  while a persona tests the prototype it is refused until the test ends
  (`workable.ts`). It is never a build (`history.ts`, `version-keeping.ts`,
  `going-back.ts`; [decision 0030](../../decisions/0030-variants-as-boxes-versions-go-back-on-top.md)).
- **Doodle and the Expert know the current version and the ideas**: the
  board they read says, for each prototype, which version is current (and
  when the team went back to an earlier one), its history in short lines
  (`prototype-words.ts`), and its ideas: the ones the team went on from
  and the one or ones live now, each with its number of changes
  (`lane-words.ts`).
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
`use_situation`). The team switches it in one click: the prototype's frame
on the board has a **Situation** row with the product's situations by name
(an ordinary day, a first visit, a busy week), shown when a product names
more than one (`situations` on the exploration page, `POST
/api/kobble/explorations/situation`). The prototypes ask for the world
every few seconds, so every open one shows the new data soon. The example company's Orders service has three situations.

## Rules that must hold

- No prototype code reaches the real app.
- A prototype is handed off with its variant: the only one on the board,
  or, with several, the one the team told Doodle to mark
  ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md),
  [decision 0050](../../decisions/0050-the-expert-in-the-teams-flow.md)).
  A prototype the team does not want built (a broken first version, say) is
  taken off the board by Doodle, on their word: never one that is agreed
  (it is marked a sketch first) or being made. Its branch stays. Several
  prototypes, none agreed: the team says which, or none.

## Where it lives

| Part       | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Building   | `packages/server/src/extensions/explorations/`: `prototypes.ts`, `prototype-tool.ts`, `prototype-acts.ts`, `finishing.ts`, `workable.ts`, `building.ts`, `looks.ts`, `versions.ts`, `starting-up.ts`, `start-setup.ts`; kept ready: `keeper.ts`, `running-settings.ts`                                                                                                                                                                                                                           |
| History    | `packages/server/src/extensions/explorations/`: `history.ts`, `version-keeping.ts`, `main-catch-up.ts`, `going-back.ts`, `version-pictures.ts`, `prototype-screen.ts`, `version-routes.ts`, `prototype-words.ts`, `lane-words.ts`, `variant-phones.ts`, `phone-links.ts`, `phone-route.ts`                                                                                                                                                                                                       |
| The worlds | `packages/server/src/extensions/explorations/`: `worlds.ts`, `world-tools.ts`, `world-route.ts`; `packages/core/src/kobble/world.ts`, `packages/core/src/kobble/situations.ts`                                                                                                                                                                                                                                                                                                                   |
| The copies | `packages/server/src/prototypes/` (a failed start's reason: `start-errors.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                   |
| The skill  | `packages/skills/skills/explore/SKILL.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| The page   | `packages/dashboard/src/extensions/explorations/board/` (the prototype's lane `prototype-node.tsx`; its ideas `ideas.ts`, where they go `lane.ts`, the room each takes `lane-size.ts`, the ideas gone on from `idea-boxes.tsx`, the live ones and lines `lane-boxes.tsx` (a live tip is its screen and its row of buttons, nothing more), the screens `prototype-view.tsx` and their kind `screen-kind.ts`, the versions listed `prototype-history.tsx`; how it runs: `prototype-run-state.tsx`) |

## Checked and not checked

Checked by tests: prototypes, their copies and states, versions, digging
deeper, worlds, the rights in the copy, steering and Stop (`doodle-builds.test.ts`), picking up a build after a restart; kept ready
(`prototype-keeper.test.ts`): started once made, kept running while open,
the most recently used within the number at once, stopped once handed off,
dropped or unused too long, started again after a restart and after a
crash; copies taken away once finished or unused, never with changes or
while in use (`copy-upkeep.test.ts`), and a failed start's reason and last lines on the card and for
Doodle; the history, choosing a variant, going back (a new version with
the old code, waiting for a test) and the board text with
the current version (`prototype-history.test.ts`), each variant's phone
(`variant-phones.test.ts`), the phone following the board: its address
with the link, opened, asked, switched, an ended link
(`phone-links.test.ts`) and let in by its code (`reach.test.ts`), the ideas in Doodle's words (`lane-words.test.ts`),
a new idea asked with `variant` (`exploration-versions.test.ts`), the newest main merged in before a
start, left while Doodle builds, and a clash given up and said once
(`main-catch-up.test.ts`), the history list (`history-rows.test.ts`),
the ideas: small changes counted on their idea, a new idea beside it,
keeping the new one or the old one, going back to an older idea as undo,
an old history read as ideas, the folded ones and the room each takes
(`lane.test.ts`); a phone app's screen: the product a version changes
deciding it, a product's own screen over its kit's, and its pictures at a
phone's size (`prototype-screen.test.ts`). Not checked by a test: how good a prototype looks; the
team tries it, and the build checks it later.
