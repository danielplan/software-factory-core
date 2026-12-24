# #756 The feature check stopped a card for a word, not a real problem

Card: https://github.com/danielplan/software-factory-core/issues/756

## Request

The agreed plan on the card: a card with everything proven must not stop because
of how the Proof is written, or because the run file is in `runs/` while
`factory/runs/` exists.

State of main when this run started: "Every build step ends with a typed finish"
(decision 0107, commit 9fb47272) had landed. The Proof is no longer read from
Markdown.

## Plan and checks

- Already true on main, so nothing built: a second Proof heading, a missing
  Proof, 'pass' for 'Proven' and a leftover "not proven" note can no longer stop
  a card. The verdict is a typed field (`proven` or `not-proven`), a finish with
  something missing is refused in the same session, and only its promises
  decide (`check-result.test.ts`, `not-proven.test.ts`,
  `proof-hand-over.test.ts`, `finish.test.ts`). A real `not-proven` still stops
  the card.
- Built: look for a card's run files in `factory/runs/` and `runs/`
  (`builder/run-folder.ts`): Learned lines, builder's pictures, earlier work,
  Sprocket's card look.
- Built: tell the builder and the check the run file's full path.
- Built: the guides name `factory/runs/`, with `runs/` where there is no
  `factory/runs/`.

The plan's "read the latest Proof with verdicts" and "ask the checker once to
correct" have nothing left to act on, so they were not built.

## Reach

- Run files are read by `run-file.ts`, `learned.ts`, `copy-products.ts`
  (pictures) and `card-look.ts`: they and `knowledge-kept.ts` now read both folders.
- The factory's own check file is written and read in one folder only
  (`check-file.ts`): unchanged.
- `record-named.ts` already matches any `runs/`.

## Refactor

Reviewed the diff and the other readers of run files.

- Found: `knowledge-kept.ts` read run files only from `runs/`, so "nothing to
  change" written in `factory/runs/` cost an extra round. Fixed, with a test.
- The two folder names are now in one place (`RUN_FOLDERS`).

## Learned

Added one lesson to `docs/reference/lessons/an-agents-answer.md` (run files in
two folders). `feature-check-proof.md` says where the factory looks. The docs
check passes on the branch with the latest main.

## Status

done

## Result

Tests for the changed parts and the type check pass. The full `verify` is the
factory's.

### Feature check

All promises proven in the running copy. A demo card (#908) with an unusual
second run file in `runs/` went from To do to Review in one go, as "Ready to
merge", and showed the rule read from that file. 'pass', a missing list of
promises and a real `not-proven` were checked by calling the check's own code.

![card on the board](issue-756-card-on-board.png)
![the card](issue-756-card-detail.png)
![its history](issue-756-card-activity.png)
![Sprocket reads both folders](issue-756-sprocket.png)

### Feature check limited

<!-- software-factory:unchecked -->
The feature check could not look at this: The factory could not start the copy's products to check the feature (**Kobble's page** did not answer), so the check did not run. - **Kobble's server** (`server`): Kobble's server stopped while starting. Look at the technical details, then press Try again. ``` node:fs:3152 return binding.mkdtemp(prefix, options.encoding); ^ Error: ENOSPC: no space left on device, mkdtemp '/tmp/environment-starter-XXXXXX' at mkdtempSync (node:fs:3152:18) … at file:///home/planiel/Projects/software-factory-core-f
Try it yourself before you merge.
<!-- /software-factory:unchecked -->

## Checks, round 1

`situation-switch.test.ts` failed in the full run: it read the file the reset
command writes before the words were in it. Main fixed the same test meanwhile
(card 677); its version is the one kept when main was brought in.

## Checks, round 2

`exploration-in-window.test.ts` got "Invalid request" from another program: the
test server's port on `127.0.0.1` can be held on `::1` by someone else, and
`localhost` gave `::1` first. Reproduced, then fixed in `scripts/test-setup.mjs`
for every test.

## Checks, round 3

`worlds.test.ts` had the same fault as the test in round 1 (card 677's lesson in
test-where-parts-meet.md): it read `world.txt` before the words were in it. It
now waits for the words; the assertion is unchanged.
