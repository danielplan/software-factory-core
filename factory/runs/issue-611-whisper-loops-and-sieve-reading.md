# Card #611: Whisper loops lose half a long recording, and Sieve reads it too narrowly

Card: https://github.com/danielplan/software-factory-core/issues/611

## Plan and checks

1. `transcribe.ts`: pass `-mc 0` to whisper-cli. Test: `interviews.test.ts`
   ("Whisper is not fed its earlier text as a hint"); it failed before.
2. `packages/skills/guides/read-interview.md`: replaced with the tested draft
   (the card gave it as bullets; written from them).
3. `docs/reference/features/interviews.md` follows both.

## Reach

- `-mc 0` applies to every recording (audio and video) in every factory.
- The guide is read from the skills package by Sieve's interview reader
  (`read-interview.ts`), so no company file changes: no migration.

## Not checked

A real long recording with the real Whisper model, and how the new guide reads
a real interview. The card's own measurements (6,749 words, no loops, 97
items, 96 of 97 quotes word-for-word) were made by the planner, not here.

## Refactor

Reviewed the diff (`transcribe.ts`, the new test, the guide, `interviews.md`)
against its callers: `whisperTranscriber` is the one place whisper-cli is
called, so `-mc 0` sits where every recording passes; Sieve's reader loads the
guide from the skills package, so nothing else reads it. The new test builds
its own small tools stub rather than sharing the first test's, which is kept
local on purpose (the two test different things). No change worth making.

## Result (feature check)

What was built: whisper-cli runs with `-mc 0`; Sieve's `read-interview.md`
guide is the tested draft; `docs/reference/features/interviews.md` follows both.
The diff against the card is exactly these (plus the unit test); nothing else
on screen changed (Reach: no screen, no dashboard code touched, so no main
comparison was needed).

How to try it: Signals → "Add interviews or notes" → "Interview audio" → choose
an audio file → "Add and let Sieve read"; the interview is transcribed here,
read, and its items appear as signals from the source `interview`.

### Journeys

1. **A person wants to add a spoken interview and see what came of it.**
   Steps: Signals, "Add interviews or notes", chose a 25-second spoken file
   (macOS `say`, with a "Yeah. Yeah. Yeah." in the middle, as .mp3), "Add and
   let Sieve read". Happened: the real whisper-cli (large-v3-turbo model,
   installed here) ran with the new `-mc 0` flag without complaint and
   transcribed every sentence, the repeat included; the Signals count went from
   7 to 10 and the three signals (source `interview`, I-0001) have quotes that
   are word-for-word in what was said ("When I open the quotes page the total
   is wrong." → bug, Quotes; "I cannot find where the prices are kept." →
   feedback, Prices; "It would be great to export the invoice as a PDF." →
   wish, Invoices); the "Yeah." filler became no item. Requests all 200; no new
   console error from this flow.
   ![the Signals page after adding](factory/runs/issue-611-interview-added.png)
   ![the page while Sieve sorts the new signals](factory/runs/issue-611-interview-read.png)

Not walked: wrong or empty input, cancel and reload: the card does not touch
the Add popup or any screen (no dashboard code changed).

### Not checked, and why

- A long real recording (the card's 47-minute talk): none here; the
  loop-free 6,749-word result and the 97 items are the planner's measurements
  on that file. Here only a short file went through the real Whisper.
- Whether the new guide reads a long interview wider (second half as much as
  the first): needs a real long transcript. Whether Sieve's answer here came
  from a stand-in or a live model is not known from the screen; the items
  matched the guide's shape and quotes.

### Fixed while checking

Nothing.

### Later

- The browser console on every page shows two React errors: a `<button>`
  nested in a `<button>` in the Sprocket bar ("Ask anything" holding "Meet
  Sprocket and the team"). Not part of this card; seen on main too.

## Knowledge base

Added the lesson page `docs/reference/lessons/interviews-and-whisper.md` (Whisper's self-feeding repeats and `-mc 0`, the guide's wider reading, the tests never running the real model) and listed it in the lessons index.
