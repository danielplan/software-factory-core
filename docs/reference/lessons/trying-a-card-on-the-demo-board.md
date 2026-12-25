# Lessons: trying a card's states on the demo board

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: how do I put a made-up card in a state (building on a step, paused, stuck) on the demo server and see the page follow it, and which traps does that have?

- **A card with real code comes from one command.** `npm run demo:case` lists
  the cases (ready to merge, main moved on, clashes, red tests, unfinished
  work) and `npm run demo:case -- <name>` makes one in the copy's demo, the
  server running; a new case is an entry in `scripts/demo-case/cases.ts`. No
  tests are recorded for a made card, so Merge always starts a merge job,
  which runs them before it merges.
- **The demo server starts from a fresh environment every time.**
  `scripts/kobble-demo-server.mjs` makes the project again before it starts
  the server, so a card written to the store after that is not there next
  time. Keep: write the card (`KobbleStore.put("cards", …)` with a "started"
  comment naming another computer's builder and a status comment from
  `statusComment`, as `scripts/kobble-demo-board.ts` does) between the
  environment and the server, and start the server yourself
  (`packages/server/bin/software-factory.ts <project> --port … --no-open`,
  with `SOFTWARE_FACTORY_HOME` set to the demo's home and `KOBBLE_TRIAL=1`,
  without which what you send there lands on the real feedback board) to move the card to
  another step by stopping and starting it again.
- **The board is read every five minutes, not when the store changes.** A
  card written to a running server does not show (or change) until the next
  reading (`EVERY_MS` in `builder/board-work.ts`), so waiting for it is
  wasted. Only an action that asks for a reading (the app API's `POST cards`
  with a token, the card's Pause) makes the server read now.
- **The page's dev server (4301) does not carry the live stream.** Through its
  proxy the page says "The factory's window seems closed" and never follows a
  card. Keep: to check that the page follows without a reload, build the page
  (`npm run build` in `packages/dashboard`), start the server again so it
  serves that build, and open the server's own address.
- **A card built on another computer shows on the Card tab.** The Live tab
  is only there while this factory's own agent works on the card
  (`builder.now`), which the demo never has, so the Live tab with a real
  builder moving a card is not something a demo can show: say so under "Not
  proven". The stage line is the same component on both tabs.
- **A working state's look can be faked in the browser.** Change the served
  answer with `page.route`, and say in the run that it was faked: the
  sidebar's kobold reads `work.builder.working` in `/api/state`, the Live tab
  reads `builder.now` in `/api/kobble/factory`, and sorted signals are
  `sorting` in `/api/kobble/signals`. Words filled from data left out stay
  empty ("since ."), which is the fake and not a bug
  ([card 840](../../../factory/runs/issue-840-ui-docs-small-pages.md)).
- **A stopped card's step comes from the run record.** To see a paused or
  stuck card lit on a step in the demo, write `build-runs.json` into
  `<project>-factory-copies/` (`runsFileIn`), with the card's steps in order and
  the last one `stopped`; the server reads it at each request.
- **A faked working state is undone by the live stream.** Keep: route
  `/api/events` to a handler that never answers (aborting it shows "window
  seems closed"); Mimic at work is a running test in `/api/kobble/testing`
  ([card 980](../../../factory/runs/issue-980-still-green-dot.md)).
- **A change to the example company's board may not show on the running demo.**
  A sketch added to the Board gallery during a step was not on the step's
  running board, even after a restart (likely a copy made at start; not
  confirmed). Keep: put the thing into the served answer with `page.route`,
  and say so in the run.
- **A step's demo project is made once.** A change to
  `scripts/kobble-demo-board.ts` does not show after a restart. Keep: run the
  script on the copy's own demo project (`<copy>-demo-server`), then restart
  the server
  ([card 850](../../../factory/runs/issue-850-kobble-learns-design-rules.md)).
- **The Stuck box is empty until the builder or the coach is on.** The board's
  cards are only judged while one of them works. Keep: switch the coach on,
  which starts no job (the builder would build the demo's To do cards), by
  `POST /api/coach-in-cards` with `{"on":true}` and the header
  `x-software-factory: 1`, sent from the open page
  ([card 879](../../../factory/runs/issue-879-stuck-box-whole-question.md)).
- **A board card outside the view photographs blank.** Keep: before the
  screenshot, set `.react-flow__viewport`'s transform to minus the card's
  node position, at scale 1
  ([card 848](../../../factory/runs/issue-848-doodle-draws-notes-by-hand.md)).
- **A builder's note can be tried without running the builder.** Write its
  text to a file, ending in its mark (`<!-- software-factory:not-started -->`),
  and post it with `card comment <number> --body-file <file>`, run with the
  demo project as the working folder and `KOBBLE_STAND_IN_BOARD=1`. Then open
  the card's Activity tab: it shows a note's line only, unless `IN_FULL` in
  `card-history.tsx` names the note, so text put in a comment is not read in
  Kobble by itself. Nor in the card's "not proven" line, which is cut at 500
  characters (`uncheckedResult`)
  ([card 620](../../../factory/runs/issue-620-copy-start.md)).
- **To do cards for the stand-in board are made with the card command.** Run
  `card new`, `move`, `depends` and `order` with the demo project as the
  working folder (`project` in `/api/state`); the page shows them after **Read
  it again**. A drag is tried with Playwright's `dragTo`, its `targetPosition`
  choosing above or below the card
  ([card 942](../../../factory/runs/issue-942-order-to-do.md)).
- **No made-up card offers Merge**, as none has a pull request. Keep: make
  one with `npm run demo:case -- ready-to-merge`; Merge then runs its tests and merges it
  ([card 900](../../../factory/runs/issue-900-auto-merge-pill.md)).
- **A language is tried in a context of its own.** The page takes its language
  from the browser: a second browser context with `locale: "de-DE"` shows the
  German words and a phone width in one go.

([card 638](../../../factory/runs/issue-638-building-card-shows-its-step.md))

- **Which checks a card runs is tried with real demo cards.** Keep: one card
  in a file in no product gets "no checks ran". For `alsoChecks`, a first card
  gives a demo product a `verify` command and names a shared folder, and is
  merged; a second changes only that folder. The page shows a builder's note by
  its kind, so read its words with `software-factory card show`
  ([card 677](../../../factory/runs/issue-677-checks-that-ran.md)).
- **A demo card's feature check may find its port taken.** A program of a
  deleted demo copy still held it, and the demo card's products did not start.
  Why it was left running was not looked into
  ([card 677](../../../factory/runs/issue-677-checks-that-ran.md)).
- **The demo's prototype copies are never removed.** Its `shop/node_modules/`
  is untracked, so a copy counts as holding changes. Keep: judge copy removal
  by a test's clean project. Ask the real Doodle by typing in the page: a POST
  from a shell is refused
  ([card 878](../../../factory/runs/issue-890-first-build-under-878.md)).
