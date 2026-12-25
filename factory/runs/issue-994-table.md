# Where each lesson went (82)

- Gone: can't happen, or a test catches it: 28
- Check or test written: 3
- Better default or tool: 5
- Comment at the code (new): 11
- Comment at the code (was there): 17
- Decision (was there): 4
- Sentence on a normal page: 1
- Dropped: 13

| What it said | Went to | Where |
|---|---|---|
| **checking-the-core** (21) | | |
| `npm run verify` checks almost nothing here | gone | the server's product.json runs `verify:all` |
| The whole test run nears ten minutes | gone | runs side by side; the whole suite is Kobble's to run |
| A bare `node --test` can hang | gone | test time limit and forced exit; AGENTS.md names `test:file` |
| The example company's test goes stale | gone | the full run before every pull request |
| Lint line limits tip a file over | gone | lint says so |
| TypeScript is only type-stripped | gone | `erasableSyntaxOnly` fails the type check |
| "No company" test reads demo data and scratch files | gone | the test says where; it reads only what git keeps |
| A new exploration changes a pinned list | gone | the test fails |
| Skill copies get out of step | dropped | stale: Kobble runs the pinned release's skills |
| `prettier --write` touches others' files | gone | main is formatted; `format:check` in `verify:all` |
| Commit hooks check no types | gone | `verify:all` type checks before the pull request |
| An eval that passes with old guides proves nothing | comment | `bin/agent-evals.ts` |
| One failed eval trial is no regression | comment | `bin/agent-evals.ts` |
| A type check dirties `tsconfig.tsbuildinfo` | default | no longer tracked |
| A full disk fails tests | gone | tests state their own free space |
| A busy computer passes a one-minute wait | gone | the wait is 100 s, with a comment |
| A closed lid fails tests | dropped | about one computer's sleep |
| The type check leaves `scripts/` out | check | `tsconfig.json` includes it |
| `/tmp` runs out of files; one test fails elsewhere | default | test folders are deleted; a project in an ignored folder is now checked |
| A fixed test port is taken by chance | comment, was there | `ownPorts` / `freePort`, `scripts/test-ports.ts` |
| A shell's file is there before its line | comment | `until`, `test/prototype-helpers.ts` |
| **trying-a-card-on-the-demo-board** (19) | | |
| A card with real code comes from one command | gone | `npm run demo:case` lists the cases |
| The demo is made afresh at each start | comment | `kobble-demo-server.mjs` |
| The board is read every five minutes | comment | `EVERY_MS`, `board-work.ts` |
| The dev server carries no live stream | dropped | no longer true: tried, it does |
| The Live tab never shows in the demo | dropped | how the demo is; seen on screen at once |
| A working state can be faked in the browser | dropped | ordinary browser testing |
| A stopped card's step comes from the run record | comment | `runsFileIn`, `build-runs.ts` |
| The live stream undoes a faked state | comment | `dashboard/src/api/live.ts` |
| An example board change may not show | dropped | never confirmed |
| A step's demo is made once | comment | `kobble-demo-server.mjs` |
| The Stuck bar is empty unless Bolt or the coach is on | page | `features/stuck-cards.md` |
| A card outside the view photographs blank | dropped | seen on the screenshot |
| A builder's note shows only its line | comment | `IN_FULL`, `card-history.tsx` |
| To do cards are made with the card command | dropped | `card help` lists it |
| No made-up card offers Merge | gone | `demo:case ready-to-merge` |
| A language is tried in its own browser context | dropped | ordinary browser use |
| Which checks run is tried on demo cards | gone | tests cover which checks run |
| A feature check finds its port taken | dropped | cause never found |
| The demo's copies are never removed | gone | packages no longer count as changes (`copy-changes.ts`) |
| **the-builder-and-its-checks** (11) | | |
| A run that threw was taken again and again | gone | a step that throws stops the card; tests |
| A recheck with nothing to re-run is red | gone | runs the full `verify`; test |
| A reused copy is checked against old builds | comment, was there | `shared-builds.ts` (its limit is now said there too) |
| A page over its limit cannot take new words | gone | `check-size` says to move a part out |
| The push ran the checks again | comment, was there | `push.ts` |
| `check-size` run before `git add` checks old files | default | reads the file when nothing is staged; test |
| A guide page past its limit may not grow | gone | same `check-size` message |
| A failure main has too is read by file names | comment, was there | `main-fails.ts` |
| A claim file needs a live holder and a way out | comment, was there | `main-result.ts`, `job-claims.ts` |
| Undo a file from the branch's base, not `main` | dropped | ordinary git |
| A reverted change stays merged for git | dropped | ordinary git |
| **test-where-parts-meet** (16) | | |
| Parts that pass alone fail together | decision, was there | 0083 |
| A hand-made input hides what the writer sends | decision, was there | 0083; `stuck-questions.test.ts` shows the shape |
| Two readers of one file need one rule | gone | tests of the look; 0083 |
| A part that starts itself takes a test's turns | comment, was there | `test/environment.ts` |
| The environment is data too | gone | tests count its records |
| Every product must start on any computer | gone | `environment-orders.test.ts` |
| A new start must remove what the last one left | comment, was there | `make-environment.ts` |
| One way to make the demo; old copies fall back | comment, was there | `kobble-prototype.mjs` |
| A recording is only real from a real run | gone | `npm run record` writes the origin |
| Code names a record only through its owner | check | the test now says what to do |
| A stand-in tool must check its arguments | gone | the Whisper stand-in does |
| A wrong helper in `finally` hangs the run | gone | type check and test time limit |
| The pretend Claude eats a bare tag | default | other tags are left as written |
| A written file can still be empty | comment | with the shell-file row above |
| A `product.json` field has several readers | check | builder test of `alsoChecks`; it caught a live bug |
| "Here" may only mean nobody else is named | comment, was there | `card-where.ts` |
| **build-copies-and-packages** (15) | | |
| A folder with packages is not a lender | comment, was there | `package-donors.ts` |
| A clean-up that throws stops the step | default | prototype copies hold to it now too; test |
| Packages are never unsaved work | comment, was there | `copy-changes.ts` |
| A folder switched between cards mixes them | decision, was there | 0108 |
| A folder not made yet must not read as room | gone | `disk-room.test.ts` |
| A closed factory: what may be tidied | comment, was there | `closed-project.ts` |
| A wait writes its note once | comment, was there | `saidAlready`, `disk-pause.ts` |
| "Never remove" gives way to a full disk | decision, was there | 0054, 0100 |
| A deleted folder still holds its branch | gone | `free-branch.ts` and its test |
| Room looked at once is not room later | comment, was there | `withRoom` |
| A wait must not forget where a card stopped | comment, was there | `lastRunThatGotOn`, `build-runs.ts` |
| A new report is a new note kind | comment | `NOTES`, `protocol.ts` |
| A short disk can be tried in a demo | dropped | one check's own trick |
| What is made beside a folder is its own | comment, was there | `card-folders.ts` |
| "On the code host" means fetched now | comment, was there | `confirmed`, `card-folders.ts` |
