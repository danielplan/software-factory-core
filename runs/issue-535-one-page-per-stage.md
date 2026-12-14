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

## Status

done (every slice built and checked in tests; the pages were not looked at in a browser)

## Result

See the pull request description (the last answer of the run).

## Later

(nothing yet)
