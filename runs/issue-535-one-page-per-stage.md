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

## Handoff (session 1)

Done and committed: slices 1, 2, 3 (Planned; Later/Waiting go; Sieve model,
interviews server pipeline, guides, interview card words, installables) and
slice 4's code (Signals page: `source-chips.tsx`, `add-interview.tsx`,
`interview-rows.tsx`, `thing-row.tsx`, `thing-open.tsx`, `use-thing-act.ts`).

Next, in order: (a) check the Signals page in the browser (screenshots to
`factory/runs/issue-535-<what>.png`); (b) card picture of the running
prototype on Explorations (server screenshot each time the prototype
changes; dashboard shows it instead of the board preview); (c) migration in
`packages/server/src/upgrade/migrations.ts` + `CORE_VERSION` bump (next after
0.15.35): waiting explorations to signals; (d) docs: `docs/reference/features/
{signals,sieve,explorations,factory}.md`, a decision record (0085+) for one
page per stage, local Whisper and Planned; commits say `Docs: later` and
`npm run check:docs-follow` must pass; (e) record-learnings, final answer.

Traps: pre-existing red items (not mine): `packages/core/src/index.ts`
eslint max-lines (303), `packages/core/test/factory.test.ts` acme `start`,
knip `RunState` in `prototypes/mode.ts`.

## Status

in progress

## Result

(not yet)

## Later

(nothing yet)
