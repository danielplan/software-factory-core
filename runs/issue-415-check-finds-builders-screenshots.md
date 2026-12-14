# Card #415: the feature check looked for screenshots that were not there

Card: https://github.com/danielplan/software-factory-core/issues/415

## Plan (from the card)

The check step's instructions list the builder's screenshots that are in the
copy (or say there are none), name a picture the run file mentions but that
is not there as missing, and the card's activity says how many the builder
left. Nothing else about the check changes.

## Done

- `builderScreenshots`, `screenshotsActivity` and a new "The builder's
  screenshots" section in `copy-products.ts`; `ownStepPrompt` adds the
  section, `ownStepTurn` reports the count in the card's activity.
- Docs: `docs/reference/features/feature-check.md`.

## Refactor review

Found one defect: the run file was read only from the folder the pictures go
to, but in Kobble's own repository run files are in `runs/` and pictures in
`factory/runs/`, so no missing picture would ever have been named there. The
run file is now read from both folders (test added), and a picture is also
looked for relative to the factory folder before it is called missing.
One small helper replaced the two directory listings. No other change.

## Result (feature check)

### What was built

The feature check's prompt now has a section "The builder's screenshots": the
pictures saved in the run's folder (`issue-<card>-….png`) with their paths, or
a line saying there are none; and a picture the run file names that is not in
the copy, named as missing, with "take your own screenshot and do not try to
open it again". The card's activity gets a line when the check starts:
`The builder left N screenshot(s) in the run's folder; M named in the run file: missing`.

### How to try it

Run `node --experimental-strip-types --test-isolation=none --test packages/server/test/copy-products.test.ts`
(13 tests, all pass). To replay by hand: make a copy with `runs/issue-<card>-x.md`
naming `factory/runs/issue-<card>-gone.png` and one saved picture in
`factory/runs/`, and call `builderScreenshots(copy, card)` and
`screenshotsActivity(found)`.

### Journeys

This card changes what the server tells the check step, not a screen, so the
journeys are the replays of the plan plus the screens around it.

1. **The check starts and the builder saved no pictures.** Replayed on this
   copy's real layout (run file in `runs/`, pictures in `factory/runs/`):
   saved `[]`, missing `[]`; the activity reads "The builder left no screenshots
   in the run's folder". Prompt text says to take its own.
2. **The run file names a picture that does not exist** (the card's replay).
   Scratch copy with the same layout, run file naming `issue-415-list.png`
   (saved), `issue-415-gone.png` (not saved) and a web address: saved lists
   only the first, missing names only `factory/runs/issue-415-gone.png`, the
   web address is ignored; the activity reads "The builder left 1 screenshot
   in the run's folder; 1 named in the run file: missing". The prompt tests
   confirm the missing picture comes with "do not try to open it again".
3. **The run file is in `runs/` but pictures are in `factory/runs/`.** The
   case the refactor found: the test covers it and the replay in 1 and 2 ran
   in that layout.
4. **The screens around it.** Opened Home, then Factory from the sidebar, and
   a Building card (#1): the board and the card's detail load, every `/api/`
   request answers 200.
   ![the board](factory/runs/issue-415-board.png)
   ![a card open](factory/runs/issue-415-card.png)

The demo server runs no real check step, so the new prompt section and the
activity line were not seen in a live check; they were checked through the
functions and their tests, not through a running factory.

### Fixed while checking

Nothing.

### Later

- On a second round of the check (it resumes), the pictures the checker took
  itself in the first round are in the same folder with the same
  `issue-<card>-` name, so the count says "The builder left N" with those
  included. Only the count's wording is off; a missing-picture message stays
  right.
- The activity line is the live "what it is doing" line like the others; if a
  look back needs it kept in the card's History, that is a separate change.

### Not checked

A live check run on a real card (the demo server does not run one).

## Knowledge base

Lesson added to `docs/reference/lessons/trying-kobble-in-a-copy.md`: run
files and pictures can be in different folders. Nothing for the core's
other kits: the lesson is already general.
