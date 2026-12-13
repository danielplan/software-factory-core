# Doodle builds the prototype itself, in the same chat (card #467)

## Request

[Card #467](https://github.com/danielplan/software-factory-core/issues/467):
Tinker is gone from explorations. Doodle builds the prototype in its own
turn, with edit and command rights inside the prototype copy only; steering
reaches the running turn (coach/talk.ts `heard` → `claude.tell`); Stop ends it
and what was made stays; one `prototype` tool (`start`, `variant`, `keep`)
replaces make_prototype, change_prototype, try_prototype, dig_deeper,
keep_variant; `agree` goes; a situation switch on the prototype's frame;
"The prototype" section in the guide.

## First look

The problem is there: `turn-prompt.ts` RIGHTS is read-only, `making.ts` runs a
separate Tinker session (`maker-desk.ts` `askerFor`), `tinker-chat.ts` posts
Tinker messages, `after-tinker.ts` follows up.

## Design (decided)

- Rights: Doodle's turn keeps its cwd (the product's main checkout, so
  conversations resume) and gets `editFolder` = the idea's copies folder
  (`<project>-prototypes/<idea>/`): Edit and Write are refused in the main
  checkout and allowed there (claude.ts `disallowedFor`). Bash is added; Claude
  Code cannot limit Bash to a folder, so Bash commands that name the main
  checkout's path or a `.env` file are denied and the guide says to run every
  command in the copy. Model and effort: the maker settings (`makerModel`,
  `makerEffort`), the card's proposal.
- `prototype` tool `start` makes the board thing (as `make` did), the copy
  (worktree + packages), starts the app and says folder + address; it marks the
  prototype as being built by Doodle's turn. `variant` adds a variant to the
  board and says where to build it; `keep` makes the picked variant the
  baseline on the board and says what code to take out.
- At the end of Doodle's turn (answered, failed or stopped) the factory
  commits what is in each copy built in that turn, pushes, checks the app
  starts and its page answers (`finishMaking`, as before), keeps the version in
  the history, and tells the Expert (a new prototype, a bigger change).
- Steering needs no new code: `Talk.heard` tells the running turn.
- Queued changes, Tinker's line (`MakerDesk.wait`), the held-for-a-test queue,
  `cut-off.ts` resumes, `after-tinker.ts`, `tinker-chat.ts`, Tinker's chat
  messages: removed. A change asked while a persona tests the prototype is
  refused with a line (the test keeps one version).
- Start-setup (working out the start command, `start-setup.ts`) stays as the
  factory's own short helper run, no longer called Tinker.
- Old explorations: `from: "tinker"` messages and the `by: "tinker"` start
  marker stay readable (persisted data); nothing new writes them.

## Plan and checks (order to build in)

1. Server: rights (`rightsFor`), `prototype` tool, start/variant/keep,
   finish at turn end, Tinker removed (talks, told, making, makers, tools).
   Unit tests: rights limited to the copy, steering reaches the turn, Stop
   keeps what was made.
2. Server: situation route (`GET/POST /api/kobble/explorations/situation`).
3. Dashboard: Tinker UI gone (messages, "Passed on to Tinker", words), Doodle's
   steps open while it works, message box usable, situation switch on the
   frame; words in en/it/de.
4. Guide: "The prototype" section; docs and BLUEPRINT follow the code.
5. Screens with the browser.

## Handoff (end of session 1)

Done and committed (server source compiles: `npx tsc --noEmit` is clean for
`packages/server/src` and core; the tests and the dashboard are not yet):

- Rights: `turn-prompt.ts` `rightsFor` (Edit/Write only in the idea's copies
  folder via `editFolder`, Bash with denies for the main checkout path and
  `.env`, maker model/effort, 1 h limit); warm key now includes `editFolder`
  and `deny` (core `warm.ts`). `doodleGuides()` reads `exploration-coach.md`
  and the new `exploration-prototype.md` ("The prototype").
- `prototype` tool: `prototype-tool.ts` (schema), `prototype-acts.ts` (words),
  `makers.ts` (types), `prototypes.ts` (`start`, `variant`, `keep`, `choose`
  for a person/the factory, `goBack`, `finish`, `pickUpCutOff`), `building.ts`
  (screen + ready words), `finishing.ts` (commit/check at turn end, cut-off),
  `workable.ts`, `looks.ts` `addressWhenUp`, `talks.ts` calls
  `maker.finish(...)` after every Doodle turn, `told.ts` (Expert moments via
  `expert.builtDone`), `routes.ts` `makersFor`.
- Removed: Tinker's making/maker desk/maker tools/chat/after-tinker/cut-off,
  `TestHolds` (a change while a persona tests is refused), the queue, the
  `make` route, tools make_prototype/change_prototype/try_prototype/dig_deeper/
  keep_variant/agree. `start-asker.ts` keeps the start-setup helper.
- `hand_off` agrees the prototype on the board itself (`builtAct`).

Next, in order:

1. Server tests. Fixed and passing: deeper (-> `keptIn`), doodle-tools
   (`builtAct`), exploration-names, product-of-prototype (`readyWords`),
   exploration-guide (the new `exploration-prototype.md`), and the new
   `doodle-builds.test.ts` (rights limited to the copy via `rightsFor` +
   `claudeArgs`; steering reaches the running turn; Stop keeps what was
   written). tinker-chat and cut-off tests deleted. Still to fix (they do not
   compile: `npx tsc --noEmit | grep packages/server/test`):
   exploration-versions (maker-desk/maker-tools/`madeNote` gone), handing-off,
   main-catch-up (no queue, no `inLine`, no `CATCH_UP`), prototype-failures
   (`failedNote` gone), prototype-history (`change`/`deeper` gone; going back
   is `prototypes.goBack`, no `held` queue), prototype-screen,
   prototype-start-setup (`change` gone), talk-steps (`making.ts` gone),
   test-wait (rewrite: a start/variant on a prototype a persona tests is
   refused, see `workable.ts`). `prototype-helpers.ts` `tinker()` fake -> a
   helper that calls `prototypes.start(...)`, writes files into the returned
   folder and calls `prototypes.finish(exploration, {said, problem: null})`.
   Still to write: Stop keeps what was made (`finish` with `problem: null`
   commits the copy and the prototype is free again), with the real git
   fixture of those tests. Then run the explorations tests one file at a time
   (`node --experimental-strip-types --disable-warning=ExperimentalWarning
--test-isolation=none --test-force-exit --import ./scripts/test-setup.mjs
--test <file>`), mind worlds.test (the `make` route is gone) and every test
   that calls the old tools or Tinker's messages (`grep -il tinker
packages/server/test`).
2. Situation switch: server route (`GET/POST /api/kobble/explorations/situation`
   from `ExplorationWorlds.names()/world()/start()`), the exploration view
   carries situations + current, dashboard switch on the prototype frame
   (`board/prototype-states.tsx` and `prototype-switches.tsx` are the models).
3. Dashboard: remove Tinker (`tinker-said.tsx`, `tinker-words.ts`,
   `talk-messages.tsx`, `explorer-header`, kobold lists `lib/kobolds.ts`,
   `components/meet/*`, `board/start-setup.tsx` wording, locales en/it/de
   `explore.json`/`steps.json`/`expert.json`); Doodle's steps open while it
   works; message box usable (sent shows "sent while working"); tests
   `tinker-words.test.ts`, `meet-view.test.ts`. Old `from: "tinker"` messages
   stay readable (core `conversation.ts`, `api.ts`, `talk-view.ts`).
4. Docs follow: `docs/reference/features/explorations.md`, `prototypes.md`,
   `docs/explanation/what-kobble-is.md`, a new decision (next free number in
   `docs/decisions/`, index entry) for "Doodle builds the prototype itself",
   `packages/server/BLUEPRINT`/dashboard blueprint if they name Tinker;
   `npm run check:docs-follow`. Lessons via `record-learnings`.
5. Screens with the browser (show me; mid-run steering; situation switch).
6. Refactor pass, then `verify` once.

Traps: `check-size` reads staged files (`git add -A` first); a file over its
limit may not grow (prototypes.ts is at 396 of 397 lines). `.claude/skills/explore`
and `.agents/skills/explore` are copies of `packages/skills/skills/explore`
(copy after editing). Persisted data keeps `by: "tinker"` (company start) and
`from: "tinker"` (old chat messages); nothing new writes them.
