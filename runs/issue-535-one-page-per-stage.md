# Run: One page per stage (card #535)

[Card #535](https://github.com/danielplan/software-factory-core/issues/535)

## Request

One page per stage: Signals collects everything not yet decided (including
interviews, read by Sieve into groups), Explorations shows only open boards
(Waiting list and Later go), Factory shows Planned above To do. Full text on
the card.

## Plan and checks

The card's hidden mark names exploration X-20, prototype A, but
`proto/X-20-a` is an unrelated November prototype (a board's add toolbar), so
this is built from the card's words and drawings, not from a prototype.

Slices, in order (each keeps the product working; commit each):

1. **Planned** (core + server): label `factory: planned` on a To do card
   (`cards.ts`: `PLANNED_LABEL`, `isPlanned`, `marksOf.planned`); the builder
   skips it (`decide.ts`); `POST /api/work/let-in` removes it; the Factory
   view carries `planned` and the estimate read from the card's text.
2. **Later and waiting go** (explorations): a hand-off over the builder's
   limit makes the card in To do labelled Planned, instead of keeping the
   exploration "later". Old `later` explorations become Planned cards, old
   `waiting` ones become signals (a runtime step, and a migration for the
   file-level part). Doodle's park-an-idea tool writes a signal. The
   explorations view lists open boards only.
3. **Signals: interviews** (core + server): a source `interview`; text and
   documents read directly; audio and video transcribed locally with Whisper
   (ffmpeg pulls the audio out of a video) in the background; Sieve extracts
   one signal per feedback item naming the interview as source; groups carry
   kind (bug, wish, feedback) and area; merge/split/rename are proposals that
   change nothing until confirmed; a dismissed thing heard again comes back
   as a row.
4. **Signals page** (dashboard): chips with counts, Sieve's line, rows with
   quick actions, open in place, the Add popup, the states (`?state=`).
5. **Explorations page and Factory page** (dashboard): open only, empty
   state, prototype picture on the card; Planned above To do with Let in.
6. **Card picture**: a screenshot of the running prototype's opening page,
   taken by the server each time the prototype changes.
7. **Docs, decision record, migration, words in en/it/de.**

Checks: unit tests near each slice (the card's Testing list); screenshots by
the browser for each state of the pages.

### Decisions made while building

- Interviews keep Sieve's `summary` on the signal; cards and the builder's plan
  use the summary and "from an interview" (`cardWords`, `cardSource` in
  `fix-plan.ts`), never the quote, name or interview title.
- Reading an interview has its own guide (`read-interview.md`), as
  `sorter.md` was at its word limit.
- Setup can install ffmpeg and Whisper (`installables.ts`); the model
  (large-v3-turbo) downloads once on the first recording.
- The Add popup has tiles for audio, video, document and message. A
  screenshot tile is not built (needs image reading; later).
- `?state=` is not built as a URL switch: the states show from the data
  (no signals, interview being read, nothing found, many groups).

## Learnings

- A test stand-in that reads `args[args.indexOf("-of") + 1]` writes `-y.txt`
  in the working folder when the flag is missing (index -1); check the index.
- A docs page over 1200 words may not grow: split a new section off into a
  page of its own, in the same commit.

## Refactor review

Reviewed the card's diff against its callers: the Sieve model and proposals,
the interviews pipeline, the Signals page split into rows (`thing-row`,
`thing-open`, `use-thing-act`), the card picture and the migration. Found
leftovers of Later only: an unused clock icon in `sieve-bits.tsx` and the
unused `signals.sieve.kind.*` words; both removed, no behaviour changed.
Checked: dashboard type check, lint and the words test. No other worthwhile
change; a wider split (a shared "from" word helper between the row and Done)
is not justified yet.

Knowledge base: feature pages, decision 0086 and two lessons written.

## Merge of main

Main released 0.15.36 and took decision 0085 meanwhile, so this card's
migration and version are now 0.15.37 and its decision is 0086. Main moved
the Factory column to `board-column.tsx`; Planned cards are shown from there
(`factory-column.tsx` is gone). The Factory card carries both `planned`,
`estimate` and main's `waitsForKobble`. `askingIfItWorked` moved to
`card-views.ts` to keep `board-work.ts` under its limit. `handing-off.test.ts`
stubbed a work view without `builder`, which main's hold line reads: fixed.

## Status

done (every slice built and checked in tests; the pages were not looked at in a browser)

## Result

Checked in the running product (this copy's server and page, at a desktop
width and at 390 px). There is no prototype for this card (`proto/X-20-a` is
an unrelated one, as the plan says), so it was checked against the card's
words and drawings. Sieve's and the interview's answers came from the demo
project's own stand-ins.

### What was built

Signals is one list with chips per source (counts, tap to filter), Add, and
Sieve's line; interviews (pasted text, a document, audio, video) are added in
a popup and read into groups with a kind and an area; a row opens in place
with Sieve's words, the quote and Hand off / Add to #N, Explore, Dismiss;
Explorations lists open boards only; the Factory shows Planned above To do
with Let in.

### How to try it

Signals → Add → paste some words of an interview → "Add and let Sieve read";
open a group and Hand off, Explore or Dismiss it. Explorations: only open
ones. Factory: a To do card labelled `factory: planned` shows under Planned
with Let in.

### Journeys

1. **A person wants to open Signals and see what is waiting.** Steps: open
   Signals. Happened: chips with counts (Backlog, Usage, In the app,
   Mission), Add, Sieve's line, rows. First load was a **blank page** (see
   fixed below); after that no console errors from the feature (the one
   console error is a button inside a button in Sprocket's dock, not this
   card's: see Noticed).
   ![Signals](factory/runs/issue-535-signals.png)
2. **A person wants to add an interview.** Steps: Add, paste text, "Add and
   let Sieve read" (disabled while empty). Happened: "Pasted text · Sieve is
   reading it…", then three signals under an Interview chip, then Sieve
   sorted them into groups (the export one with kind Feedback, source
   Interview).
   ![Add popup](factory/runs/issue-535-add.png)
   ![reading](factory/runs/issue-535-reading.png)
   ![sorted](factory/runs/issue-535-sorted.png)
3. **A person wants to decide a group.** Steps: open "People cannot find the
   export" (Sieve's words, the quote, Add to #53), click Add to #53; click
   Explore on the dark-look group; click Dismiss on the pick-up-points group.
   Happened: each moved to Done with where it went (Added to #53,
   Exploration X-6, Dismissed); Explore opened the exploration with "What we
   heard"; the card text carries no name or words (the name is only in the
   interview's own file).
   ![open in place](factory/runs/issue-535-open.png)
   ![after Add to #53](factory/runs/issue-535-added.png)
   ![exploration started](factory/runs/issue-535-explore-started.png)
   ![dismissed](factory/runs/issue-535-dismissed.png)
4. **A person wants to see only what is being explored.** Steps: open
   Explorations. Happened: one section, "Being explored", the cards as
   today (board previews: no prototype in the demo); no Waiting or Later.
   ![Explorations](factory/runs/issue-535-explorations.png)
5. **A person wants to let planned work in.** Steps: (a Planned card made by
   adding the label to a demo card, as no screen makes one without a
   hand-off over the limit) Factory shows #48 under Planned above To do with
   Let in; click Let in. Happened: the card joined To do as a plain card.
   ![Planned](factory/runs/issue-535-planned.png)
   ![after Let in](factory/runs/issue-535-let-in.png)
6. **A person wants to use Signals on a phone.** Steps: 390 px wide, open
   Signals and Add. Happened: see the first fix below; after it rows wrap,
   quick actions are visible, the popup fits, no sideways scroll;
   Explorations has no sideways scroll either.
   ![phone, after the fix](factory/runs/issue-535-signals-phone-fixed.png)
   ![Add on a phone](factory/runs/issue-535-add-phone.png)

### Fixed while checking

- **A blank page** (the whole dashboard): the page imported
  `core/src/kobble/interview.ts`, which also held the file-keeping helpers
  using `node:fs`; the browser refused it. The helpers moved into
  `interview-files.ts` (same exports from the core).
  ![blank](factory/runs/issue-535-blank.png)
- **Sideways scroll on a phone**: long titles in Done made Signals' column
  wider than the screen, cutting rows and hiding Add; `min-w-0` on the page's
  column (`sieve-view.tsx`).
  ![before](factory/runs/issue-535-signals-phone.png)
- **A Planned card showed no estimate** unless the builder was on (and then
  one reading late): the estimate was read only in the builder's work step,
  after the page's cards were built. It is now read for Planned cards before
  the cards are built (`estimatesOf` in `card-views.ts`), with a test
  (`card-controls.test.ts`). Not seen in the browser: the demo server is not
  restarted by my step, so only the test shows it.

### Not checked

- The estimate on a Planned card in the browser (above).
- A recording (audio or video) through Whisper and ffmpeg: not installed on
  the check's copy; the unit tests cover it with stand-ins.
- The card picture of a prototype (the demo has no prototype running), the
  "Dismissed, heard again" row and "nothing found in an interview" in the
  browser; the tests cover them.

## Later

- The Add popup has no screenshot tile (the card's drawing lists one); the
  builder noted it needs image reading.
- A group made from an interview and a backlog item shows the first
  signal's source only.
- Streaming upload of big recordings (they go as base64 JSON now);
  retrospectives as a source chip on Signals.
- Suggestion for the factory core, in general terms: a test stand-in that
  finds its argument with `indexOf` must handle -1 (see the lesson in
  test-where-parts-meet).

## Noticed

- Sprocket's dock puts a button inside a button (React hydration error on
  every page: "<button> cannot be a descendant of <button>").
